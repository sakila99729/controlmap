import { pool } from '../lib/db';

export interface OrgQueryResult {
  id: string;
  name: string;
  status: string;
  url_connection_name: string | null;
}

export interface OrgNode {
  id: string;
  name: string;
  parent_id: string | null;
}

function calculateScoreLabel(score: number): string {
  const normalized = score > 10 ? score / 10 : score;
  if (normalized <= 3) return "Critical";
  if (normalized <= 5) return "Poor";
  if (normalized <= 7) return "Fair";
  if (normalized <= 9) return "Good";
  return "Excellent";
}

function calculateRiskLevel(score: number): string {
  if (score <= 5) return "Low";
  if (score <= 10) return "Medium";
  if (score <= 15) return "High";
  return "Severe";
}

export class DashboardMetricsRepository {
  /**
   * Find organization existence and basic info
   */
  async findOrganizationById(orgId: string): Promise<OrgQueryResult | null> {
    const query = `
      SELECT id, name, status, url_connection_name 
      FROM organizations 
      WHERE id = $1
    `;
    const { rows } = await pool.query(query, [orgId]);
    return rows[0] || null;
  }

  /**
   * Fetch all organizations with their parent_id for hierarchy tree construction
   */
  async getAllOrganizations(): Promise<OrgNode[]> {
    const query = `SELECT id, name, parent_id FROM organizations ORDER BY id ASC`;
    const { rows } = await pool.query(query);
    return rows.map((r) => ({
      id: String(r.id),
      name: r.name,
      parent_id: r.parent_id !== null && r.parent_id !== undefined ? String(r.parent_id) : null,
    }));
  }

  /**
   * Direct query: fetch latest Compliance Score for a single organization
   */
  async getDirectComplianceScore(orgId: string) {
    const query = `
      SELECT 
        cs.id, cs.organization_id, cs.overall_score, cs.score_label,
        cs.api_updated_at, cs.record_date,
        cst.last_30_days, cst.last_60_days, cst.last_90_days
      FROM compliance_scores cs
      LEFT JOIN compliance_score_trends cst ON cst.compliance_score_id = cs.id
      WHERE cs.organization_id = $1
      ORDER BY cs.record_date DESC, cs.id DESC
      LIMIT 1;
    `;
    const { rows } = await pool.query(query, [orgId]);
    return rows[0] || null;
  }

  /**
   * 1. Fetch latest Compliance Score with Level-by-Level hierarchical aggregation.
   * If the organization has child organizations, its score is the average of its direct children's scores.
   * If it is a leaf organization, its direct database score is returned.
   */
  async getLatestComplianceScore(orgId: string, orgMap?: OrgNode[]): Promise<any> {
    const map = orgMap || (await this.getAllOrganizations());
    const children = map.filter((o) => o.parent_id === String(orgId));

    if (children.length === 0) {
      const direct = await this.getDirectComplianceScore(orgId);
      if (!direct) return null;
      return {
        ...direct,
        overall_score: direct.overall_score !== null ? Number(direct.overall_score) : null,
      };
    }

    // Recursively resolve scores for each direct child
    const childScoresResults = await Promise.all(
      children.map((child) => this.getLatestComplianceScore(child.id, map))
    );
    const validChildScores = childScoresResults.filter(
      (c) => c && c.overall_score !== null && !isNaN(Number(c.overall_score))
    );

    if (validChildScores.length === 0) {
      const direct = await this.getDirectComplianceScore(orgId);
      if (!direct) return null;
      return {
        ...direct,
        overall_score: direct.overall_score !== null ? Number(direct.overall_score) : null,
      };
    }

    // Level-by-level average: sum of direct children's scores divided by count of valid direct children
    const sum = validChildScores.reduce((acc, c) => acc + Number(c.overall_score), 0);
    const avgScore = Number((sum / validChildScores.length).toFixed(2));

    const t30 = validChildScores.map((c) => Number(c.last_30_days)).filter((v) => !isNaN(v) && v !== null);
    const t60 = validChildScores.map((c) => Number(c.last_60_days)).filter((v) => !isNaN(v) && v !== null);
    const t90 = validChildScores.map((c) => Number(c.last_90_days)).filter((v) => !isNaN(v) && v !== null);

    const latestUpdatedAt = validChildScores.reduce(
      (max, r) => (r.api_updated_at && (!max || new Date(r.api_updated_at) > new Date(max)) ? r.api_updated_at : max),
      validChildScores[0].api_updated_at
    );
    const latestRecordDate = validChildScores.reduce(
      (max, r) => (r.record_date && (!max || new Date(r.record_date) > new Date(max)) ? r.record_date : max),
      validChildScores[0].record_date
    );

    return {
      id: validChildScores[0].id,
      organization_id: String(orgId),
      overall_score: avgScore,
      score_label: calculateScoreLabel(avgScore),
      api_updated_at: latestUpdatedAt,
      record_date: latestRecordDate,
      last_30_days: t30.length > 0 ? Number((t30.reduce((a, b) => a + b, 0) / t30.length).toFixed(1)) : null,
      last_60_days: t60.length > 0 ? Number((t60.reduce((a, b) => a + b, 0) / t60.length).toFixed(1)) : null,
      last_90_days: t90.length > 0 ? Number((t90.reduce((a, b) => a + b, 0) / t90.length).toFixed(1)) : null,
    };
  }

  /**
   * 2. Fetch Compliance Score history (last 30 snapshots for charts)
   */
  async getComplianceScoreHistory(orgId: string, orgMap?: OrgNode[]): Promise<any[]> {
    const map = orgMap || (await this.getAllOrganizations());
    const children = map.filter((o) => o.parent_id === String(orgId));

    if (children.length === 0) {
      const query = `
        SELECT overall_score, score_label, record_date
        FROM compliance_scores
        WHERE organization_id = $1
        ORDER BY record_date ASC, id ASC
        LIMIT 30;
      `;
      const { rows } = await pool.query(query, [orgId]);
      return rows;
    }

    // Recursively resolve history for each child
    const childHistories = await Promise.all(
      children.map((child) => this.getComplianceScoreHistory(child.id, map))
    );

    // Group by record_date across child histories
    const dateMap = new Map<string, number[]>();
    for (const history of childHistories) {
      for (const entry of history) {
        if (!entry.record_date) continue;
        const key = typeof entry.record_date === 'string'
          ? entry.record_date.split('T')[0]
          : (entry.record_date instanceof Date ? entry.record_date.toISOString().split('T')[0] : String(entry.record_date));
        if (!dateMap.has(key)) dateMap.set(key, []);
        dateMap.get(key)!.push(Number(entry.overall_score) || 0);
      }
    }

    if (dateMap.size === 0) {
      const query = `
        SELECT overall_score, score_label, record_date
        FROM compliance_scores
        WHERE organization_id = $1
        ORDER BY record_date ASC, id ASC
        LIMIT 30;
      `;
      const { rows } = await pool.query(query, [orgId]);
      return rows;
    }

    const sortedDates = Array.from(dateMap.keys()).sort();
    return sortedDates.map((dateKey) => {
      const scores = dateMap.get(dateKey)!;
      const avg = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2));
      return {
        record_date: dateKey,
        overall_score: avg,
        score_label: calculateScoreLabel(avg),
      };
    });
  }

  /**
   * Direct query: fetch latest Risk Score for a single organization
   */
  async getDirectRiskScore(orgId: string) {
    const query = `
      SELECT 
        rs.id, rs.organization_id, rs.overall_score, rs.risk_level,
        rs.api_updated_at, rs.record_date,
        rsb.low, rsb.medium, rsb.high, rsb.severe
      FROM risk_scores rs
      LEFT JOIN risk_score_breakdowns rsb ON rsb.risk_score_id = rs.id
      WHERE rs.organization_id = $1
      ORDER BY rs.record_date DESC, rs.id DESC
      LIMIT 1;
    `;
    const { rows } = await pool.query(query, [orgId]);
    return rows[0] || null;
  }

  /**
   * 3. Fetch latest Risk Score with Level-by-Level hierarchical aggregation.
   * Direct children risk scores are averaged; breakdown counts are summed across children.
   */
  async getLatestRiskScore(orgId: string, orgMap?: OrgNode[]): Promise<any> {
    const map = orgMap || (await this.getAllOrganizations());
    const children = map.filter((o) => o.parent_id === String(orgId));

    if (children.length === 0) {
      const direct = await this.getDirectRiskScore(orgId);
      if (!direct) return null;
      return {
        ...direct,
        overall_score: direct.overall_score !== null ? Number(direct.overall_score) : null,
        low: Number(direct.low) || 0,
        medium: Number(direct.medium) || 0,
        high: Number(direct.high) || 0,
        severe: Number(direct.severe) || 0,
      };
    }

    const childRiskResults = await Promise.all(
      children.map((child) => this.getLatestRiskScore(child.id, map))
    );
    const validChildRisks = childRiskResults.filter(
      (r) => r && r.overall_score !== null && !isNaN(Number(r.overall_score))
    );

    if (validChildRisks.length === 0) {
      const direct = await this.getDirectRiskScore(orgId);
      if (!direct) return null;
      return {
        ...direct,
        overall_score: direct.overall_score !== null ? Number(direct.overall_score) : null,
        low: Number(direct.low) || 0,
        medium: Number(direct.medium) || 0,
        high: Number(direct.high) || 0,
        severe: Number(direct.severe) || 0,
      };
    }

    const sumScore = validChildRisks.reduce((acc, r) => acc + Number(r.overall_score), 0);
    const avgScore = Number((sumScore / validChildRisks.length).toFixed(2));

    const low = validChildRisks.reduce((acc, r) => acc + (Number(r.low) || 0), 0);
    const medium = validChildRisks.reduce((acc, r) => acc + (Number(r.medium) || 0), 0);
    const high = validChildRisks.reduce((acc, r) => acc + (Number(r.high) || 0), 0);
    const severe = validChildRisks.reduce((acc, r) => acc + (Number(r.severe) || 0), 0);

    const latestUpdatedAt = validChildRisks.reduce(
      (max, r) => (r.api_updated_at && (!max || new Date(r.api_updated_at) > new Date(max)) ? r.api_updated_at : max),
      validChildRisks[0].api_updated_at
    );
    const latestRecordDate = validChildRisks.reduce(
      (max, r) => (r.record_date && (!max || new Date(r.record_date) > new Date(max)) ? r.record_date : max),
      validChildRisks[0].record_date
    );

    return {
      id: validChildRisks[0].id,
      organization_id: String(orgId),
      overall_score: avgScore,
      risk_level: calculateRiskLevel(avgScore),
      api_updated_at: latestUpdatedAt,
      record_date: latestRecordDate,
      low,
      medium,
      high,
      severe,
    };
  }

  /**
   * Direct query: fetch latest snapshot of each framework for a single organization
   */
  async getDirectFrameworks(orgId: string) {
    const query = `
      SELECT * FROM (
        SELECT DISTINCT ON (ofw.api_framework_id)
          ofw.id, ofw.api_framework_id, ofw.framework_name, ofw.compliance_score, ofw.score_label,
          ofw.api_updated_at, ofw.record_date,
          fcb.id AS comp_id, fcb.compliant, fcb.in_review, fcb.not_applicable AS comp_na, fcb.not_assessed,
          fcb.not_compliant, fcb.partially_compliant, fcb.compliance_achieved_percentage, fcb.total AS comp_total,
          fab.id AS assess_id, fab.yes, fab.no, fab.partially, fab.not_answered, fab.not_applicable AS assess_na,
          fab.answering_percentage, fab.total AS assess_total
        FROM organization_frameworks ofw
        LEFT JOIN framework_compliance_breakdowns fcb ON fcb.org_framework_id = ofw.id
        LEFT JOIN framework_assessment_breakdowns fab ON fab.org_framework_id = ofw.id
        WHERE ofw.organization_id = $1
        ORDER BY ofw.api_framework_id, ofw.record_date DESC, ofw.id DESC
      ) sub
      ORDER BY sub.framework_name ASC;
    `;
    const { rows } = await pool.query(query, [orgId]);
    return rows;
  }

  /**
   * 4. Fetch latest frameworks with Level-by-Level hierarchical aggregation.
   */
  async getLatestFrameworks(orgId: string, orgMap?: OrgNode[]): Promise<any[]> {
    const map = orgMap || (await this.getAllOrganizations());
    const children = map.filter((o) => o.parent_id === String(orgId));

    if (children.length === 0) {
      return await this.getDirectFrameworks(orgId);
    }

    const childFrameworksResults = await Promise.all(
      children.map((child) => this.getLatestFrameworks(child.id, map))
    );
    const validFrameworkLists = childFrameworksResults.filter((fws) => Array.isArray(fws) && fws.length > 0);

    if (validFrameworkLists.length === 0) {
      return await this.getDirectFrameworks(orgId);
    }

    // Group frameworks across direct children by framework_name
    const fwGroupMap = new Map<string, any[]>();
    for (const fws of validFrameworkLists) {
      for (const fw of fws) {
        const name = fw.framework_name;
        if (!fwGroupMap.has(name)) fwGroupMap.set(name, []);
        fwGroupMap.get(name)!.push(fw);
      }
    }

    const result: any[] = [];
    for (const [name, list] of fwGroupMap.entries()) {
      const sumScore = list.reduce((acc, f) => acc + (Number(f.compliance_score) || 0), 0);
      const avgScore = Number((sumScore / list.length).toFixed(2));

      const compliant = list.reduce((acc, f) => acc + (Number(f.compliant) || 0), 0);
      const in_review = list.reduce((acc, f) => acc + (Number(f.in_review) || 0), 0);
      const comp_na = list.reduce((acc, f) => acc + (Number(f.comp_na) || 0), 0);
      const not_assessed = list.reduce((acc, f) => acc + (Number(f.not_assessed) || 0), 0);
      const not_compliant = list.reduce((acc, f) => acc + (Number(f.not_compliant) || 0), 0);
      const partially_compliant = list.reduce((acc, f) => acc + (Number(f.partially_compliant) || 0), 0);
      const comp_total = list.reduce((acc, f) => acc + (Number(f.comp_total) || 0), 0);
      const comp_pct = comp_total > 0 ? Number(((compliant / comp_total) * 100).toFixed(2)) : 0;

      const yes = list.reduce((acc, f) => acc + (Number(f.yes) || 0), 0);
      const no = list.reduce((acc, f) => acc + (Number(f.no) || 0), 0);
      const partially = list.reduce((acc, f) => acc + (Number(f.partially) || 0), 0);
      const not_answered = list.reduce((acc, f) => acc + (Number(f.not_answered) || 0), 0);
      const assess_na = list.reduce((acc, f) => acc + (Number(f.assess_na) || 0), 0);
      const assess_total = list.reduce((acc, f) => acc + (Number(f.assess_total) || 0), 0);
      const answered = yes + partially + no;
      const ans_pct = assess_total > 0 ? Number(((answered / assess_total) * 100).toFixed(2)) : 0;

      result.push({
        id: list[0].id,
        api_framework_id: list[0].api_framework_id,
        framework_name: name,
        compliance_score: avgScore,
        score_label: calculateScoreLabel(avgScore),
        api_updated_at: list[0].api_updated_at,
        record_date: list[0].record_date,
        comp_id: 1,
        compliant,
        in_review,
        comp_na,
        not_assessed,
        not_compliant,
        partially_compliant,
        compliance_achieved_percentage: comp_pct,
        comp_total,
        assess_id: 1,
        yes,
        no,
        partially,
        not_answered,
        assess_na,
        answering_percentage: ans_pct,
        assess_total,
      });
    }

    return result.sort((a, b) => a.framework_name.localeCompare(b.framework_name));
  }

  /**
   * Direct query: fetch Work Progress tables for a single organization
   */
  async getDirectWorkProgress(orgId: string) {
    const [evidenceRes, controlsRes, actionsRes, assessmentsRes, docsRes] = await Promise.all([
      pool.query(
        `SELECT * FROM work_progress_evidence WHERE organization_id = $1 ORDER BY record_date DESC, id DESC LIMIT 1`,
        [orgId]
      ),
      pool.query(
        `SELECT * FROM client_controls WHERE organization_id = $1 ORDER BY record_date DESC, id DESC LIMIT 1`,
        [orgId]
      ),
      pool.query(
        `SELECT * FROM action_items WHERE organization_id = $1 ORDER BY record_date DESC, id DESC LIMIT 1`,
        [orgId]
      ),
      pool.query(
        `SELECT * FROM client_assessments WHERE organization_id = $1 ORDER BY record_date DESC, id DESC LIMIT 1`,
        [orgId]
      ),
      pool.query(
        `SELECT * FROM client_documents WHERE organization_id = $1 ORDER BY record_date DESC, id DESC LIMIT 1`,
        [orgId]
      ),
    ]);

    return {
      evidence: evidenceRes.rows[0] || null,
      controls: controlsRes.rows[0] || null,
      actions: actionsRes.rows[0] || null,
      assessments: assessmentsRes.rows[0] || null,
      documents: docsRes.rows[0] || null,
    };
  }

  /**
   * 5. Fetch Work Progress tables with Level-by-Level hierarchical aggregation.
   */
  async getWorkProgress(orgId: string, orgMap?: OrgNode[]): Promise<any> {
    const map = orgMap || (await this.getAllOrganizations());
    const children = map.filter((o) => o.parent_id === String(orgId));

    if (children.length === 0) {
      return await this.getDirectWorkProgress(orgId);
    }

    const childProgressResults = await Promise.all(
      children.map((child) => this.getWorkProgress(child.id, map))
    );
    const validProgress = childProgressResults.filter(
      (p) => p && (p.evidence || p.controls || p.actions || p.assessments || p.documents)
    );

    if (validProgress.length === 0) {
      return await this.getDirectWorkProgress(orgId);
    }

    // Sum evidence
    const evList = validProgress.map((p) => p.evidence).filter(Boolean);
    const evidence = evList.length > 0 ? {
      completed: evList.reduce((acc, e) => acc + (Number(e.completed) || 0), 0),
      review: evList.reduce((acc, e) => acc + (Number(e.review) || 0), 0),
      in_progress: evList.reduce((acc, e) => acc + (Number(e.in_progress) || 0), 0),
      not_started: evList.reduce((acc, e) => acc + (Number(e.not_started) || 0), 0),
      not_applicable: evList.reduce((acc, e) => acc + (Number(e.not_applicable) || 0), 0),
      total: evList.reduce((acc, e) => acc + (Number(e.total) || 0), 0),
      completion_percentage: 0,
    } : null;
    if (evidence && evidence.total > 0) {
      evidence.completion_percentage = Number(((evidence.completed / evidence.total) * 100).toFixed(2));
    }

    // Sum controls
    const ctrlList = validProgress.map((p) => p.controls).filter(Boolean);
    const controls = ctrlList.length > 0 ? {
      implemented: ctrlList.reduce((acc, c) => acc + (Number(c.implemented) || 0), 0),
      partially_implemented: ctrlList.reduce((acc, c) => acc + (Number(c.partially_implemented) || 0), 0),
      not_implemented: ctrlList.reduce((acc, c) => acc + (Number(c.not_implemented) || 0), 0),
      in_progress: ctrlList.reduce((acc, c) => acc + (Number(c.in_progress) || 0), 0),
      alternative_implementation: ctrlList.reduce((acc, c) => acc + (Number(c.alternative_implementation) || 0), 0),
      not_applicable: ctrlList.reduce((acc, c) => acc + (Number(c.not_applicable) || 0), 0),
      total: ctrlList.reduce((acc, c) => acc + (Number(c.total) || 0), 0),
      implementation_percentage: 0,
    } : null;
    if (controls && controls.total > 0) {
      controls.implementation_percentage = Number(((controls.implemented / controls.total) * 100).toFixed(2));
    }

    // Sum action items
    const actList = validProgress.map((p) => p.actions).filter(Boolean);
    const actions = actList.length > 0 ? {
      completed: actList.reduce((acc, a) => acc + (Number(a.completed) || 0), 0),
      review: actList.reduce((acc, a) => acc + (Number(a.review) || 0), 0),
      in_progress: actList.reduce((acc, a) => acc + (Number(a.in_progress) || 0), 0),
      not_started: actList.reduce((acc, a) => acc + (Number(a.not_started) || 0), 0),
      not_applicable: actList.reduce((acc, a) => acc + (Number(a.not_applicable) || 0), 0),
      total: actList.reduce((acc, a) => acc + (Number(a.total) || 0), 0),
      completion_percentage: 0,
    } : null;
    if (actions && actions.total > 0) {
      actions.completion_percentage = Number(((actions.completed / actions.total) * 100).toFixed(2));
    }

    // Sum assessments
    const assList = validProgress.map((p) => p.assessments).filter(Boolean);
    const assessments = assList.length > 0 ? {
      yes: assList.reduce((acc, a) => acc + (Number(a.yes) || 0), 0),
      no: assList.reduce((acc, a) => acc + (Number(a.no) || 0), 0),
      partially: assList.reduce((acc, a) => acc + (Number(a.partially) || 0), 0),
      not_answered: assList.reduce((acc, a) => acc + (Number(a.not_answered) || 0), 0),
      not_applicable: assList.reduce((acc, a) => acc + (Number(a.not_applicable) || 0), 0),
      total: assList.reduce((acc, a) => acc + (Number(a.total) || 0), 0),
      answering_percentage: 0,
    } : null;
    if (assessments && assessments.total > 0) {
      const answered = assessments.yes + assessments.partially + assessments.no;
      assessments.answering_percentage = Number(((answered / assessments.total) * 100).toFixed(2));
    }

    // Sum documents
    const docList = validProgress.map((p) => p.documents).filter(Boolean);
    const documents = docList.length > 0 ? {
      approved: docList.reduce((acc, d) => acc + (Number(d.approved) || 0), 0),
      in_review: docList.reduce((acc, d) => acc + (Number(d.in_review) || 0), 0),
      ready_for_approval: docList.reduce((acc, d) => acc + (Number(d.ready_for_approval) || 0), 0),
      in_progress: docList.reduce((acc, d) => acc + (Number(d.in_progress) || 0), 0),
      draft: docList.reduce((acc, d) => acc + (Number(d.draft) || 0), 0),
      total: docList.reduce((acc, d) => acc + (Number(d.total) || 0), 0),
      approved_percentage: 0,
    } : null;
    if (documents && documents.total > 0) {
      documents.approved_percentage = Number(((documents.approved / documents.total) * 100).toFixed(2));
    }

    return {
      evidence,
      controls,
      actions,
      assessments,
      documents,
    };
  }
}

export const dashboardMetricsRepository = new DashboardMetricsRepository();

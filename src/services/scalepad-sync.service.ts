import { pool } from '../lib/db';

function parseRecordDate(dateStr?: string | null): string {
  if (dateStr && typeof dateStr === 'string') {
    const rawDate = dateStr.split('T')[0]?.split(' ')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      return rawDate;
    }
  }
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface SyncResultItem {
  orgId: string | number;
  connectionName: string;
  complianceStatus: 'updated' | 'up-to-date' | 'skipped';
  riskStatus: 'updated' | 'up-to-date' | 'skipped';
  frameworksCount: number;
  workProgressStatus: 'updated' | 'up-to-date' | 'skipped';
}

export interface SyncResponse {
  success: boolean;
  syncedAt: string;
  message: string;
  syncedCount: number;
  results: SyncResultItem[];
}

export class ScalePadSyncService {
  /**
   * Cleans up any existing duplicate entries where the same organization
   * has multiple entries with identical api_updated_at.
   */
  async deduplicateExistingData(): Promise<{ deletedCompliance: number; deletedRisk: number }> {
    const client = await pool.connect();
    try {
      // 1. Deduplicate compliance_scores keeping the most recent id
      const delComp = await client.query(`
        DELETE FROM compliance_scores c1
        USING compliance_scores c2
        WHERE c1.id < c2.id
          AND c1.organization_id = c2.organization_id
          AND c1.api_updated_at IS NOT NULL
          AND c1.api_updated_at = c2.api_updated_at;
      `);

      // 2. Deduplicate risk_scores keeping the most recent id
      const delRisk = await client.query(`
        DELETE FROM risk_scores r1
        USING risk_scores r2
        WHERE r1.id < r2.id
          AND r1.organization_id = r2.organization_id
          AND r1.api_updated_at IS NOT NULL
          AND r1.api_updated_at = r2.api_updated_at;
      `);

      return {
        deletedCompliance: delComp.rowCount ?? 0,
        deletedRisk: delRisk.rowCount ?? 0,
      };
    } finally {
      client.release();
    }
  }

  /**
   * Synchronizes ScalePad health metrics for one or all active organizations.
   * Performs strict deduplication:
   * - Derives record_date directly from ScalePad's api_updated_at
   * - Compares with existing records before inserting to prevent redundant daily duplicates
   * - Uses atomic UPSERT (ON CONFLICT) on (organization_id, record_date)
   */
  async sync(targetOrgId?: string | number | null): Promise<SyncResponse> {
    const apiKey = process.env.SCALEPAD_API_KEY;
    if (!apiKey) {
      throw new Error('SCALEPAD_API_KEY environment variable is missing.');
    }

    const client = await pool.connect();
    const results: SyncResultItem[] = [];

    try {
      // Fetch target or all active organizations with a valid url_connection_name
      let queryStr = `
        SELECT id, name, url_connection_name
        FROM organizations
        WHERE status = 'Active'
          AND url_connection_name IS NOT NULL
          AND TRIM(url_connection_name) != ''
      `;
      const queryParams: any[] = [];

      if (targetOrgId !== undefined && targetOrgId !== null && String(targetOrgId).trim() !== '') {
        queryStr += ` AND id = $1`;
        queryParams.push(String(targetOrgId).trim());
      }

      const { rows: orgs } = await client.query(queryStr, queryParams);

      if (orgs.length === 0) {
        return {
          success: true,
          syncedAt: new Date().toISOString(),
          message: 'No active organizations found matching criteria.',
          syncedCount: 0,
          results: [],
        };
      }

      // Query ScalePad API using filtered client names
      const connectionNames = orgs.map((o) => o.url_connection_name.trim());
      const namesFilter = connectionNames.map((n) => encodeURIComponent(n)).join(',');
      const apiUrl = `https://api.scalepad.com/controlmap/v1/clients/health?filter[client.name]=in:${namesFilter}`;

      let apiDataList: any[] = [];
      try {
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            Accept: 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`ScalePad API returned HTTP status ${response.status}`);
        }

        const json = await response.json();
        apiDataList = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
      } catch (fetchErr: any) {
        throw new Error(`Failed to fetch from ScalePad API: ${fetchErr.message}`);
      }

      // Process and deduplicate each organization's data
      for (const org of orgs) {
        const matched = apiDataList.find((item) => {
          const clientName = item.client?.name || item.name;
          return (
            clientName &&
            clientName.trim().toLowerCase() === org.url_connection_name.trim().toLowerCase()
          );
        });

        if (!matched) {
          results.push({
            orgId: org.id,
            connectionName: org.url_connection_name,
            complianceStatus: 'skipped',
            riskStatus: 'skipped',
            frameworksCount: 0,
            workProgressStatus: 'skipped',
          });
          continue;
        }

        let complianceStatus: 'updated' | 'up-to-date' | 'skipped' = 'skipped';
        let riskStatus: 'updated' | 'up-to-date' | 'skipped' = 'skipped';
        let workProgressStatus: 'updated' | 'up-to-date' | 'skipped' = 'skipped';

        const compScore = matched.compliance_score;
        const riskScore = matched.risk_score;
        const frameworks = matched.frameworks;
        const workProgress = matched.work_progress;

        // ==========================================
        // 1. Compliance Score with Deduplication
        // ==========================================
        if (compScore && compScore.overall_score !== undefined) {
          const apiUpdatedAt = compScore.updated_at ? new Date(compScore.updated_at) : null;
          const recordDate = parseRecordDate(compScore.updated_at);

          // Deduplication check: check if a record with the exact same api_updated_at already exists
          const existing = await client.query(
            `SELECT id, api_updated_at, overall_score, score_label
             FROM compliance_scores
             WHERE organization_id = $1
             ORDER BY record_date DESC, id DESC
             LIMIT 1`,
            [org.id]
          );

          const isDuplicate =
            existing.rows.length > 0 &&
            ((apiUpdatedAt &&
              existing.rows[0].api_updated_at &&
              new Date(existing.rows[0].api_updated_at).getTime() === apiUpdatedAt.getTime()) ||
              (!apiUpdatedAt &&
                Number(existing.rows[0].overall_score) === Number(compScore.overall_score) &&
                existing.rows[0].score_label === compScore.score_label));

          if (isDuplicate) {
            complianceStatus = 'up-to-date';
          } else {
            const scoreResult = await client.query(
              `INSERT INTO compliance_scores (organization_id, overall_score, score_label, api_updated_at, record_date)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (organization_id, record_date)
               DO UPDATE SET
                 overall_score = EXCLUDED.overall_score,
                 score_label = EXCLUDED.score_label,
                 api_updated_at = EXCLUDED.api_updated_at
               RETURNING id`,
              [org.id, compScore.overall_score, compScore.score_label, apiUpdatedAt, recordDate]
            );

            const scoreId = scoreResult.rows[0]?.id;

            if (scoreId && compScore.trend) {
              await client.query(
                `INSERT INTO compliance_score_trends (compliance_score_id, last_30_days, last_60_days, last_90_days)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (compliance_score_id)
                 DO UPDATE SET
                   last_30_days = EXCLUDED.last_30_days,
                   last_60_days = EXCLUDED.last_60_days,
                   last_90_days = EXCLUDED.last_90_days`,
                [
                  scoreId,
                  compScore.trend.last_30_days,
                  compScore.trend.last_60_days,
                  compScore.trend.last_90_days,
                ]
              );
            }
            complianceStatus = 'updated';
          }
        }

        // ==========================================
        // 2. Risk Score with Deduplication
        // ==========================================
        if (riskScore && riskScore.overall_score !== undefined) {
          const apiUpdatedAt = riskScore.updated_at ? new Date(riskScore.updated_at) : null;
          const recordDate = parseRecordDate(riskScore.updated_at);

          // Deduplication check
          const existing = await client.query(
            `SELECT id, api_updated_at, overall_score, risk_level
             FROM risk_scores
             WHERE organization_id = $1
             ORDER BY record_date DESC, id DESC
             LIMIT 1`,
            [org.id]
          );

          const isDuplicate =
            existing.rows.length > 0 &&
            ((apiUpdatedAt &&
              existing.rows[0].api_updated_at &&
              new Date(existing.rows[0].api_updated_at).getTime() === apiUpdatedAt.getTime()) ||
              (!apiUpdatedAt &&
                Number(existing.rows[0].overall_score) === Number(riskScore.overall_score) &&
                existing.rows[0].risk_level === riskScore.risk_level));

          if (isDuplicate) {
            riskStatus = 'up-to-date';
          } else {
            const riskResult = await client.query(
              `INSERT INTO risk_scores (organization_id, overall_score, risk_level, api_updated_at, record_date)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (organization_id, record_date)
               DO UPDATE SET
                 overall_score = EXCLUDED.overall_score,
                 risk_level = EXCLUDED.risk_level,
                 api_updated_at = EXCLUDED.api_updated_at
               RETURNING id`,
              [org.id, riskScore.overall_score, riskScore.risk_level, apiUpdatedAt, recordDate]
            );

            const riskId = riskResult.rows[0]?.id;

            if (riskId && riskScore.risk_breakdown) {
              const b = riskScore.risk_breakdown;
              await client.query(
                `INSERT INTO risk_score_breakdowns (risk_score_id, low, medium, high, severe)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (risk_score_id)
                 DO UPDATE SET
                   low = EXCLUDED.low,
                   medium = EXCLUDED.medium,
                   high = EXCLUDED.high,
                   severe = EXCLUDED.severe`,
                [riskId, b.low, b.medium, b.high, b.severe]
              );
            }
            riskStatus = 'updated';
          }
        }

        // ==========================================
        // 3. Frameworks with Deduplication
        // ==========================================
        let frameworksCount = 0;
        if (Array.isArray(frameworks) && frameworks.length > 0) {
          frameworksCount = frameworks.length;
          for (const fw of frameworks) {
            const fwUpdatedAt = fw.updated_at ? new Date(fw.updated_at) : null;
            const recordDate = parseRecordDate(fw.updated_at);

            const fwResult = await client.query(
              `INSERT INTO organization_frameworks (
                organization_id, api_framework_id, framework_name,
                compliance_score, score_label, api_updated_at, record_date
              )
              VALUES ($1, $2, $3, $4, $5, $6, $7)
              ON CONFLICT (organization_id, api_framework_id, record_date)
              DO UPDATE SET
                framework_name = EXCLUDED.framework_name,
                compliance_score = EXCLUDED.compliance_score,
                score_label = EXCLUDED.score_label,
                api_updated_at = EXCLUDED.api_updated_at
              RETURNING id`,
              [
                org.id,
                fw.framework_id,
                fw.framework_name,
                fw.compliance_score,
                fw.score_label,
                fwUpdatedAt,
                recordDate,
              ]
            );

            const orgFwId = fwResult.rows[0]?.id;

            if (orgFwId && fw.compliance_breakdown) {
              const cb = fw.compliance_breakdown;
              await client.query(
                `INSERT INTO framework_compliance_breakdowns (
                  org_framework_id, compliant, in_review, not_applicable,
                  not_assessed, not_compliant, partially_compliant,
                  compliance_achieved_percentage, total, breakdown_updated_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                ON CONFLICT (org_framework_id)
                DO UPDATE SET
                  compliant = EXCLUDED.compliant,
                  in_review = EXCLUDED.in_review,
                  not_applicable = EXCLUDED.not_applicable,
                  not_assessed = EXCLUDED.not_assessed,
                  not_compliant = EXCLUDED.not_compliant,
                  partially_compliant = EXCLUDED.partially_compliant,
                  compliance_achieved_percentage = EXCLUDED.compliance_achieved_percentage,
                  total = EXCLUDED.total,
                  breakdown_updated_at = EXCLUDED.breakdown_updated_at`,
                [
                  orgFwId,
                  cb.compliant,
                  cb.in_review,
                  cb.not_applicable,
                  cb.not_assessed,
                  cb.not_compliant,
                  cb.partially_compliant,
                  cb.compliance_achieved_percentage,
                  cb.total,
                  cb.updated_at,
                ]
              );
            }

            if (orgFwId && fw.assessment_breakdown) {
              const ab = fw.assessment_breakdown;
              await client.query(
                `INSERT INTO framework_assessment_breakdowns (
                  org_framework_id, yes, no, partially, not_answered,
                  not_applicable, answering_percentage, total
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                ON CONFLICT (org_framework_id)
                DO UPDATE SET
                  yes = EXCLUDED.yes,
                  no = EXCLUDED.no,
                  partially = EXCLUDED.partially,
                  not_answered = EXCLUDED.not_answered,
                  not_applicable = EXCLUDED.not_applicable,
                  answering_percentage = EXCLUDED.answering_percentage,
                  total = EXCLUDED.total`,
                [
                  orgFwId,
                  ab.yes,
                  ab.no,
                  ab.partially,
                  ab.not_answered,
                  ab.not_applicable,
                  ab.answering_percentage,
                  ab.total,
                ]
              );
            }
          }
        }

        // ==========================================
        // 4. Work Progress Deduplication (Evidence, Controls, Actions, Assessments, Docs)
        // ==========================================
        const wpUpdatedAt = workProgress?.updated_at ? new Date(workProgress.updated_at) : null;
        const workProgressDate = parseRecordDate(workProgress?.updated_at);

        if (workProgress && workProgress.evidence) {
          const ev = workProgress.evidence;
          await client.query(
            `INSERT INTO work_progress_evidence (
              organization_id, completed, review, in_progress,
              not_started, not_applicable, total, completion_percentage, record_date
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (organization_id, record_date)
            DO UPDATE SET
              completed = EXCLUDED.completed,
              review = EXCLUDED.review,
              in_progress = EXCLUDED.in_progress,
              not_started = EXCLUDED.not_started,
              not_applicable = EXCLUDED.not_applicable,
              total = EXCLUDED.total,
              completion_percentage = EXCLUDED.completion_percentage`,
            [
              org.id,
              ev.completed,
              ev.review,
              ev.in_progress,
              ev.not_started,
              ev.not_applicable,
              ev.total,
              ev.completion_percentage,
              workProgressDate,
            ]
          );
          workProgressStatus = 'updated';
        }

        const controls = matched.controls || (workProgress && workProgress.controls);
        if (controls) {
          await client.query(
            `INSERT INTO client_controls (
              organization_id, implemented, partially_implemented, not_implemented,
              in_progress, alternative_implementation, not_applicable, total,
              implementation_percentage, record_date
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (organization_id, record_date)
            DO UPDATE SET
              implemented = EXCLUDED.implemented,
              partially_implemented = EXCLUDED.partially_implemented,
              not_implemented = EXCLUDED.not_implemented,
              in_progress = EXCLUDED.in_progress,
              alternative_implementation = EXCLUDED.alternative_implementation,
              not_applicable = EXCLUDED.not_applicable,
              total = EXCLUDED.total,
              implementation_percentage = EXCLUDED.implementation_percentage`,
            [
              org.id,
              controls.implemented,
              controls.partially_implemented,
              controls.not_implemented,
              controls.in_progress,
              controls.alternative_implementation,
              controls.not_applicable,
              controls.total,
              controls.implementation_percentage,
              workProgressDate,
            ]
          );
          workProgressStatus = 'updated';
        }

        const actionItems = matched.action_items || (workProgress && workProgress.action_items);
        if (actionItems) {
          await client.query(
            `INSERT INTO action_items (
              organization_id, completed, review, in_progress,
              not_started, not_applicable, total, completion_percentage, record_date
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (organization_id, record_date)
            DO UPDATE SET
              completed = EXCLUDED.completed,
              review = EXCLUDED.review,
              in_progress = EXCLUDED.in_progress,
              not_started = EXCLUDED.not_started,
              not_applicable = EXCLUDED.not_applicable,
              total = EXCLUDED.total,
              completion_percentage = EXCLUDED.completion_percentage`,
            [
              org.id,
              actionItems.completed,
              actionItems.review,
              actionItems.in_progress,
              actionItems.not_started,
              actionItems.not_applicable,
              actionItems.total,
              actionItems.completion_percentage,
              workProgressDate,
            ]
          );
          workProgressStatus = 'updated';
        }

        const assessments = matched.assessments || (workProgress && workProgress.assessments);
        if (assessments) {
          await client.query(
            `INSERT INTO client_assessments (
              organization_id, yes, no, partially, not_answered,
              not_applicable, total, answering_percentage, record_date
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (organization_id, record_date)
            DO UPDATE SET
              yes = EXCLUDED.yes,
              no = EXCLUDED.no,
              partially = EXCLUDED.partially,
              not_answered = EXCLUDED.not_answered,
              not_applicable = EXCLUDED.not_applicable,
              total = EXCLUDED.total,
              answering_percentage = EXCLUDED.answering_percentage`,
            [
              org.id,
              assessments.yes,
              assessments.no,
              assessments.partially,
              assessments.not_answered,
              assessments.not_applicable,
              assessments.total,
              assessments.answering_percentage,
              workProgressDate,
            ]
          );
          workProgressStatus = 'updated';
        }

        const documents = matched.documents || (workProgress && workProgress.documents);
        if (documents) {
          await client.query(
            `INSERT INTO client_documents (
              organization_id, approved, in_review, ready_for_approval,
              in_progress, draft, total, approved_percentage, record_date
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (organization_id, record_date)
            DO UPDATE SET
              approved = EXCLUDED.approved,
              in_review = EXCLUDED.in_review,
              ready_for_approval = EXCLUDED.ready_for_approval,
              in_progress = EXCLUDED.in_progress,
              draft = EXCLUDED.draft,
              total = EXCLUDED.total,
              approved_percentage = EXCLUDED.approved_percentage`,
            [
              org.id,
              documents.approved,
              documents.in_review,
              documents.ready_for_approval,
              documents.in_progress,
              documents.draft,
              documents.total,
              documents.approved_percentage,
              workProgressDate,
            ]
          );
          workProgressStatus = 'updated';
        }

        results.push({
          orgId: org.id,
          connectionName: org.url_connection_name,
          complianceStatus,
          riskStatus,
          frameworksCount,
          workProgressStatus,
        });
      }

      return {
        success: true,
        syncedAt: new Date().toISOString(),
        message: `Successfully synchronized ${results.length} organization(s).`,
        syncedCount: results.length,
        results,
      };
    } finally {
      client.release();
    }
  }
}

export const scalePadSyncService = new ScalePadSyncService();

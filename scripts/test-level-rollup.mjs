import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

function calculateScoreLabel(score) {
  const normalized = score > 10 ? score / 10 : score;
  if (normalized <= 3) return "Critical";
  if (normalized <= 5) return "Poor";
  if (normalized <= 7) return "Fair";
  if (normalized <= 9) return "Good";
  return "Excellent";
}

function calculateRiskLevel(score) {
  if (score <= 5) return "Low";
  if (score <= 10) return "Medium";
  if (score <= 15) return "High";
  return "Severe";
}

// Fetch all organizations
async function getAllOrganizations() {
  const { rows } = await pool.query('SELECT id, name, parent_id FROM organizations ORDER BY id');
  return rows;
}

// Fetch direct compliance score for single org
async function getDirectComplianceScore(orgId) {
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

// Fetch direct risk score for single org
async function getDirectRiskScore(orgId) {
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

// Recursive Level-by-Level Compliance Score
async function getLevelComplianceScore(orgId, orgMap) {
  // Find direct children
  const children = orgMap.filter(o => String(o.parent_id) === String(orgId));

  // If no children, return direct score
  if (children.length === 0) {
    const direct = await getDirectComplianceScore(orgId);
    if (!direct) return null;
    return {
      ...direct,
      overall_score: Number(direct.overall_score),
    };
  }

  // If has children: compute each child's score recursively
  const childScores = [];
  for (const child of children) {
    const score = await getLevelComplianceScore(child.id, orgMap);
    if (score && score.overall_score !== null && !isNaN(score.overall_score)) {
      childScores.push(score);
    }
  }

  // If no child has data, fallback to direct score if present
  if (childScores.length === 0) {
    const direct = await getDirectComplianceScore(orgId);
    if (!direct) return null;
    return {
      ...direct,
      overall_score: Number(direct.overall_score),
    };
  }

  // Level-by-level average: sum of direct children / number of direct children with data
  const sum = childScores.reduce((acc, c) => acc + c.overall_score, 0);
  const avg = Number((sum / childScores.length).toFixed(2));

  const t30 = childScores.map(c => Number(c.last_30_days)).filter(v => !isNaN(v) && v !== null);
  const t60 = childScores.map(c => Number(c.last_60_days)).filter(v => !isNaN(v) && v !== null);
  const t90 = childScores.map(c => Number(c.last_90_days)).filter(v => !isNaN(v) && v !== null);

  return {
    id: childScores[0].id,
    organization_id: orgId,
    overall_score: avg,
    score_label: calculateScoreLabel(avg),
    api_updated_at: childScores[0].api_updated_at,
    record_date: childScores[0].record_date,
    last_30_days: t30.length > 0 ? Number((t30.reduce((a, b) => a + b, 0) / t30.length).toFixed(1)) : null,
    last_60_days: t60.length > 0 ? Number((t60.reduce((a, b) => a + b, 0) / t60.length).toFixed(1)) : null,
    last_90_days: t90.length > 0 ? Number((t90.reduce((a, b) => a + b, 0) / t90.length).toFixed(1)) : null,
  };
}

// Recursive Level-by-Level Risk Score
async function getLevelRiskScore(orgId, orgMap) {
  const children = orgMap.filter(o => String(o.parent_id) === String(orgId));

  if (children.length === 0) {
    const direct = await getDirectRiskScore(orgId);
    if (!direct) return null;
    return {
      ...direct,
      overall_score: Number(direct.overall_score),
      low: Number(direct.low) || 0,
      medium: Number(direct.medium) || 0,
      high: Number(direct.high) || 0,
      severe: Number(direct.severe) || 0,
    };
  }

  const childScores = [];
  for (const child of children) {
    const score = await getLevelRiskScore(child.id, orgMap);
    if (score && score.overall_score !== null && !isNaN(score.overall_score)) {
      childScores.push(score);
    }
  }

  if (childScores.length === 0) {
    const direct = await getDirectRiskScore(orgId);
    if (!direct) return null;
    return {
      ...direct,
      overall_score: Number(direct.overall_score),
      low: Number(direct.low) || 0,
      medium: Number(direct.medium) || 0,
      high: Number(direct.high) || 0,
      severe: Number(direct.severe) || 0,
    };
  }

  const sum = childScores.reduce((acc, c) => acc + c.overall_score, 0);
  const avg = Number((sum / childScores.length).toFixed(2));

  const low = childScores.reduce((acc, c) => acc + (Number(c.low) || 0), 0);
  const medium = childScores.reduce((acc, c) => acc + (Number(c.medium) || 0), 0);
  const high = childScores.reduce((acc, c) => acc + (Number(c.high) || 0), 0);
  const severe = childScores.reduce((acc, c) => acc + (Number(c.severe) || 0), 0);

  return {
    id: childScores[0].id,
    organization_id: orgId,
    overall_score: avg,
    risk_level: calculateRiskLevel(avg),
    api_updated_at: childScores[0].api_updated_at,
    record_date: childScores[0].record_date,
    low,
    medium,
    high,
    severe,
  };
}

async function test() {
  const orgMap = await getAllOrganizations();
  console.log('Orgs:', orgMap.map(o => `${o.id}: ${o.name} (parent: ${o.parent_id})`));

  console.log('\n--- Compliance Scores (Level-by-Level) ---');
  for (const id of ['13', '14', '15', '12', '11']) {
    const res = await getLevelComplianceScore(id, orgMap);
    const org = orgMap.find(o => String(o.id) === id);
    console.log(`${org.name} (${id}) -> overall_score: ${res?.overall_score}, score_label: ${res?.score_label}`);
  }

  console.log('\n--- Risk Scores (Level-by-Level) ---');
  for (const id of ['13', '14', '15', '12', '11']) {
    const res = await getLevelRiskScore(id, orgMap);
    const org = orgMap.find(o => String(o.id) === id);
    console.log(`${org.name} (${id}) -> overall_score: ${res?.overall_score}, risk_level: ${res?.risk_level}, low: ${res?.low}, med: ${res?.medium}, high: ${res?.high}, severe: ${res?.severe}`);
  }

  await pool.end();
}

test();

// Direct frameworks for single org
async function getDirectFrameworks(orgId) {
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

// Recursive Level-by-Level Frameworks
async function getLevelFrameworks(orgId, orgMap) {
  const children = orgMap.filter(o => String(o.parent_id) === String(orgId));

  if (children.length === 0) {
    return await getDirectFrameworks(orgId);
  }

  const childFrameworksList = [];
  for (const child of children) {
    const fws = await getLevelFrameworks(child.id, orgMap);
    if (fws && fws.length > 0) {
      childFrameworksList.push(fws);
    }
  }

  if (childFrameworksList.length === 0) {
    return await getDirectFrameworks(orgId);
  }

  // Group by framework_name across children
  const fwMap = new Map();
  for (const childFws of childFrameworksList) {
    for (const fw of childFws) {
      const name = fw.framework_name;
      if (!fwMap.has(name)) {
        fwMap.set(name, []);
      }
      fwMap.get(name).push(fw);
    }
  }

  const result = [];
  for (const [name, list] of fwMap.entries()) {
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

async function testFrameworks() {
  const orgMap = await getAllOrganizations();
  console.log('\n--- Frameworks (Level-by-Level) ---');
  for (const id of ['12', '11']) {
    const fws = await getLevelFrameworks(id, orgMap);
    const org = orgMap.find(o => String(o.id) === id);
    console.log(`\nFrameworks for ${org.name} (${id}) [Total: ${fws.length}]:`);
    for (const f of fws) {
      console.log(` - ${f.framework_name} -> score: ${f.compliance_score}, label: ${f.score_label}, yes: ${f.yes}, no: ${f.no}`);
    }
  }
}

testFrameworks().then(() => pool.end());

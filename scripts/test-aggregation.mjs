import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function testAggregation(targetOrgId) {
  console.log(`\n=================== Testing for orgId: ${targetOrgId} ===================`);
  
  // 1. Get descendant IDs
  const cteQuery = `
    WITH RECURSIVE descendants AS (
      SELECT id, parent_id, name FROM organizations WHERE id = $1
      UNION ALL
      SELECT o.id, o.parent_id, o.name FROM organizations o
      INNER JOIN descendants d ON o.parent_id::text = d.id::text
    )
    SELECT id, name FROM descendants;
  `;
  const descRes = await pool.query(cteQuery, [targetOrgId]);
  const allIds = descRes.rows.map(r => r.id);
  console.log('Descendants:', descRes.rows);

  // 2. Latest compliance scores per descendant org
  // For each org in allIds, find its latest compliance score
  const compQuery = `
    SELECT DISTINCT ON (cs.organization_id)
      cs.id, cs.organization_id, cs.overall_score, cs.score_label,
      cs.api_updated_at, cs.record_date,
      cst.last_30_days, cst.last_60_days, cst.last_90_days
    FROM compliance_scores cs
    LEFT JOIN compliance_score_trends cst ON cst.compliance_score_id = cs.id
    WHERE cs.organization_id = ANY($1::bigint[])
    ORDER BY cs.organization_id, cs.record_date DESC, cs.id DESC;
  `;
  const compRes = await pool.query(compQuery, [allIds]);
  console.log('Descendants latest compliance scores:', compRes.rows);

  if (compRes.rows.length > 0) {
    const scores = compRes.rows.map(r => Number(r.overall_score)).filter(s => !isNaN(s));
    const sum = scores.reduce((a, b) => a + b, 0);
    const avg = Number((sum / scores.length).toFixed(2));
    console.log(`Scores: [${scores.join(', ')}], Sum: ${sum}, Length: ${scores.length}, Avg: ${avg}`);

    // Trends average
    const t30 = compRes.rows.map(r => Number(r.last_30_days)).filter(t => !isNaN(t));
    const avg30 = t30.length > 0 ? Number((t30.reduce((a, b) => a + b, 0) / t30.length).toFixed(2)) : 0;
    const t60 = compRes.rows.map(r => Number(r.last_60_days)).filter(t => !isNaN(t));
    const avg60 = t60.length > 0 ? Number((t60.reduce((a, b) => a + b, 0) / t60.length).toFixed(2)) : 0;
    const t90 = compRes.rows.map(r => Number(r.last_90_days)).filter(t => !isNaN(t));
    const avg90 = t90.length > 0 ? Number((t90.reduce((a, b) => a + b, 0) / t90.length).toFixed(2)) : 0;
    console.log(`Avg Trends -> 30d: ${avg30}, 60d: ${avg60}, 90d: ${avg90}`);
  }

  // 3. Latest risk scores per descendant org
  const riskQuery = `
    SELECT DISTINCT ON (rs.organization_id)
      rs.id, rs.organization_id, rs.overall_score, rs.risk_level,
      rs.api_updated_at, rs.record_date,
      rsb.low, rsb.medium, rsb.high, rsb.severe
    FROM risk_scores rs
    LEFT JOIN risk_score_breakdowns rsb ON rsb.risk_score_id = rs.id
    WHERE rs.organization_id = ANY($1::bigint[])
    ORDER BY rs.organization_id, rs.record_date DESC, rs.id DESC;
  `;
  const riskRes = await pool.query(riskQuery, [allIds]);
  console.log('Descendants latest risk scores:', riskRes.rows);

  if (riskRes.rows.length > 0) {
    const scores = riskRes.rows.map(r => Number(r.overall_score)).filter(s => !isNaN(s));
    const avgScore = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2));
    
    // Breakdown sums
    const low = riskRes.rows.reduce((sum, r) => sum + (Number(r.low) || 0), 0);
    const med = riskRes.rows.reduce((sum, r) => sum + (Number(r.medium) || 0), 0);
    const high = riskRes.rows.reduce((sum, r) => sum + (Number(r.high) || 0), 0);
    const severe = riskRes.rows.reduce((sum, r) => sum + (Number(r.severe) || 0), 0);
    const total = low + med + high + severe;
    console.log(`Risk Avg Score: ${avgScore}, Breakdown sums -> low: ${low}, med: ${med}, high: ${high}, severe: ${severe}, total: ${total}`);
  }
}

async function run() {
  await testAggregation('12'); // SUB COMPANY
  await testAggregation('11'); // MAIN COMPANY
  await pool.end();
}
run();

async function testFrameworksAndProgress(targetOrgId) {
  console.log(`\n--- Frameworks & Work Progress for ${targetOrgId} ---`);
  const cteQuery = `
    WITH RECURSIVE descendants AS (
      SELECT id, parent_id FROM organizations WHERE id = $1
      UNION ALL
      SELECT o.id, o.parent_id FROM organizations o
      INNER JOIN descendants d ON o.parent_id::text = d.id::text
    )
    SELECT id FROM descendants;
  `;
  const descRes = await pool.query(cteQuery, [targetOrgId]);
  const allIds = descRes.rows.map(r => r.id);

  // Frameworks:
  // For distinct api_framework_id across descendants, or list of all frameworks
  const fwQuery = `
    SELECT 
      ofw.api_framework_id,
      MAX(ofw.framework_name) as framework_name,
      ROUND(AVG(ofw.compliance_score::numeric), 2) as compliance_score,
      MAX(ofw.api_updated_at) as api_updated_at,
      MAX(ofw.record_date) as record_date,
      SUM(fcb.compliant) as compliant,
      SUM(fcb.in_review) as in_review,
      SUM(fcb.not_applicable) as comp_na,
      SUM(fcb.not_assessed) as not_assessed,
      SUM(fcb.not_compliant) as not_compliant,
      SUM(fcb.partially_compliant) as partially_compliant,
      ROUND(AVG(fcb.compliance_achieved_percentage::numeric), 2) as compliance_achieved_percentage,
      SUM(fcb.total) as comp_total,
      SUM(fab.yes) as yes,
      SUM(fab.no) as no,
      SUM(fab.partially) as partially,
      SUM(fab.not_answered) as not_answered,
      SUM(fab.not_applicable) as assess_na,
      ROUND(AVG(fab.answering_percentage::numeric), 2) as answering_percentage,
      SUM(fab.total) as assess_total
    FROM organization_frameworks ofw
    LEFT JOIN framework_compliance_breakdowns fcb ON fcb.org_framework_id = ofw.id
    LEFT JOIN framework_assessment_breakdowns fab ON fab.org_framework_id = ofw.id
    WHERE ofw.organization_id = ANY($1::bigint[])
    GROUP BY ofw.api_framework_id
    ORDER BY framework_name ASC;
  `;
  const fwRes = await pool.query(fwQuery, [allIds]);
  console.log('Aggregated Frameworks:', fwRes.rows);

  // Work Progress
  const [evRes, ctrlRes, actRes, assRes, docRes] = await Promise.all([
    pool.query(`
      SELECT 
        SUM(completed) as completed,
        SUM(review) as review,
        SUM(in_progress) as in_progress,
        SUM(not_started) as not_started,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM work_progress_evidence WHERE organization_id = ANY($1::bigint[])
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(implemented) as implemented,
        SUM(partially_implemented) as partially_implemented,
        SUM(not_implemented) as not_implemented,
        SUM(in_progress) as in_progress,
        SUM(alternative_implementation) as alternative_implementation,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM client_controls WHERE organization_id = ANY($1::bigint[])
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(completed) as completed,
        SUM(review) as review,
        SUM(in_progress) as in_progress,
        SUM(not_started) as not_started,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM action_items WHERE organization_id = ANY($1::bigint[])
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(yes) as yes,
        SUM(no) as no,
        SUM(partially) as partially,
        SUM(not_answered) as not_answered,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM client_assessments WHERE organization_id = ANY($1::bigint[])
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(approved) as approved,
        SUM(in_review) as in_review,
        SUM(ready_for_approval) as ready_for_approval,
        SUM(in_progress) as in_progress,
        SUM(draft) as draft,
        SUM(total) as total
      FROM client_documents WHERE organization_id = ANY($1::bigint[])
    `, [allIds])
  ]);

  console.log('Aggregated Evidence:', evRes.rows[0]);
  console.log('Aggregated Controls:', ctrlRes.rows[0]);
  console.log('Aggregated Actions:', actRes.rows[0]);
  console.log('Aggregated Assessments:', assRes.rows[0]);
  console.log('Aggregated Documents:', docRes.rows[0]);
}

testFrameworksAndProgress('12').then(() => pool.end());

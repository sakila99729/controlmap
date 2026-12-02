import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function runTest(targetOrgId) {
  console.log(`\n=================== Testing Full Rollup for Org: ${targetOrgId} ===================`);
  
  // 1. Descendant IDs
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
  console.log('Descendant IDs:', allIds);

  // 2. Compliance score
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
  console.log(`Found ${compRes.rows.length} compliance rows`);
  if (compRes.rows.length > 0) {
    const scores = compRes.rows.map(r => Number(r.overall_score)).filter(s => !isNaN(s));
    const avgScore = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2));
    console.log(`Compliance overall_score: ${avgScore}`);
  }

  // 3. Risk score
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
  console.log(`Found ${riskRes.rows.length} risk rows`);
  if (riskRes.rows.length > 0) {
    const scores = riskRes.rows.map(r => Number(r.overall_score)).filter(s => !isNaN(s));
    const avgScore = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2));
    const low = riskRes.rows.reduce((sum, r) => sum + (Number(r.low) || 0), 0);
    const med = riskRes.rows.reduce((sum, r) => sum + (Number(r.medium) || 0), 0);
    const high = riskRes.rows.reduce((sum, r) => sum + (Number(r.high) || 0), 0);
    const severe = riskRes.rows.reduce((sum, r) => sum + (Number(r.severe) || 0), 0);
    console.log(`Risk overall_score: ${avgScore}, Breakdown: low=${low}, med=${med}, high=${high}, severe=${severe}, total=${low+med+high+severe}`);
  }

  // 4. Frameworks
  const fwQuery = `
    SELECT 
      ofw.api_framework_id,
      MAX(ofw.framework_name) as framework_name,
      ROUND(AVG(ofw.compliance_score::numeric), 2) as compliance_score,
      MAX(ofw.api_updated_at) as api_updated_at,
      MAX(ofw.record_date) as record_date,
      SUM(COALESCE(fcb.compliant, 0)) as compliant,
      SUM(COALESCE(fcb.in_review, 0)) as in_review,
      SUM(COALESCE(fcb.not_applicable, 0)) as comp_na,
      SUM(COALESCE(fcb.not_assessed, 0)) as not_assessed,
      SUM(COALESCE(fcb.not_compliant, 0)) as not_compliant,
      SUM(COALESCE(fcb.partially_compliant, 0)) as partially_compliant,
      ROUND(AVG(COALESCE(fcb.compliance_achieved_percentage, 0)::numeric), 2) as compliance_achieved_percentage,
      SUM(COALESCE(fcb.total, 0)) as comp_total,
      SUM(COALESCE(fab.yes, 0)) as yes,
      SUM(COALESCE(fab.no, 0)) as no,
      SUM(COALESCE(fab.partially, 0)) as partially,
      SUM(COALESCE(fab.not_answered, 0)) as not_answered,
      SUM(COALESCE(fab.not_applicable, 0)) as assess_na,
      ROUND(AVG(COALESCE(fab.answering_percentage, 0)::numeric), 2) as answering_percentage,
      SUM(COALESCE(fab.total, 0)) as assess_total
    FROM (
      SELECT DISTINCT ON (organization_id, api_framework_id) *
      FROM organization_frameworks
      WHERE organization_id = ANY($1::bigint[])
      ORDER BY organization_id, api_framework_id, record_date DESC, id DESC
    ) ofw
    LEFT JOIN framework_compliance_breakdowns fcb ON fcb.org_framework_id = ofw.id
    LEFT JOIN framework_assessment_breakdowns fab ON fab.org_framework_id = ofw.id
    GROUP BY ofw.api_framework_id
    ORDER BY framework_name ASC;
  `;
  const fwRes = await pool.query(fwQuery, [allIds]);
  console.log(`Found ${fwRes.rows.length} frameworks:`);
  for (const f of fwRes.rows) {
    console.log(` - ${f.framework_name} (score: ${f.compliance_score}, yes: ${f.yes}, no: ${f.no}, not_answered: ${f.not_answered})`);
  }

  // 5. Work Progress
  const [evRes, ctrlRes, actRes, assRes, docRes] = await Promise.all([
    pool.query(`
      SELECT 
        SUM(completed) as completed,
        SUM(review) as review,
        SUM(in_progress) as in_progress,
        SUM(not_started) as not_started,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM (
        SELECT DISTINCT ON (organization_id) *
        FROM work_progress_evidence
        WHERE organization_id = ANY($1::bigint[])
        ORDER BY organization_id, record_date DESC, id DESC
      ) sub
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
      FROM (
        SELECT DISTINCT ON (organization_id) *
        FROM client_controls
        WHERE organization_id = ANY($1::bigint[])
        ORDER BY organization_id, record_date DESC, id DESC
      ) sub
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(completed) as completed,
        SUM(review) as review,
        SUM(in_progress) as in_progress,
        SUM(not_started) as not_started,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM (
        SELECT DISTINCT ON (organization_id) *
        FROM action_items
        WHERE organization_id = ANY($1::bigint[])
        ORDER BY organization_id, record_date DESC, id DESC
      ) sub
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(yes) as yes,
        SUM(no) as no,
        SUM(partially) as partially,
        SUM(not_answered) as not_answered,
        SUM(not_applicable) as not_applicable,
        SUM(total) as total
      FROM (
        SELECT DISTINCT ON (organization_id) *
        FROM client_assessments
        WHERE organization_id = ANY($1::bigint[])
        ORDER BY organization_id, record_date DESC, id DESC
      ) sub
    `, [allIds]),
    pool.query(`
      SELECT 
        SUM(approved) as approved,
        SUM(in_review) as in_review,
        SUM(ready_for_approval) as ready_for_approval,
        SUM(in_progress) as in_progress,
        SUM(draft) as draft,
        SUM(total) as total
      FROM (
        SELECT DISTINCT ON (organization_id) *
        FROM client_documents
        WHERE organization_id = ANY($1::bigint[])
        ORDER BY organization_id, record_date DESC, id DESC
      ) sub
    `, [allIds])
  ]);

  console.log('Work Progress -> Evidence total:', evRes.rows[0]?.total, 'Controls total:', ctrlRes.rows[0]?.total, 'Assessments total:', assRes.rows[0]?.total);
}

async function main() {
  await runTest('13'); // Single leaf org (COMPANY1)
  await runTest('12'); // Parent org (SUB COMPANY)
  await runTest('11'); // Root org (MAIN COMPANY)
  await pool.end();
}
main().catch(err => {
  console.error(err);
  pool.end();
});

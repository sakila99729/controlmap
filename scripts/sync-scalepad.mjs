import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const { Pool, types } = pg;

// Parse Postgres DATE (OID 1082) as a raw YYYY-MM-DD string
types.setTypeParser(1082, (val) => val);

function parseRecordDate(dateStr) {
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
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const apiKey = process.env.SCALEPAD_API_KEY;

if (!apiKey) {
  console.error("❌ ERROR: SCALEPAD_API_KEY is not set in your .env file.");
  process.exit(1);
}

async function initDB(client) {
  // Create compliance_scores table
  await client.query(`
    CREATE TABLE IF NOT EXISTS compliance_scores (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      overall_score NUMERIC(10, 2),
      score_label VARCHAR(100),
      api_updated_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Create compliance_score_trends table
  await client.query(`
    CREATE TABLE IF NOT EXISTS compliance_score_trends (
      id SERIAL PRIMARY KEY,
      compliance_score_id INTEGER REFERENCES compliance_scores(id) ON DELETE CASCADE,
      last_30_days INTEGER,
      last_60_days INTEGER,
      last_90_days INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (compliance_score_id)
    );
  `);

  // Create risk_scores table
  await client.query(`
    CREATE TABLE IF NOT EXISTS risk_scores (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      overall_score NUMERIC(10, 2),
      risk_level VARCHAR(100),
      api_updated_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Create risk_score_breakdowns table
  await client.query(`
    CREATE TABLE IF NOT EXISTS risk_score_breakdowns (
      id SERIAL PRIMARY KEY,
      risk_score_id INTEGER REFERENCES risk_scores(id) ON DELETE CASCADE,
      low INTEGER,
      medium INTEGER,
      high INTEGER,
      severe INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (risk_score_id)
    );
  `);
  
  // Create organization_frameworks table
  await client.query(`
    CREATE TABLE IF NOT EXISTS organization_frameworks (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      api_framework_id VARCHAR(100),
      framework_name VARCHAR(500),
      compliance_score NUMERIC(10, 2),
      score_label VARCHAR(100),
      api_updated_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, api_framework_id, record_date)
    );
  `);

  // Create framework_compliance_breakdowns table
  await client.query(`
    CREATE TABLE IF NOT EXISTS framework_compliance_breakdowns (
      id SERIAL PRIMARY KEY,
      org_framework_id INTEGER REFERENCES organization_frameworks(id) ON DELETE CASCADE,
      compliant INTEGER,
      in_review INTEGER,
      not_applicable INTEGER,
      not_assessed INTEGER,
      not_compliant INTEGER,
      partially_compliant INTEGER,
      compliance_achieved_percentage NUMERIC(10, 2),
      total INTEGER,
      breakdown_updated_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (org_framework_id)
    );
  `);

  // Create framework_assessment_breakdowns table
  await client.query(`
    CREATE TABLE IF NOT EXISTS framework_assessment_breakdowns (
      id SERIAL PRIMARY KEY,
      org_framework_id INTEGER REFERENCES organization_frameworks(id) ON DELETE CASCADE,
      yes INTEGER,
      no INTEGER,
      partially INTEGER,
      not_answered INTEGER,
      not_applicable INTEGER,
      answering_percentage NUMERIC(10, 2),
      total INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (org_framework_id)
    );
  `);

  // Create work_progress_evidence table
  await client.query(`
    CREATE TABLE IF NOT EXISTS work_progress_evidence (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      completed INTEGER,
      review INTEGER,
      in_progress INTEGER,
      not_started INTEGER,
      not_applicable INTEGER,
      total INTEGER,
      completion_percentage NUMERIC(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Create client_controls table
  await client.query(`
    CREATE TABLE IF NOT EXISTS client_controls (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      implemented INTEGER,
      partially_implemented INTEGER,
      not_implemented INTEGER,
      in_progress INTEGER,
      alternative_implementation INTEGER,
      not_applicable INTEGER,
      total INTEGER,
      implementation_percentage NUMERIC(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Create action_items table
  await client.query(`
    CREATE TABLE IF NOT EXISTS action_items (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      completed INTEGER,
      review INTEGER,
      in_progress INTEGER,
      not_started INTEGER,
      not_applicable INTEGER,
      total INTEGER,
      completion_percentage NUMERIC(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Create client_assessments table
  await client.query(`
    CREATE TABLE IF NOT EXISTS client_assessments (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      yes INTEGER,
      no INTEGER,
      partially INTEGER,
      not_answered INTEGER,
      not_applicable INTEGER,
      total INTEGER,
      answering_percentage NUMERIC(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Create client_documents table
  await client.query(`
    CREATE TABLE IF NOT EXISTS client_documents (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
      approved INTEGER,
      in_review INTEGER,
      ready_for_approval INTEGER,
      in_progress INTEGER,
      draft INTEGER,
      total INTEGER,
      approved_percentage NUMERIC(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      record_date DATE NOT NULL DEFAULT CURRENT_DATE,
      UNIQUE (organization_id, record_date)
    );
  `);

  // Safe deduplication of any existing identical records
  await client.query(`
    DELETE FROM compliance_scores c1
    USING compliance_scores c2
    WHERE c1.id < c2.id
      AND c1.organization_id = c2.organization_id
      AND c1.api_updated_at IS NOT NULL
      AND c1.api_updated_at = c2.api_updated_at;
  `);

  await client.query(`
    DELETE FROM risk_scores r1
    USING risk_scores r2
    WHERE r1.id < r2.id
      AND r1.organization_id = r2.organization_id
      AND r1.api_updated_at IS NOT NULL
      AND r1.api_updated_at = r2.api_updated_at;
  `);

  console.log("✅ Tables & deduplication constraints verified successfully.");
}

async function syncScalePadData(targetOrgId = null) {
  const client = await pool.connect();
  try {
    await initDB(client);
    
    console.log("🔍 Fetching 'Active' organizations from the database...");
    
    let query = `
      SELECT id, name, url_connection_name 
      FROM organizations 
      WHERE status = 'Active' 
        AND url_connection_name IS NOT NULL 
        AND TRIM(url_connection_name) != ''
    `;
    const params = [];
    if (targetOrgId) {
      query += ` AND id = $1`;
      params.push(targetOrgId);
    }

    const { rows: orgs } = await client.query(query, params);

    if (orgs.length === 0) {
      console.log("⚠️ No Active organizations found matching criteria.");
      return;
    }

    const activeNames = orgs.map(org => org.url_connection_name.trim());
    console.log(`✅ Found ${orgs.length} Active organization(s) in local DB.`);

    const namesFilter = activeNames.map(name => encodeURIComponent(name)).join(',');
    const apiUrl = `https://api.scalepad.com/controlmap/v1/clients/health?filter[client.name]=in:${namesFilter}`;
    
    console.log(`\\n🌐 Fetching matched clients from ScalePad API...`);
    
    let allClients = [];
    try {
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        const json = await response.json();
        allClients = Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
        console.log(`✅ Received ${allClients.length} client(s) from ScalePad API.\\n`);
      } else {
        console.log(`🔴 FAILED! API returned status: ${response.status}`);
        return;
      }
    } catch (err) {
      console.log(`🔴 ERROR connecting to API:`, err.message);
      return;
    }

    // 3. Match, Validate and Deduplicate Data
    for (const data of allClients) {
      const clientName = data.client?.name || data.name;
      if (!clientName) continue;

      const org = orgs.find(o => o.url_connection_name.toLowerCase() === clientName.toLowerCase());
      if (!org) continue;

      console.log(`▶️ Syncing matched Org ID: ${org.id} | Connection Name: ${org.url_connection_name}`);

      const compScore = data.compliance_score;
      const riskScore = data.risk_score;
      const frameworks = data.frameworks;
      const workProgress = data.work_progress;
      
      // 1. Compliance Score with Deduplication Validation
      if (compScore && compScore.overall_score !== undefined) {
        const apiUpdatedAt = compScore.updated_at ? new Date(compScore.updated_at) : null;
        const recordDate = parseRecordDate(compScore.updated_at);

        // Deduplication check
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
          console.log(`   ℹ️ Compliance Score: already up-to-date (no duplicate created).`);
        } else {
          const scoreResult = await client.query(`
            INSERT INTO compliance_scores (organization_id, overall_score, score_label, api_updated_at, record_date)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (organization_id, record_date) 
            DO UPDATE SET 
              overall_score = EXCLUDED.overall_score, 
              score_label = EXCLUDED.score_label, 
              api_updated_at = EXCLUDED.api_updated_at
            RETURNING id
          `, [
            org.id, 
            compScore.overall_score, 
            compScore.score_label, 
            apiUpdatedAt,
            recordDate
          ]);
          
          const scoreId = scoreResult.rows[0]?.id;

          if (scoreId && compScore.trend) {
            await client.query(`
              INSERT INTO compliance_score_trends (compliance_score_id, last_30_days, last_60_days, last_90_days)
              VALUES ($1, $2, $3, $4)
              ON CONFLICT (compliance_score_id) 
              DO UPDATE SET 
                last_30_days = EXCLUDED.last_30_days, 
                last_60_days = EXCLUDED.last_60_days, 
                last_90_days = EXCLUDED.last_90_days
            `, [
              scoreId,
              compScore.trend.last_30_days,
              compScore.trend.last_60_days,
              compScore.trend.last_90_days
            ]);
          }
          console.log(`   ✅ Compliance Score: updated successfully.`);
        }
      }

      // 2. Risk Score with Deduplication Validation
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
          console.log(`   ℹ️ Risk Score: already up-to-date (no duplicate created).`);
        } else {
          const riskResult = await client.query(`
            INSERT INTO risk_scores (organization_id, overall_score, risk_level, api_updated_at, record_date)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (organization_id, record_date)
            DO UPDATE SET
              overall_score = EXCLUDED.overall_score,
              risk_level = EXCLUDED.risk_level,
              api_updated_at = EXCLUDED.api_updated_at
            RETURNING id
          `, [
            org.id,
            riskScore.overall_score,
            riskScore.risk_level,
            apiUpdatedAt,
            recordDate
          ]);

          const riskId = riskResult.rows[0]?.id;

          if (riskId && riskScore.risk_breakdown) {
            await client.query(`
              INSERT INTO risk_score_breakdowns (risk_score_id, low, medium, high, severe)
              VALUES ($1, $2, $3, $4, $5)
              ON CONFLICT (risk_score_id)
              DO UPDATE SET
                low = EXCLUDED.low,
                medium = EXCLUDED.medium,
                high = EXCLUDED.high,
                severe = EXCLUDED.severe
            `, [
              riskId,
              riskScore.risk_breakdown.low,
              riskScore.risk_breakdown.medium,
              riskScore.risk_breakdown.high,
              riskScore.risk_breakdown.severe
            ]);
          }
          console.log(`   ✅ Risk Score: updated successfully.`);
        }
      }

      // 3. Frameworks with Deduplication
      if (Array.isArray(frameworks) && frameworks.length > 0) {
        for (const fw of frameworks) {
          const fwUpdatedAt = fw.updated_at ? new Date(fw.updated_at) : null;
          const recordDate = parseRecordDate(fw.updated_at);

          const fwResult = await client.query(`
            INSERT INTO organization_frameworks (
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
            RETURNING id
          `, [
            org.id,
            fw.framework_id,
            fw.framework_name,
            fw.compliance_score,
            fw.score_label,
            fwUpdatedAt,
            recordDate
          ]);
          
          const orgFwId = fwResult.rows[0]?.id;

          if (orgFwId && fw.compliance_breakdown) {
            await client.query(`
              INSERT INTO framework_compliance_breakdowns (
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
                breakdown_updated_at = EXCLUDED.breakdown_updated_at
            `, [
              orgFwId,
              fw.compliance_breakdown.compliant,
              fw.compliance_breakdown.in_review,
              fw.compliance_breakdown.not_applicable,
              fw.compliance_breakdown.not_assessed,
              fw.compliance_breakdown.not_compliant,
              fw.compliance_breakdown.partially_compliant,
              fw.compliance_breakdown.compliance_achieved_percentage,
              fw.compliance_breakdown.total,
              fw.compliance_breakdown.updated_at
            ]);
          }

          if (orgFwId && fw.assessment_breakdown) {
            await client.query(`
              INSERT INTO framework_assessment_breakdowns (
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
                total = EXCLUDED.total
            `, [
              orgFwId,
              fw.assessment_breakdown.yes,
              fw.assessment_breakdown.no,
              fw.assessment_breakdown.partially,
              fw.assessment_breakdown.not_answered,
              fw.assessment_breakdown.not_applicable,
              fw.assessment_breakdown.answering_percentage,
              fw.assessment_breakdown.total
            ]);
          }
        }
      }

      // 4. Work Progress with Deduplication
      const wpUpdatedAt = (workProgress && workProgress.updated_at) ? new Date(workProgress.updated_at) : null;
      const workProgressDate = parseRecordDate(workProgress?.updated_at);

      if (workProgress && workProgress.evidence) {
        const ev = workProgress.evidence;
        await client.query(`
          INSERT INTO work_progress_evidence (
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
            completion_percentage = EXCLUDED.completion_percentage
        `, [
          org.id,
          ev.completed,
          ev.review,
          ev.in_progress,
          ev.not_started,
          ev.not_applicable,
          ev.total,
          ev.completion_percentage,
          workProgressDate
        ]);
      }

      const controls = data.controls || (workProgress && workProgress.controls);
      if (controls) {
        await client.query(`
          INSERT INTO client_controls (
            organization_id, implemented, partially_implemented, not_implemented,
            in_progress, alternative_implementation, not_applicable, total, implementation_percentage, record_date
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
            implementation_percentage = EXCLUDED.implementation_percentage
        `, [
          org.id,
          controls.implemented,
          controls.partially_implemented,
          controls.not_implemented,
          controls.in_progress,
          controls.alternative_implementation,
          controls.not_applicable,
          controls.total,
          controls.implementation_percentage,
          workProgressDate
        ]);
      }

      const actionItems = data.action_items || (workProgress && workProgress.action_items);
      if (actionItems) {
        await client.query(`
          INSERT INTO action_items (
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
            completion_percentage = EXCLUDED.completion_percentage
        `, [
          org.id,
          actionItems.completed,
          actionItems.review,
          actionItems.in_progress,
          actionItems.not_started,
          actionItems.not_applicable,
          actionItems.total,
          actionItems.completion_percentage,
          workProgressDate
        ]);
      }

      const assessments = data.assessments || (workProgress && workProgress.assessments);
      if (assessments) {
        await client.query(`
          INSERT INTO client_assessments (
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
            answering_percentage = EXCLUDED.answering_percentage
        `, [
          org.id,
          assessments.yes,
          assessments.no,
          assessments.partially,
          assessments.not_answered,
          assessments.not_applicable,
          assessments.total,
          assessments.answering_percentage,
          workProgressDate
        ]);
      }

      const documents = data.documents || (workProgress && workProgress.documents);
      if (documents) {
        await client.query(`
          INSERT INTO client_documents (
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
            approved_percentage = EXCLUDED.approved_percentage
        `, [
          org.id,
          documents.approved,
          documents.in_review,
          documents.ready_for_approval,
          documents.in_progress,
          documents.draft,
          documents.total,
          documents.approved_percentage,
          workProgressDate
        ]);
      }

      console.log(`   🟢 SUCCESS! All data synced for ${org.url_connection_name}\\n`);
    }

  } catch (error) {
    console.error("❌ Database error:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

const targetOrgFromCli = process.argv[2] ? process.argv[2] : null;
syncScalePadData(targetOrgFromCli);

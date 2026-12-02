import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const apiKey = process.env.SCALEPAD_API_KEY;

if (!apiKey) {
  console.error("❌ ERROR: SCALEPAD_API_KEY is not set in your .env file.");
  process.exit(1);
}

async function checkScalePadConnections() {
  const client = await pool.connect();
  try {
    console.log("🔍 Fetching 'Active' organizations from the database...");
    
    // 1. Get all active organizations that have a url_connection_name
    const { rows: orgs } = await client.query(`
      SELECT id, url_connection_name 
      FROM organizations 
      WHERE status = 'Active' 
      AND url_connection_name IS NOT NULL 
      AND url_connection_name != ''
    `);

    if (orgs.length === 0) {
      console.log("⚠️ No Active organizations found with a url_connection_name.");
      return;
    }

    console.log(`✅ Found ${orgs.length} Active organization(s). Checking ScalePad API...\n`);

    // 2. Loop through each organization and check the ScalePad API
    for (const org of orgs) {
      console.log(`▶️ Checking Org ID: ${org.id} | Connection Name: ${org.url_connection_name}`);
      
      const apiUrl = `https://api.scalepad.com/controlmap/v1/clients/health?filter[client.name]=in:${encodeURIComponent(org.url_connection_name)}`;
      
      console.log(`   URL: ${apiUrl}`);

      try {
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            'Accept': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          console.log(`   🟢 SUCCESS! API is working.`);
          console.log(`   📦 Data:`, JSON.stringify(data).substring(0, 200) + (JSON.stringify(data).length > 200 ? '...' : ''));
        } else {
          console.log(`   🔴 FAILED! API returned status: ${response.status} ${response.statusText}`);
          const errText = await response.text();
          console.log(`   ❌ Error Details: ${errText}`);
        }
      } catch (err) {
        console.log(`   🔴 ERROR connecting to API:`, err.message);
      }
      
      console.log("--------------------------------------------------\n");
    }

  } catch (error) {
    console.error("❌ Database query error:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

checkScalePadConnections();

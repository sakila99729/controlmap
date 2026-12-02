import cron from 'node-cron';
import { exec } from 'child_process';
import path from 'path';

// Run every hour (adjust as needed, e.g., '0 * * * *' for hourly)
const schedule = '0 * * * *';

console.log(`🚀 Starting ScalePad Sync Cron Service...`);
console.log(`⏰ Schedule: ${schedule} (Runs every hour)`);

cron.schedule(schedule, () => {
  console.log(`\\n[${new Date().toISOString()}] 🔄 Running ScalePad Sync Job...`);
  
  const scriptPath = path.resolve(process.cwd(), 'scripts', 'sync-scalepad.mjs');
  
  exec(`node "${scriptPath}"`, (error, stdout, stderr) => {
    if (error) {
      console.error(`❌ Cron Job Error: ${error.message}`);
      return;
    }
    if (stderr) {
      console.error(`⚠️ Cron Job Warning: ${stderr}`);
    }
    console.log(`✅ Cron Job Output:\\n${stdout}`);
  });
});

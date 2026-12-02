import cron from 'node-cron';
import { exec } from 'child_process';
import path from 'path';

export function startCronJob() {
  // Run every 6 hours (0 minutes past the hour, every 6th hour)
  const syncSchedule6Hours = '0 */6 * * *';
  
  // Run every day at 23:59:59 (seconds minutes hours day month day-of-week)
  const syncScheduleMidnight = '59 59 23 * * *';
// Run every minute
  const syncScheduleEveryMinute = '* * * * *';
  console.log(`⏰ Schedule 3: ${syncScheduleEveryMinute} (Runs every minute)`);
  console.log(`🚀 Starting ScalePad Sync Cron Service inside application...`);
  console.log(`⏰ Schedule 1: ${syncSchedule6Hours} (Runs every 6 hours)`);
  console.log(`⏰ Schedule 2: ${syncScheduleMidnight} (Runs daily at 23:59:59)`);

  const runSyncTask = (scheduleName) => {
    console.log(`\\n[${new Date().toISOString()}] 🔄 Running ScalePad Sync Job (${scheduleName})...`);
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
  };

  cron.schedule(syncSchedule6Hours, () => runSyncTask('Every 6 Hours'));
  cron.schedule(syncScheduleMidnight, () => runSyncTask('Daily 23:59:59'));
  cron.schedule(syncScheduleEveryMinute, () => runSyncTask('Every Minute'));
}

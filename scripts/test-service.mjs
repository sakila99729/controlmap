import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { scalePadSyncService } from '../src/services/scalepad-sync.service.js';

async function testSync() {
  try {
    console.log("Testing deduplicateExistingData()...");
    const cleanRes = await scalePadSyncService.deduplicateExistingData();
    console.log("Deduplicate result:", cleanRes);

    console.log("Testing sync()...");
    const syncRes = await scalePadSyncService.sync();
    console.log("Sync result:", JSON.stringify(syncRes, null, 2));
  } catch (err) {
    console.error("Test failed:", err);
  }
}

testSync();

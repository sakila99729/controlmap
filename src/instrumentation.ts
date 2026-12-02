export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Only run this on the Node.js runtime (not Edge) to avoid DB connection issues
    try {
      const { OrganizationLevel } = await import('./models/OrganizationLevel');
      const { Organization } = await import('./models/Organization');
      const { UserRole } = await import('./models/UserRole');
      const { User } = await import('./models/User');
      const { ComplianceScore } = await import('./models/ComplianceScore');
      const { RiskScore } = await import('./models/RiskScore');
      const { OrganizationFramework } = await import('./models/OrganizationFramework');
      const { WorkProgress } = await import('./models/WorkProgress');

      console.log('🔄 Checking database tables on startup...');
      
      // Sync levels first because Organization depends on it (foreign key)
      await OrganizationLevel.sync();
      await Organization.sync();
      await UserRole.sync();
      await User.sync();
      await ComplianceScore.sync();
      await RiskScore.sync();
      await OrganizationFramework.sync();
      await WorkProgress.sync();
      
      console.log('🚀 System startup database checks complete.');

      // Start the Background Cron Job
      try {
        const cronModule = await import('../cronjob/cronjob.mjs');
        if (cronModule.startCronJob) {
          cronModule.startCronJob();
        }
      } catch (cronErr) {
        console.error('Failed to start cron job:', cronErr);
      }
    } catch (error) {
      console.error('Failed to sync tables on startup:', error);
    }
  }
}

module.exports = {
  apps: [
    {
      name: 'controlmap-frontend',
      script: './node_modules/next/dist/bin/next',
      args: 'start',
      cwd: __dirname,
      // Keep a single instance so the in-app node-cron job in src/instrumentation.ts
      // does not execute duplicate schedules across cluster workers.
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '380M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};

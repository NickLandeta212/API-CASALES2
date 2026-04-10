const targets = [
  { name: 'backend', url: 'http://localhost:3000' },
  { name: 'frontend', url: 'http://localhost:4200' }
];

async function checkTarget(target) {
  try {
    const response = await fetch(target.url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    console.log(`[OK] ${target.name}: ${target.url} -> ${response.status}`);
    return true;
  } catch (error) {
    console.error(`[FAIL] ${target.name}: ${target.url} -> ${error.message}`);
    return false;
  }
}

async function run() {
  const results = await Promise.all(targets.map(checkTarget));
  const allHealthy = results.every(Boolean);

  if (!allHealthy) {
    process.exit(1);
  }

  console.log('Health check passed for backend and frontend.');
}

run().catch((error) => {
  console.error('Unexpected health check error:', error);
  process.exit(1);
});

const killPort = require('kill-port');

const ports = [3000, 4200];

async function freePorts() {
  const results = await Promise.allSettled(ports.map((port) => killPort(port)));

  results.forEach((result, index) => {
    const port = ports[index];
    if (result.status === 'fulfilled') {
      console.log(`Port ${port} released.`);
    } else {
      // If nothing is listening, we still continue startup safely.
      console.log(`Port ${port} was already free.`);
    }
  });
}

freePorts().catch((error) => {
  console.error('Error while releasing ports:', error);
  process.exit(1);
});

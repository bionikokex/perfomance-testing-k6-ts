export const testScenarios = {
  smoke: {
    name: 'Smoke Test',
    file: 'smoke-test.js',
    description: 'Minimal load test to verify basic functionality',
  },
  load: {
    name: 'Load Test',
    file: 'load-test.js',
    description: 'Sustained moderate load test',
  },
  stress: {
    name: 'Stress Test',
    file: 'stress-test.js',
    description: 'Progressive load increase to find breaking point',
  },
  spike: {
    name: 'Spike Test',
    file: 'spike-test.js',
    description: 'Sudden traffic spike test',
  },
  soak: {
    name: 'Soak Test',
    file: 'soak-test.js',
    description: 'Long duration stability test',
  },
  mixed: {
    name: 'Mixed Workload',
    file: 'mixed-workload.js',
    description: 'Combined read/write operations test',
  },
};

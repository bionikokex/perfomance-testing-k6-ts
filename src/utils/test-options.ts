import { Options } from 'k6/options';

export interface TestScenario {
  name: string;
  description: string;
  options: Partial<Options>;
}

export const smokeTestOptions: Partial<Options> = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export const loadTestOptions: Partial<Options> = {
  stages: [
    { duration: '2m', target: 50 },
    { duration: '5m', target: 50 },
    { duration: '2m', target: 100 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
  },
};

export const stressTestOptions: Partial<Options> = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 200 },
    { duration: '10m', target: 300 },
    { duration: '5m', target: 200 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],
    http_req_failed: ['rate<0.1'],
  },
};

export const spikeTestOptions: Partial<Options> = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 500 },
    { duration: '3m', target: 500 },
    { duration: '30s', target: 50 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.15'],
  },
};

export const soakTestOptions: Partial<Options> = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '30m', target: 100 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<600'],
    http_req_failed: ['rate<0.05'],
    'http_reqs': ['rate>100'],
  },
};

export const scenarios: Record<string, TestScenario> = {
  smoke: {
    name: 'Smoke Test',
    description: 'Quick validation of basic functionality under minimal load',
    options: smokeTestOptions,
  },
  load: {
    name: 'Load Test',
    description: 'Sustained moderate load to verify system stability',
    options: loadTestOptions,
  },
  stress: {
    name: 'Stress Test',
    description: 'Progressive increase in load to find breaking point',
    options: stressTestOptions,
  },
  spike: {
    name: 'Spike Test',
    description: 'Sudden spike in traffic to test resilience',
    options: spikeTestOptions,
  },
  soak: {
    name: 'Soak Test',
    description: 'Extended duration test to find memory leaks and degradation',
    options: soakTestOptions,
  },
};

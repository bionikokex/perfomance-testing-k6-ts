import { Options } from 'k6/options';
import { check, sleep } from 'k6';
import http from 'k6/http';

import { config } from '../utils/config';
import { loadTestOptions } from '../utils/test-options';
import { generatePost, randomInt } from '../utils/data-generator';
import { validateStatus, validatePost } from '../checks/validators';
import { recordOperation, recordError } from '../utils/error-handler';

export const options: Options = {
  ...loadTestOptions,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

const BASE_URL = config.baseUrl;

export default function (): void {
  const scenario = Math.random();
  
  if (scenario < 0.6) {
    executeGetScenario();
  } else if (scenario < 0.85) {
    executeListScenario();
  } else {
    executePostScenario();
  }
  
  sleep(Math.random() * 2 + 0.5);
}

function executeGetScenario(): void {
  const postId = randomInt(1, 100);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/posts/${postId}`, {
    tags: { name: 'get_post', scenario: 'load_test' },
  });
  
  const duration = Date.now() - startTime;
  
  const success = check(res, {
    'GET /posts/:id - status 200': () => validateStatus(res, 200),
    'GET /posts/:id - valid response': () => {
      const data = res.json();
      return validatePost(data).valid;
    },
  });
  
  recordOperation('get_post', duration, success, { scenario: 'load_test' });
  
  if (!success) {
    recordError('http_error', `GET failed with status ${res.status}`, { endpoint: `/posts/${postId}` });
  }
}

function executeListScenario(): void {
  const startTime = Date.now();
  const limit = randomInt(5, 20);
  
  const res = http.get(`${BASE_URL}/posts?_limit=${limit}`, {
    tags: { name: 'list_posts', scenario: 'load_test' },
  });
  
  const duration = Date.now() - startTime;
  
  const success = check(res, {
    'GET /posts - status 200': () => validateStatus(res, 200),
    'GET /posts - returns data': () => {
      const data = res.json() as unknown[];
      return data.length === limit;
    },
  });
  
  recordOperation('list_posts', duration, success, { scenario: 'load_test' });
  
  if (!success) {
    recordError('http_error', `List failed with status ${res.status}`, { endpoint: '/posts' });
  }
}

function executePostScenario(): void {
  const startTime = Date.now();
  const post = generatePost(randomInt(1, 10));
  
  const res = http.post(
    `${BASE_URL}/posts`,
    JSON.stringify(post),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'create_post', scenario: 'load_test' },
    }
  );
  
  const duration = Date.now() - startTime;
  
  const success = check(res, {
    'POST /posts - status 201': () => validateStatus(res, 201),
    'POST /posts - returns created post': () => {
      const data = res.json();
      return validatePost(data).valid;
    },
  });
  
  recordOperation('create_post', duration, success, { scenario: 'load_test' });
  
  if (!success) {
    recordError('http_error', `POST failed with status ${res.status}`, { endpoint: '/posts' });
  }
}

export function handleSummary(data: { metrics: Record<string, unknown> }): Record<string, unknown> {
  const duration = data.metrics?.['http_req_duration'] as { values?: Record<string, number> } | undefined;
  const failed = data.metrics?.['http_req_failed'] as { values?: { rate?: number } } | undefined;
  const checks = data.metrics?.['checks'] as { values?: { rate?: number } } | undefined;
  
  return {
    'stdout': `
  =============================================
  LOAD TEST SUMMARY
  =============================================
  Average Response Time:    ${duration?.values?.avg?.toFixed(2) ?? 'N/A'}ms
  P95 Response Time:        ${duration?.values?.['p(95)']?.toFixed(2) ?? 'N/A'}ms
  P99 Response Time:        ${duration?.values?.['p(99)']?.toFixed(2) ?? 'N/A'}ms
  Request Failure Rate:     ${((failed?.values?.rate ?? 0) * 100).toFixed(2)}%
  Check Pass Rate:          ${((checks?.values?.rate ?? 0) * 100).toFixed(2)}%
  =============================================
  `,
    'summary.json': JSON.stringify(data),
    'reports/load-test-summary.json': JSON.stringify({
      timestamp: new Date().toISOString(),
      testType: 'load',
      avgResponseTime: duration?.values?.avg ?? 0,
      p95ResponseTime: duration?.values?.['p(95)'] ?? 0,
      p99ResponseTime: duration?.values?.['p(99)'] ?? 0,
      failureRate: failed?.values?.rate ?? 0,
      checkPassRate: checks?.values?.rate ?? 0,
    }),
  };
}

import { Options } from 'k6/options';
import { check, sleep } from 'k6';
import http from 'k6/http';

import { config } from '../utils/config';
import { generatePost, randomInt } from '../utils/data-generator';
import { smokeTestOptions } from '../utils/test-options';
import { validateStatus, validateJsonStructure, validatePost } from '../checks/validators';

export const options: Options = {
  ...smokeTestOptions,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

const BASE_URL = config.baseUrl;

export default function (): void {
  const postId = randomInt(1, 100);
  
  const getRes = http.get(`${BASE_URL}/posts/${postId}`);
  
  check(getRes, {
    'GET /posts/:id - status is 200': () => validateStatus(getRes, 200),
    'GET /posts/:id - response time < 500ms': () => getRes.timings.duration < 500,
    'GET /posts/:id - has valid structure': () => {
      const data = getRes.json();
      return validateJsonStructure(data, ['id', 'title', 'body', 'userId']).valid;
    },
    'GET /posts/:id - has valid data': () => {
      const data = getRes.json();
      return validatePost(data).valid;
    },
  });
  
  const listRes = http.get(`${BASE_URL}/posts`);
  
  check(listRes, {
    'GET /posts - status is 200': () => validateStatus(listRes, 200),
    'GET /posts - returns array': () => Array.isArray(listRes.json()),
    'GET /posts - has expected length': () => {
      const data = listRes.json() as unknown[];
      return data.length === 100;
    },
  });
  
  const newPost = generatePost(1);
  
  const postRes = http.post(`${BASE_URL}/posts`, JSON.stringify(newPost), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  check(postRes, {
    'POST /posts - status is 201': () => validateStatus(postRes, 201),
    'POST /posts - response time < 500ms': () => postRes.timings.duration < 500,
    'POST /posts - returns created post': () => {
      const data = postRes.json();
      return validatePost(data).valid;
    },
  });
  
  sleep(1);
}

export function handleSummary(data: { metrics: Record<string, unknown> }): Record<string, unknown> {
  return {
    'stdout': textSummary(data),
    'summary.json': JSON.stringify(data),
  };
}

function textSummary(data: { metrics: Record<string, unknown> }): string {
  const duration = data.metrics?.['http_req_duration'] as { values?: { avg?: number } } | undefined;
  const avgDuration = duration?.values?.avg ?? 0;
  
  return `
  =============================================
  SMOKE TEST SUMMARY
  =============================================
  Average Response Time: ${avgDuration.toFixed(2)}ms
  =============================================
  `;
}

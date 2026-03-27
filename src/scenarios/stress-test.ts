import { Options } from 'k6/options';
import { check, sleep } from 'k6';
import http from 'k6/http';

import { config } from '../utils/config';
import { stressTestOptions } from '../utils/test-options';
import { randomInt } from '../utils/data-generator';
import { validateStatus, validatePost } from '../checks/validators';
import { recordError } from '../utils/error-handler';

export const options: Options = {
  ...stressTestOptions,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
};

const BASE_URL = config.baseUrl;

export default function (): void {
  const endpoints = [
    { path: '/posts', weight: 40 },
    { path: '/users', weight: 25 },
    { path: '/comments', weight: 20 },
    { path: '/albums', weight: 15 },
  ];
  
  const selected = weightedRandom(endpoints);
  const postId = randomInt(1, 100);
  
  let res: http.Response;
  let success = false;
  
  switch (selected.path) {
    case '/posts':
      if (Math.random() < 0.7) {
        res = http.get(`${BASE_URL}/posts/${postId}`, {
          tags: { name: 'get_post', endpoint: '/posts/:id' },
        });
        success = check(res, {
          'status is 200': () => validateStatus(res, 200),
          'response is valid post': () => validatePost(res.json()).valid,
        });
      } else {
        const limit = randomInt(10, 50);
        res = http.get(`${BASE_URL}/posts?_limit=${limit}`, {
          tags: { name: 'list_posts', endpoint: '/posts' },
        });
        success = check(res, {
          'status is 200': () => validateStatus(res, 200),
        });
      }
      break;
      
    case '/users': {
      const userId = randomInt(1, 10);
      res = http.get(`${BASE_URL}/users/${userId}`, {
        tags: { name: 'get_user', endpoint: '/users/:id' },
      });
      success = check(res, {
        'status is 200': () => validateStatus(res, 200),
        'has user data': () => {
          const data = res.json() as Record<string, unknown>;
          return 'id' in data && 'name' in data;
        },
      });
      break;
    }
    
    case '/comments': {
      const commentId = randomInt(1, 500);
      res = http.get(`${BASE_URL}/comments/${commentId}`, {
        tags: { name: 'get_comment', endpoint: '/comments/:id' },
      });
      success = check(res, {
        'status is 200': () => validateStatus(res, 200),
      });
      break;
    }
    
    case '/albums':
      if (Math.random() < 0.5) {
        const albumId = randomInt(1, 100);
        res = http.get(`${BASE_URL}/albums/${albumId}`, {
          tags: { name: 'get_album', endpoint: '/albums/:id' },
        });
      } else {
        res = http.get(`${BASE_URL}/albums?_limit=20`, {
          tags: { name: 'list_albums', endpoint: '/albums' },
        });
      }
      success = check(res, {
        'status is 200': () => validateStatus(res, 200),
      });
      break;
      
    default:
      res = http.get(`${BASE_URL}/posts`);
      success = check(res, {
        'status is 200': () => validateStatus(res, 200),
      });
  }
  
  if (!success) {
    recordError('stress_test_failed', `Request to ${selected.path} failed`, { 
      endpoint: selected.path,
      status: (res as http.Response).status.toString(),
    });
  }
  
  sleep(Math.random() * 0.5 + 0.1);
}

function weightedRandom(items: Array<{ path: string; weight: number }>): { path: string; weight: number } {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) {
      return item;
    }
  }
  
  return items[items.length - 1];
}

export function handleSummary(data: { metrics: Record<string, unknown> }): Record<string, unknown> {
  const duration = data.metrics?.['http_req_duration'] as { values?: Record<string, number> } | undefined;
  const failed = data.metrics?.['http_req_failed'] as { values?: { rate?: number; count?: number } } | undefined;
  const checks = data.metrics?.['checks'] as { values?: { rate?: number } } | undefined;
  const reqs = data.metrics?.['http_reqs'] as { values?: { count?: number } } | undefined;
  
  return {
    'stdout': `
  =============================================
  STRESS TEST SUMMARY
  =============================================
  Total Requests:           ${reqs?.values?.count ?? 'N/A'}
  Average Response Time:     ${duration?.values?.avg?.toFixed(2) ?? 'N/A'}ms
  P95 Response Time:         ${duration?.values?.['p(95)']?.toFixed(2) ?? 'N/A'}ms
  P99 Response Time:         ${duration?.values?.['p(99)']?.toFixed(2) ?? 'N/A'}ms
  Max Response Time:         ${duration?.values?.max?.toFixed(2) ?? 'N/A'}ms
  Request Failure Rate:      ${((failed?.values?.rate ?? 0) * 100).toFixed(2)}%
  Failed Requests:           ${failed?.values?.count ?? 'N/A'}
  Check Pass Rate:           ${((checks?.values?.rate ?? 0) * 100).toFixed(2)}%
  =============================================
  `,
    'summary.json': JSON.stringify(data),
    'reports/stress-test-summary.json': JSON.stringify({
      timestamp: new Date().toISOString(),
      testType: 'stress',
      totalRequests: reqs?.values?.count ?? 0,
      avgResponseTime: duration?.values?.avg ?? 0,
      p95ResponseTime: duration?.values?.['p(95)'] ?? 0,
      p99ResponseTime: duration?.values?.['p(99)'] ?? 0,
      maxResponseTime: duration?.values?.max ?? 0,
      failureRate: failed?.values?.rate ?? 0,
      failedRequests: failed?.values?.count ?? 0,
      checkPassRate: checks?.values?.rate ?? 0,
    }),
  };
}

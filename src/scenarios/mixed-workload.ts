import { Options } from 'k6/options';
import { check, sleep, group } from 'k6';
import http from 'k6/http';

import { config } from '../utils/config';
import { loadTestOptions } from '../utils/test-options';
import { generatePost, randomInt } from '../utils/data-generator';
import { validateStatus, validatePost } from '../checks/validators';

export const options: Options = {
  vus: 50,
  duration: '10m',
  ...loadTestOptions,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
};

const BASE_URL = config.baseUrl;

const workloadConfig = {
  readHeavy: { read: 70, write: 20, mixed: 10 },
  balanced: { read: 50, write: 35, mixed: 15 },
  writeHeavy: { read: 30, write: 55, mixed: 15 },
};

const currentWorkload = workloadConfig.balanced;

const aggregatedMetrics = {
  getPost: { count: 0, errors: 0, totalTime: 0 },
  listPosts: { count: 0, errors: 0, totalTime: 0 },
  createPost: { count: 0, errors: 0, totalTime: 0 },
  updatePost: { count: 0, errors: 0, totalTime: 0 },
  getUser: { count: 0, errors: 0, totalTime: 0 },
  getComments: { count: 0, errors: 0, totalTime: 0 },
  batchOps: { count: 0, errors: 0, totalTime: 0 },
};

export default function (): void {
  const workloadType = determineWorkload();
  
  switch (workloadType) {
    case 'read':
      executeReadWorkload();
      break;
    case 'write':
      executeWriteWorkload();
      break;
    case 'mixed':
      executeMixedWorkload();
      break;
  }
  
  sleep(Math.random() * 2 + 0.5);
}

function determineWorkload(): 'read' | 'write' | 'mixed' {
  const rand = Math.random() * 100;
  
  if (rand < currentWorkload.read) return 'read';
  if (rand < currentWorkload.read + currentWorkload.write) return 'write';
  return 'mixed';
}

function executeReadWorkload(): void {
  group('Read Operations', () => {
    const operation = Math.random();
    
    if (operation < 0.4) {
      getPost();
    } else if (operation < 0.7) {
      listPosts();
    } else if (operation < 0.85) {
      getUser();
    } else {
      getComments();
    }
  });
}

function executeWriteWorkload(): void {
  group('Write Operations', () => {
    const operation = Math.random();
    
    if (operation < 0.6) {
      createPost();
    } else if (operation < 0.85) {
      updatePost();
    } else {
      createPost();
      getPost();
    }
  });
}

function executeMixedWorkload(): void {
  group('Mixed Operations', () => {
    const postId = randomInt(1, 100);
    const userId = randomInt(1, 10);
    
    const res = http.batch([
      ['GET', `${BASE_URL}/posts/${postId}`, null, { tags: { name: 'mixed_get_post' } }],
      ['GET', `${BASE_URL}/users/${userId}`, null, { tags: { name: 'mixed_get_user' } }],
      ['GET', `${BASE_URL}/comments?postId=${postId}`, null, { tags: { name: 'mixed_get_comments' } }],
    ]);
    
    aggregatedMetrics.batchOps.count++;
    const batchDuration = res.reduce((sum, r) => sum + (r.timings?.duration ?? 0), 0);
    aggregatedMetrics.batchOps.totalTime += batchDuration;
    
    const hasError = res.filter(r => r.status !== 200).length > 0;
    if (hasError) {
      aggregatedMetrics.batchOps.errors++;
    }
    
    check(res[0], {
      'batch - post retrieved': () => validateStatus(res[0], 200),
    });
  });
}

function getPost(): void {
  const postId = randomInt(1, 100);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/posts/${postId}`, {
    tags: { name: 'get_post', category: 'read' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'valid post': () => validatePost(res.json()).valid,
  });
  
  aggregatedMetrics.getPost.count++;
  aggregatedMetrics.getPost.totalTime += Date.now() - startTime;
  if (!success) aggregatedMetrics.getPost.errors++;
}

function listPosts(): void {
  const limit = randomInt(10, 30);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/posts?_limit=${limit}`, {
    tags: { name: 'list_posts', category: 'read' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'returns posts': () => {
      const data = res.json() as unknown[];
      return data.length > 0;
    },
  });
  
  aggregatedMetrics.listPosts.count++;
  aggregatedMetrics.listPosts.totalTime += Date.now() - startTime;
  if (!success) aggregatedMetrics.listPosts.errors++;
}

function createPost(): void {
  const post = generatePost(randomInt(1, 10));
  const startTime = Date.now();
  
  const res = http.post(`${BASE_URL}/posts`, JSON.stringify(post), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'create_post', category: 'write' },
  });
  
  const success = check(res, {
    'status 201': () => validateStatus(res, 201),
    'returns created post': () => validatePost(res.json()).valid,
  });
  
  aggregatedMetrics.createPost.count++;
  aggregatedMetrics.createPost.totalTime += Date.now() - startTime;
  if (!success) aggregatedMetrics.createPost.errors++;
}

function updatePost(): void {
  const postId = randomInt(1, 100);
  const updates = { title: `Updated title ${Date.now()}`, body: 'Updated body content' };
  const startTime = Date.now();
  
  const res = http.patch(`${BASE_URL}/posts/${postId}`, JSON.stringify(updates), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'update_post', category: 'write' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'update successful': () => {
      const data = res.json() as Record<string, unknown>;
      return data.title === updates.title;
    },
  });
  
  aggregatedMetrics.updatePost.count++;
  aggregatedMetrics.updatePost.totalTime += Date.now() - startTime;
  if (!success) aggregatedMetrics.updatePost.errors++;
}

function getUser(): void {
  const userId = randomInt(1, 10);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/users/${userId}`, {
    tags: { name: 'get_user', category: 'read' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'has user data': () => {
      const data = res.json() as Record<string, unknown>;
      return 'id' in data && 'name' in data;
    },
  });
  
  aggregatedMetrics.getUser.count++;
  aggregatedMetrics.getUser.totalTime += Date.now() - startTime;
  if (!success) aggregatedMetrics.getUser.errors++;
}

function getComments(): void {
  const postId = randomInt(1, 100);
  const limit = randomInt(5, 15);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/posts/${postId}/comments?_limit=${limit}`, {
    tags: { name: 'get_comments', category: 'read' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'returns comments': () => {
      const data = res.json() as unknown[];
      return data.length > 0;
    },
  });
  
  aggregatedMetrics.getComments.count++;
  aggregatedMetrics.getComments.totalTime += Date.now() - startTime;
  if (!success) aggregatedMetrics.getComments.errors++;
}

function calculateAvg(metric: { count: number; totalTime: number }): number {
  return metric.count > 0 ? metric.totalTime / metric.count : 0;
}

function formatMetricRow(name: string, metric: { count: number; errors: number; totalTime: number }): string {
  const avg = calculateAvg(metric);
  const errorRate = metric.count > 0 ? (metric.errors / metric.count * 100).toFixed(2) : '0.00';
  return `  ${name.padEnd(15)} ${metric.count.toString().padStart(8)} ${avg.toFixed(2).padStart(10)}ms ${errorRate.padStart(8)}%`;
}

export function handleSummary(data: { metrics: Record<string, unknown> }): Record<string, unknown> {
  const duration = data.metrics?.['http_req_duration'] as { values?: Record<string, number> } | undefined;
  const failed = data.metrics?.['http_req_failed'] as { values?: { rate?: number; count?: number } } | undefined;
  const reqs = data.metrics?.['http_reqs'] as { values?: { count?: number; rate?: number } } | undefined;
  
  const totalOps = Object.values(aggregatedMetrics).reduce((sum, m) => sum + m.count, 0);
  const totalErrors = Object.values(aggregatedMetrics).reduce((sum, m) => sum + m.errors, 0);
  
  return {
    'stdout': `
  =============================================
  MIXED WORKLOAD TEST SUMMARY
  =============================================
  Total Operations:          ${totalOps}
  Total Errors:              ${totalErrors}
  Request Rate:              ${reqs?.values?.rate?.toFixed(2) ?? 'N/A'} req/s
  
  OPERATION BREAKDOWN:
  ${formatMetricRow('get_post', aggregatedMetrics.getPost)}
  ${formatMetricRow('list_posts', aggregatedMetrics.listPosts)}
  ${formatMetricRow('create_post', aggregatedMetrics.createPost)}
  ${formatMetricRow('update_post', aggregatedMetrics.updatePost)}
  ${formatMetricRow('get_user', aggregatedMetrics.getUser)}
  ${formatMetricRow('get_comments', aggregatedMetrics.getComments)}
  ${formatMetricRow('batch_ops', aggregatedMetrics.batchOps)}
  
  RESPONSE TIMES:
    Average:                   ${duration?.values?.avg?.toFixed(2) ?? 'N/A'}ms
    P50 (Median):              ${duration?.values?.med?.toFixed(2) ?? 'N/A'}ms
    P95:                       ${duration?.values?.['p(95)']?.toFixed(2) ?? 'N/A'}ms
    P99:                       ${duration?.values?.['p(99)']?.toFixed(2) ?? 'N/A'}ms
    Max:                       ${duration?.values?.max?.toFixed(2) ?? 'N/A'}ms
  
  OVERALL:
    Failure Rate:             ${((failed?.values?.rate ?? 0) * 100).toFixed(2)}%
  =============================================
  `,
    'summary.json': JSON.stringify(data),
    'reports/mixed-workload-summary.json': JSON.stringify({
      timestamp: new Date().toISOString(),
      testType: 'mixed_workload',
      totalOperations: totalOps,
      totalErrors: totalErrors,
      operations: aggregatedMetrics,
      responseTimes: {
        avg: duration?.values?.avg ?? 0,
        p50: duration?.values?.med ?? 0,
        p95: duration?.values?.['p(95)'] ?? 0,
        p99: duration?.values?.['p(99)'] ?? 0,
        max: duration?.values?.max ?? 0,
      },
      failureRate: failed?.values?.rate ?? 0,
      requestRate: reqs?.values?.rate ?? 0,
    }),
  };
}

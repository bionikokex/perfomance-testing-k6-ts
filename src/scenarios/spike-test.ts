import { Options } from 'k6/options';
import { check, sleep } from 'k6';
import http from 'k6/http';

import { config } from '../utils/config';
import { spikeTestOptions } from '../utils/test-options';
import { generatePost, randomInt } from '../utils/data-generator';
import { validateStatus, validatePost } from '../checks/validators';

export const options: Options = {
  ...spikeTestOptions,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
};

const BASE_URL = config.baseUrl;

const spikeMetrics = {
  baseline: { requests: 0, errors: 0, totalTime: 0 },
  spike: { requests: 0, errors: 0, totalTime: 0 },
};

export default function (): void {
  const isSpikePhase = isSpike();
  
  const operations = [
    { name: 'get_post', weight: 35, execute: executeGetPost },
    { name: 'list_posts', weight: 30, execute: executeListPosts },
    { name: 'create_post', weight: 25, execute: executeCreatePost },
    { name: 'get_user', weight: 10, execute: executeGetUser },
  ];
  
  const selected = weightedRandom(operations);
  selected.execute();
  
  if (isSpikePhase) {
    spikeMetrics.spike.requests++;
    sleep(Math.random() * 0.1);
  } else {
    spikeMetrics.baseline.requests++;
    sleep(Math.random() * 2 + 1);
  }
}

function isSpike(): boolean {
  const currentStage = __ENV['__STAGE'] || 'unknown';
  return currentStage.includes('spike') || currentStage === 'high';
}

function executeGetPost(): void {
  const postId = randomInt(1, 100);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/posts/${postId}`, {
    tags: { name: 'get_post', test_phase: isSpike() ? 'spike' : 'baseline' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'valid post': () => validatePost(res.json()).valid,
    'response time < 1s': () => res.timings.duration < 1000,
  });
  
  trackMetrics('get_post', Date.now() - startTime, success);
}

function executeListPosts(): void {
  const limit = randomInt(10, 30);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/posts?_limit=${limit}`, {
    tags: { name: 'list_posts', test_phase: isSpike() ? 'spike' : 'baseline' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'response time < 1s': () => res.timings.duration < 1000,
  });
  
  trackMetrics('list_posts', Date.now() - startTime, success);
}

function executeCreatePost(): void {
  const post = generatePost(randomInt(1, 10));
  const startTime = Date.now();
  
  const res = http.post(`${BASE_URL}/posts`, JSON.stringify(post), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'create_post', test_phase: isSpike() ? 'spike' : 'baseline' },
  });
  
  const success = check(res, {
    'status 201': () => validateStatus(res, 201),
    'response time < 1s': () => res.timings.duration < 1000,
  });
  
  trackMetrics('create_post', Date.now() - startTime, success);
}

function executeGetUser(): void {
  const userId = randomInt(1, 10);
  const startTime = Date.now();
  
  const res = http.get(`${BASE_URL}/users/${userId}`, {
    tags: { name: 'get_user', test_phase: isSpike() ? 'spike' : 'baseline' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'response time < 1s': () => res.timings.duration < 1000,
  });
  
  trackMetrics('get_user', Date.now() - startTime, success);
}

function trackMetrics(operation: string, duration: number, success: boolean): void {
  if (isSpike()) {
    spikeMetrics.spike.totalTime += duration;
    if (!success) spikeMetrics.spike.errors++;
  } else {
    spikeMetrics.baseline.totalTime += duration;
    if (!success) spikeMetrics.baseline.errors++;
  }
}

function weightedRandom<T extends { weight: number }>(items: T[]): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item;
  }
  
  return items[items.length - 1];
}

export function handleSummary(data: { metrics: Record<string, unknown> }): Record<string, unknown> {
  const duration = data.metrics?.['http_req_duration'] as { values?: Record<string, number> } | undefined;
  const failed = data.metrics?.['http_req_failed'] as { values?: { rate?: number; count?: number } } | undefined;
  
  const baselineAvg = spikeMetrics.baseline.requests > 0 
    ? spikeMetrics.baseline.totalTime / spikeMetrics.baseline.requests 
    : 0;
  const spikeAvg = spikeMetrics.spike.requests > 0 
    ? spikeMetrics.spike.totalTime / spikeMetrics.spike.requests 
    : 0;
  
  return {
    'stdout': `
  =============================================
  SPIKE TEST SUMMARY
  =============================================
  BASELINE PHASE:
    Requests:                 ${spikeMetrics.baseline.requests}
    Average Response Time:    ${baselineAvg.toFixed(2)}ms
    Errors:                   ${spikeMetrics.baseline.errors}
  
  SPIKE PHASE:
    Requests:                 ${spikeMetrics.spike.requests}
    Average Response Time:     ${spikeAvg.toFixed(2)}ms
    Errors:                   ${spikeMetrics.spike.errors}
  
  OVERALL:
    Average Response Time:     ${duration?.values?.avg?.toFixed(2) ?? 'N/A'}ms
    P95 Response Time:         ${duration?.values?.['p(95)']?.toFixed(2) ?? 'N/A'}ms
    P99 Response Time:         ${duration?.values?.['p(99)']?.toFixed(2) ?? 'N/A'}ms
    Max Response Time:         ${duration?.values?.max?.toFixed(2) ?? 'N/A'}ms
    Failure Rate:             ${((failed?.values?.rate ?? 0) * 100).toFixed(2)}%
    Failed Requests:           ${failed?.values?.count ?? 'N/A'}
  =============================================
  `,
    'summary.json': JSON.stringify(data),
    'reports/spike-test-summary.json': JSON.stringify({
      timestamp: new Date().toISOString(),
      testType: 'spike',
      baseline: spikeMetrics.baseline,
      spike: spikeMetrics.spike,
      avgResponseTime: duration?.values?.avg ?? 0,
      p95ResponseTime: duration?.values?.['p(95)'] ?? 0,
      p99ResponseTime: duration?.values?.['p(99)'] ?? 0,
      failureRate: failed?.values?.rate ?? 0,
    }),
  };
}

import { Options } from 'k6/options';
import { check, sleep } from 'k6';
import http from 'k6/http';

import { config } from '../utils/config';
import { soakTestOptions } from '../utils/test-options';
import { generatePost, randomInt } from '../utils/data-generator';
import { validateStatus, validatePost } from '../checks/validators';

export const options: Options = {
  ...soakTestOptions,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
};

const BASE_URL = config.baseUrl;

const soakMetrics = {
  totalRequests: 0,
  totalErrors: 0,
  responseTimes: [] as number[],
  errorsByType: {} as Record<string, number>,
  memorySnapshots: [] as Array<{ timestamp: number; used: number }>,
  startTime: Date.now(),
};

export default function (): void {
  const operationType = Math.random();
  
  if (operationType < 0.5) {
    executeReadOperations();
  } else if (operationType < 0.8) {
    executeWriteOperations();
  } else {
    executeMixedOperations();
  }
  
  soakMetrics.totalRequests++;
  
  if (soakMetrics.totalRequests % 100 === 0) {
    recordMemorySnapshot();
  }
  
  sleep(Math.random() * 3 + 1);
}

function executeReadOperations(): void {
  const postId = randomInt(1, 100);
  
  const res = http.get(`${BASE_URL}/posts/${postId}`, {
    tags: { name: 'get_post', operation: 'read' },
  });
  
  const success = check(res, {
    'status 200': () => validateStatus(res, 200),
    'valid post': () => validatePost(res.json()).valid,
  });
  
  recordOperationMetrics('get_post', res.timings.duration, success);
}

function executeWriteOperations(): void {
  const post = generatePost(randomInt(1, 10));
  
  const res = http.post(`${BASE_URL}/posts`, JSON.stringify(post), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'create_post', operation: 'write' },
  });
  
  const success = check(res, {
    'status 201': () => validateStatus(res, 201),
    'returns created post': () => validatePost(res.json()).valid,
  });
  
  recordOperationMetrics('create_post', res.timings.duration, success);
}

function executeMixedOperations(): void {
  const postId = randomInt(1, 100);
  
  http.batch([
    ['GET', `${BASE_URL}/posts/${postId}`, null, { tags: { name: 'batch_get_post' } }],
    ['GET', `${BASE_URL}/users/${randomInt(1, 10)}`, null, { tags: { name: 'batch_get_user' } }],
    ['GET', `${BASE_URL}/comments?postId=${postId}`, null, { tags: { name: 'batch_get_comments' } }],
  ]);
  
  recordOperationMetrics('batch_request', 0, true);
}

function recordOperationMetrics(operation: string, duration: number, success: boolean): void {
  if (duration > 0) {
    soakMetrics.responseTimes.push(duration);
    
    if (soakMetrics.responseTimes.length > 10000) {
      soakMetrics.responseTimes = soakMetrics.responseTimes.slice(-5000);
    }
  }
  
  if (!success) {
    soakMetrics.totalErrors++;
    soakMetrics.errorsByType[operation] = (soakMetrics.errorsByType[operation] || 0) + 1;
  }
}

function recordMemorySnapshot(): void {
  const now = Date.now();
  
  soakMetrics.memorySnapshots.push({
    timestamp: now,
    used: 0,
  });
  
  if (soakMetrics.memorySnapshots.length > 500) {
    soakMetrics.memorySnapshots.shift();
  }
}

function calculatePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0;
  
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[index] ?? sorted[sorted.length - 1];
}

function calculateTrend(): 'stable' | 'degrading' | 'improving' {
  if (soakMetrics.responseTimes.length < 100) return 'stable';
  
  const recent = soakMetrics.responseTimes.slice(-100);
  const older = soakMetrics.responseTimes.slice(-200, -100);
  
  if (older.length === 0) return 'stable';
  
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
  
  const changePercent = ((recentAvg - olderAvg) / olderAvg) * 100;
  
  if (changePercent > 10) return 'degrading';
  if (changePercent < -10) return 'improving';
  return 'stable';
}

export function handleSummary(data: { metrics: Record<string, unknown> }): Record<string, unknown> {
  const duration = data.metrics?.['http_req_duration'] as { values?: Record<string, number> } | undefined;
  const failed = data.metrics?.['http_req_failed'] as { values?: { rate?: number; count?: number } } | undefined;
  
  const elapsedMinutes = (Date.now() - soakMetrics.startTime) / 60000;
  const p95 = calculatePercentile(soakMetrics.responseTimes, 95);
  const p99 = calculatePercentile(soakMetrics.responseTimes, 99);
  const trend = calculateTrend();
  
  const throughput = elapsedMinutes > 0 ? soakMetrics.totalRequests / elapsedMinutes : 0;
  
  return {
    'stdout': `
  =============================================
  SOAK TEST SUMMARY
  =============================================
  Test Duration:             ${elapsedMinutes.toFixed(2)} minutes
  Total Requests:            ${soakMetrics.totalRequests}
  Throughput:                 ${throughput.toFixed(2)} req/min
  
  RESPONSE TIMES:
    Average:                   ${duration?.values?.avg?.toFixed(2) ?? 'N/A'}ms
    P50 (Median):              ${duration?.values?.med?.toFixed(2) ?? 'N/A'}ms
    P95:                       ${p95.toFixed(2)}ms
    P99:                       ${p99.toFixed(2)}ms
    Max:                       ${duration?.values?.max?.toFixed(2) ?? 'N/A'}ms
  
  ERRORS:
    Total Errors:             ${soakMetrics.totalErrors}
    Error Rate:               ${((failed?.values?.rate ?? 0) * 100).toFixed(2)}%
    Errors by Type:            ${JSON.stringify(soakMetrics.errorsByType)}
  
  STABILITY TREND:            ${trend.toUpperCase()}
    (comparing recent vs earlier response times)
  =============================================
  `,
    'summary.json': JSON.stringify(data),
    'reports/soak-test-summary.json': JSON.stringify({
      timestamp: new Date().toISOString(),
      testType: 'soak',
      durationMinutes: elapsedMinutes,
      totalRequests: soakMetrics.totalRequests,
      throughput: throughput,
      responseTimes: {
        avg: duration?.values?.avg ?? 0,
        p95: p95,
        p99: p99,
        max: duration?.values?.max ?? 0,
      },
      errors: {
        total: soakMetrics.totalErrors,
        rate: failed?.values?.rate ?? 0,
        byType: soakMetrics.errorsByType,
      },
      trend: trend,
      memorySnapshots: soakMetrics.memorySnapshots.length,
    }),
  };
}

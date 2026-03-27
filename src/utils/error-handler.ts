import { Counter, Trend, Rate } from 'k6/metrics';

export const errorCounter = new Counter('errors_total');
export const errorByType = new Counter('errors_by_type');
export const operationDuration = new Trend('operation_duration');
export const errorRate = new Rate('error_rate');

export function recordError(errorType: string, errorMessage: string, context?: Record<string, string>): void {
  errorCounter.add(1, context);
  errorByType.add(1, { type: errorType });
  errorRate.add(1);
}

export function recordSuccess(_context?: Record<string, string>): void {
  errorRate.add(0);
}

export function recordOperation(name: string, duration: number, success: boolean, context?: Record<string, string>): void {
  operationDuration.add(duration, { operation: name, ...context });
  
  if (success) {
    recordSuccess(context);
  } else {
    recordError('operation_failed', `${name} failed`, context);
  }
}

export interface ErrorReport {
  totalErrors: number;
  errorTypes: Record<string, number>;
  errorRate: number;
  lastError?: string;
}

const errorLog: Array<{ timestamp: number; type: string; message: string }> = [];
const MAX_LOG_SIZE = 1000;

export function logError(type: string, message: string): void {
  errorLog.push({
    timestamp: Date.now(),
    type,
    message,
  });
  
  if (errorLog.length > MAX_LOG_SIZE) {
    errorLog.shift();
  }
}

export function getErrorReport(): ErrorReport {
  const errorTypes: Record<string, number> = {};
  let totalErrors = 0;
  let lastError: string | undefined;
  
  for (const error of errorLog) {
    totalErrors++;
    errorTypes[error.type] = (errorTypes[error.type] || 0) + 1;
    lastError = `${error.type}: ${error.message}`;
  }
  
  return {
    totalErrors,
    errorTypes,
    errorRate: totalErrors / Math.max(errorLog.length, 1),
    lastError,
  };
}

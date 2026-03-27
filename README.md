# k6 TypeScript Load Testing Project

[![CI](https://github.com/USER/perfomance-testing-k6-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/USER/perfomance-testing-k6-ts/actions/workflows/ci.yml)
![k6](https://img.shields.io/badge/k6-Load%20Testing-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![esbuild](https://img.shields.io/badge/esbuild-Bundler-yellow)
![Victoria Metrics](https://img.shields.io/badge/Victoria%20Metrics-Metrics-green)
![Grafana](https://img.shields.io/badge/Grafana-Dashboards-red)
![ESLint](https://img.shields.io/badge/ESLint-9-blue)
![Yarn](https://img.shields.io/badge/Yarn-1.22-orange)

Production-ready load testing setup using k6 with TypeScript, compiled via esbuild, and metrics visualization with Victoria Metrics and Grafana.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Development](#development)
- [Test Scenarios](#test-scenarios)
- [Metrics & Monitoring](#metrics--monitoring)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)

## Overview

This project provides a complete solution for performance testing with:

- **TypeScript** for type-safe test scripts
- **esbuild** for fast TypeScript compilation to JavaScript
- **k6** as the load testing engine
- **Victoria Metrics** for metrics storage and querying
- **Grafana** for visualization and dashboards

## Features

- 6 pre-built test scenarios (smoke, load, stress, spike, soak, mixed workload)
- Modular architecture with reusable utilities and HTTP client
- Custom metrics collection and error tracking
- Response validation with configurable checks
- Real-time metrics streaming to Victoria Metrics
- Pre-configured Grafana dashboards
- Docker Compose for easy deployment
- Dockerfile for CI/CD and scheduled tests
- GitHub Actions workflow with scheduled jobs (8:00 and 20:00 UTC)
- ESLint 10 + TypeScript for code quality
- Husky + lint-staged for pre-commit hooks (lint + typecheck on every commit)

## Project Structure

```
perfomance-testing-k6-ts/
├── src/
│   ├── scenarios/          # Test scenarios
│   │   ├── smoke-test.ts
│   │   ├── load-test.ts
│   │   ├── stress-test.ts
│   │   ├── spike-test.ts
│   │   ├── soak-test.ts
│   │   └── mixed-workload.ts
│   ├── utils/              # Shared utilities
│   │   ├── config.ts       # Configuration
│   │   ├── http-client.ts  # HTTP wrapper
│   │   ├── data-generator.ts
│   │   ├── error-handler.ts
│   │   └── test-options.ts
│   └── checks/             # Validation helpers
│       ├── validators.ts
│       └── errors.ts
├── docker/
│   └── victoria-metrics/       # Monitoring stack
│       ├── docker-compose.yml
│       ├── prometheus.yml
│       └── provisioning/       # Grafana configs
├── scripts/
│   ├── run-with-metrics.sh
│   ├── run-scheduled-test.sh
│   └── generate-reports.sh
├── .github/workflows/
│   └── ci.yml                 # GitHub Actions (CI + scheduled tests)
├── reports/                    # Test reports
├── dist/                       # Compiled JavaScript
├── Dockerfile                   # For CI/CD and scheduled tests
├── package.json
├── tsconfig.json
├── eslint.config.mjs
├── esbuild.config.js
├── Makefile
└── README.md
```

## Prerequisites

- Node.js 18+
- Docker and Docker Compose
- k6 (optional, can use npx)
- Yarn 1.x

### Install Dependencies

```bash
yarn install
```

## Quick Start

### 1. Start Monitoring Stack

```bash
# Start Victoria Metrics + Grafana
make docker-up

# Or manually
docker-compose -f docker/victoria-metrics/docker-compose.yml up -d
```

Services will be available at:
- **Grafana**: http://localhost:3000 (admin/admin)
- **Victoria Metrics**: http://localhost:8428

### 2. Build TypeScript

```bash
yarn build
```

### 3. Run Tests

```bash
# Run a specific test
make test:smoke
make test:load
make test:stress

# Run all tests
make test:all

# Run with metrics collection
./scripts/run-with-metrics.sh
```

## Development

### Commands

| Command | Description |
|---------|-------------|
| `yarn build` | Compile TypeScript to JavaScript |
| `yarn build:watch` | Watch mode for development |
| `yarn typecheck` | Run TypeScript type checking |
| `yarn lint` | Run ESLint |
| `yarn lint:fix` | Run ESLint with auto-fix |
| `make docker-up` | Start monitoring stack |
| `make docker-down` | Stop monitoring stack |
| `make clean` | Clean build artifacts |

### Using Make

```bash
make help              # Show available commands
make build             # Build TypeScript
make test:smoke        # Run smoke test
make test:load         # Run load test
make docker-up         # Start Victoria Metrics
make docker:logs       # View container logs
```

## Test Scenarios

### 1. Smoke Test (`smoke-test.ts`)
Quick validation with minimal load to verify basic functionality.

**Use case**: Pre-deployment sanity check

```bash
k6 run k6/dist/scenarios/smoke-test.js
```

**Configuration**:
- VUs: 5
- Duration: 30s
- Thresholds: P95 < 300ms, Error rate < 1%

### 2. Load Test (`load-test.ts`)
Sustained moderate load to verify system stability.

**Use case**: Capacity planning, baseline performance

```bash
k6 run k6/dist/scenarios/load-test.js
```

**Configuration**:
- Stages: 2m ramp-up → 5m hold → 2m ramp-up → 5m hold → 2m ramp-down
- Target: 50 → 100 VUs
- Thresholds: P95 < 500ms, P99 < 1000ms

### 3. Stress Test (`stress-test.ts`)
Progressive increase in load to find the system's breaking point.

**Use case**: Finding performance limits

```bash
k6 run k6/dist/scenarios/stress-test.js
```

**Configuration**:
- Stages: 2m → 100 VUs → 5m → 200 VUs → 10m → 300 VUs → 5m → 200 VUs → 2m → 0
- Thresholds: P95 < 800ms

### 4. Spike Test (`spike-test.ts`)
Sudden dramatic increase in traffic.

**Use case**: Testing resilience to traffic bursts

```bash
k6 run k6/dist/scenarios/spike-test.js
```

**Configuration**:
- Stages: 30s baseline (50 VUs) → 1m → 30s spike (500 VUs) → 3m spike hold → 30s recovery
- Thresholds: P95 < 1000ms

### 5. Soak Test (`soak-test.ts`)
Long-duration test to find memory leaks and performance degradation.

**Use case**: Stability testing over extended periods

```bash
k6 run k6/dist/scenarios/soak-test.js
```

**Configuration**:
- Duration: 30+ minutes at 100 VUs
- Tracks: Memory trends, degradation patterns

### 6. Mixed Workload (`mixed-workload.ts`)
Realistic mix of read/write operations.

**Use case**: Real-world traffic simulation

```bash
k6 run k6/dist/scenarios/mixed-workload.js
```

**Configuration**:
- 70% reads, 20% writes, 10% mixed
- Operations: GET posts, POST posts, GET users, batch requests

## Metrics & Monitoring

### Victoria Metrics

Victoria Metrics stores all metrics with:
- 30-day retention
- Support for 10M+ samples per query
- InfluxDB line protocol compatible

**Endpoints**:
- HTTP API: `http://localhost:8428`
- InfluxDB: `http://localhost:8089`
- Graphite: `http://localhost:2003`

### Grafana Dashboards

Pre-configured dashboard includes:

| Panel | Metric | Threshold |
|-------|--------|-----------|
| HTTP Duration | `http_req_duration` | P95 < 500ms |
| Failure Rate | `http_req_failed` | < 1% |
| Request Rate | `http_reqs` | - |
| Response Distribution | Percentiles P50/P90/P95/P99 | - |
| Status Codes | `http_reqs by status` | - |
| Check Pass Rate | `checks` | > 95% |

### Key k6 Metrics

| Metric | Description |
|--------|-------------|
| `http_req_duration` | Request duration (ms) |
| `http_req_failed` | Failed request rate |
| `http_reqs` | Total requests |
| `checks` | Check pass rate |
| `vus` | Virtual users |
| `iteration_duration` | Iteration time |

### Sending Metrics to Victoria Metrics

```bash
# Using InfluxDB line protocol
k6 run load-test.js \
    --out influxdb=http://localhost:8089/k6

# Or push directly to Victoria Metrics
k6 run load-test.js \
    --out experimental-prometheus-rw
```

## Configuration

### Environment Variables

```bash
# .env file
VM_HOST=localhost
VM_PORT=8428
GRAFANA_PORT=3000
ENVIRONMENT=local
```

### Test Configuration

Modify `k6/src/utils/config.ts`:

```typescript
export const config = {
  baseUrl: 'https://your-api.com',
  timeouts: {
    connect: 10 * 1000,
    socket: 30 * 1000,
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};
```

### Custom Thresholds

Edit test file `options`:

```typescript
export const options: Options = {
  stages: [...],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.05'],
    'my-custom-metric': ['avg<100'],
  },
};
```

## API Examples

The test scenarios use JSONPlaceholder API for demonstration. To test your own API:

### 1. Update Configuration

```typescript
// k6/src/utils/config.ts
export const config = {
  baseUrl: 'https://your-api.com/v1',
  // ...
};
```

### 2. Add Custom Checks

```typescript
// k6/src/checks/validators.ts
export function validateYourData(data: unknown): boolean {
  // Your validation logic
}
```

### 3. Create Custom Scenario

```typescript
// k6/src/scenarios/your-test.ts
import { Options } from 'k6/options';
import { get, post } from '../utils/http-client';

export const options: Options = {
  vus: 10,
  duration: '1m',
};

export default function () {
  const res = get('/your-endpoint');
  // Your test logic
}
```

## Troubleshooting

### Common Issues

#### 1. "Cannot find module" errors

```bash
yarn build
```

#### 2. Victoria Metrics not receiving metrics

Check vmagent logs:
```bash
docker-compose logs vmagent
```

Verify connection:
```bash
curl http://localhost:8428/health
```

#### 3. Grafana datasource not found

Check provisioning:
```bash
docker-compose logs grafana | grep datasource
```

Manual datasource setup:
1. Go to http://localhost:3000
2. Settings → Data Sources → Add Prometheus
3. URL: `http://victoria-metrics:8428`

#### 4. Build errors with esbuild

Clear cache and rebuild:
```bash
rm -rf dist
yarn build
```

### Debug Mode

Run tests with verbose output:

```bash
k6 run k6/dist/scenarios/load-test.js \
    --log-format=raw \
    --console-output
```

### Viewing Raw Metrics

Query Victoria Metrics directly:

```bash
# List all metrics
curl 'http://localhost:8428/api/v1/label/__name__/values'

# Query specific metric
curl 'http://localhost:8428/query?query=http_req_duration'
```

## API Reference

### HTTP Client (`k6/src/utils/http-client.ts`)

```typescript
import { get, post, put, patch, del, getById } from './http-client';

// GET request
const res = get<User>('/users/1');

// POST request
const res = post<User, CreatedPost>('/posts', { title: 'New Post', body: 'Content', userId: 1 });

// With custom headers
const res = get('/protected', {
  headers: { 'Authorization': 'Bearer token' },
  tags: { name: 'authenticated-request' }
});
```

### Data Generator (`k6/src/utils/data-generator.ts`)

```typescript
import { generatePost, generateUser, randomInt, randomElement } from './data-generator';

const post = generatePost(userId);
const user = generateUser();
const randomId = randomInt(1, 100);
```

## CI/CD

GitHub Actions workflow automatically:

1. **Lints** code with ESLint on every push/PR
2. **Typechecks** TypeScript on every push/PR
3. **Builds** the project
4. **Builds Docker image** and pushes to GitHub Container Registry
5. **Runs tests** (smoke, load, stress, spike)
6. **Blocks merge** if any job fails
7. **Scheduled tests** (8:00 and 20:00 UTC) - load test + soak test

### Required Secrets

- `K6_CLOUD_TOKEN` - Optional, for k6 cloud results (not required for local execution)

### Workflow Triggers

| Trigger | Jobs |
|---------|------|
| Push to `main/master/develop` | All jobs + Docker build |
| Pull Request to `main/master/develop` | All jobs |
| Schedule (cron) | Scheduled tests with metrics |

### Docker

```bash
# Build image
docker build -t k6-runner .

# Run scheduled test locally
docker run --rm \
  -e TEST_SCENARIO=load-test \
  -e VM_HOST=localhost \
  -e VM_PORT=8428 \
  k6-runner \
  k6 run /app/dist/scenarios/load-test.js \
  --out influxdb="http://localhost:8428/influxdb/k6"
```

### Run with Docker Compose

```bash
# Start all services including k6-runner
TEST_SCENARIO=load-test docker-compose -f docker/victoria-metrics/docker-compose.yml --profile run-once up

# Start only monitoring
docker-compose -f docker/victoria-metrics/docker-compose.yml up -d
```

## Best Practices

1. **Always build before running**: `yarn build`
2. **Use appropriate test type**: Match test to your goal
3. **Monitor metrics in real-time**: Check Grafana during tests
4. **Set realistic thresholds**: Based on SLA requirements
5. **Test in isolation**: Close unnecessary applications
6. **Review summary reports**: Check both console and JSON output

## License

MIT

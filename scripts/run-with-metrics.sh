#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

VM_HOST="${VM_HOST:-localhost}"
VM_PORT="${VM_PORT:-8428}"
TEST_SCENARIO="${TEST_SCENARIO:-load-test}"
TEST_DURATION="${TEST_DURATION:-5m}"

echo "============================================="
echo "k6 Load Test with Victoria Metrics"
echo "============================================="
echo "Scenario: $TEST_SCENARIO"
echo "Duration: $TEST_DURATION"
echo "Victoria Metrics: http://$VM_HOST:$VM_PORT"
echo "============================================="

K6_OUT_INFLUXDB="http://$VM_HOST:8089"

TEST_FILE="$PROJECT_ROOT/k6/dist/scenarios/${TEST_SCENARIO}.js"

if [ ! -f "$TEST_FILE" ]; then
    echo "Error: Test file not found: $TEST_FILE"
    echo "Run 'npm run build' first"
    exit 1
fi

k6 run "$TEST_FILE" \
    --duration "$TEST_DURATION" \
    --out influxdb="$K6_OUT_INFLUXDB/k6" \
    --tag testname="$TEST_SCENARIO" \
    --tag environment="${ENVIRONMENT:-local}"

echo ""
echo "============================================="
echo "Test completed!"
echo "View metrics at: http://$VM_HOST:$VM_PORT"
echo "View dashboards at: http://localhost:3000"
echo "============================================="

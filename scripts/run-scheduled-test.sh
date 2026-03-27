#!/bin/bash

set -e

TEST_SCENARIO="${TEST_SCENARIO:-load-test}"
VM_HOST="${VM_HOST:-localhost}"
VM_PORT="${VM_PORT:-8428}"

echo "============================================="
echo "k6 Scheduled Test Runner"
echo "============================================="
echo "Scenario: $TEST_SCENARIO"
echo "Victoria Metrics: http://$VM_HOST:$VM_PORT"
echo "============================================="

k6 run "dist/scenarios/${TEST_SCENARIO}.js" \
    --out influxdb="http://$VM_HOST:$VM_PORT/influxdb/k6" \
    --summary-export="reports/${TEST_SCENARIO}-$(date +%Y%m%d-%H%M%S).json" \
    --tag testname="$TEST_SCENARIO" \
    --tag scheduled="true"

echo ""
echo "============================================="
echo "Test completed at $(date)"
echo "View metrics at: http://$VM_HOST:$VM_PORT"
echo "============================================="

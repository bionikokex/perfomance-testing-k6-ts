#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
REPORTS_DIR="$PROJECT_ROOT/reports"

mkdir -p "$REPORTS_DIR"

echo "============================================="
echo "Generating k6 HTML Reports"
echo "============================================="

SCENARIOS=(
    "smoke-test"
    "load-test"
    "stress-test"
    "spike-test"
    "soak-test"
    "mixed-workload"
)

for scenario in "${SCENARIOS[@]}"; do
    TEST_FILE="$PROJECT_ROOT/k6/dist/scenarios/${scenario}.js"
    HTML_OUTPUT="$REPORTS_DIR/${scenario}-report.html"
    
    if [ -f "$TEST_FILE" ]; then
        echo "Generating report for: $scenario"
        
        k6 run "$TEST_FILE" \
            --out html="$HTML_OUTPUT" \
            --summary-export="$REPORTS_DIR/${scenario}-summary.json"
        
        echo "  -> $HTML_OUTPUT"
    else
        echo "Skipping $scenario (file not found)"
    fi
done

echo ""
echo "============================================="
echo "All reports generated in: $REPORTS_DIR"
echo "============================================="
ls -la "$REPORTS_DIR"

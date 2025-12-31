#!/bin/bash

# RenBooks Playwright Test Runner
# Runs all the comprehensive Playwright test suites we created

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
REPORT_DIR="${PROJECT_ROOT}/playwright-reports/${TIMESTAMP}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Create report directory
mkdir -p "${REPORT_DIR}"

echo -e "${BLUE}================================================================================${NC}"
echo -e "${BLUE}RenBooks Comprehensive Playwright Test Suite${NC}"
echo -e "${BLUE}================================================================================${NC}"
echo "Report Directory: ${REPORT_DIR}"
echo "Timestamp: ${TIMESTAMP}"
echo ""

# Test suites to run
TEST_SUITES=(
    "QA/playwright/login-comprehensive.spec.ts:Login Form Comprehensive Tests"
    "QA/playwright/register-comprehensive.spec.ts:Registration Form Comprehensive Tests"
    "QA/playwright/dashboard-comprehensive.spec.ts:Dashboard Comprehensive Tests"
    "QA/playwright/expenses-comprehensive.spec.ts:Expenses Management Comprehensive Tests"
)

TOTAL_SUITES=${#TEST_SUITES[@]}
PASSED=0
FAILED=0

echo -e "${BLUE}Running ${TOTAL_SUITES} comprehensive test suites...${NC}"
echo ""

for test_entry in "${TEST_SUITES[@]}"; do
    IFS=':' read -r test_file test_name <<< "$test_entry"

    echo -e "${YELLOW}Running: ${test_name}${NC}"

    if [ -f "$test_file" ]; then
        if npx playwright test "$test_file" --reporter=line,json --output="${REPORT_DIR}/results"; then
            echo -e "${GREEN}✓ ${test_name} - PASSED${NC}"
            ((PASSED++))
        else
            echo -e "${RED}✗ ${test_name} - FAILED${NC}"
            ((FAILED++))
        fi
    else
        echo -e "${YELLOW}⚠ ${test_name} - SKIPPED (file not found: ${test_file})${NC}"
    fi

    echo ""
done

# Generate summary
echo -e "${BLUE}================================================================================${NC}"
echo -e "${BLUE}Test Summary${NC}"
echo -e "${BLUE}================================================================================${NC}"
echo "Total Test Suites: ${TOTAL_SUITES}"
echo -e "Passed: ${GREEN}${PASSED}${NC}"
echo -e "Failed: ${RED}${FAILED}${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All Playwright test suites completed successfully!${NC}"
    echo ""
    echo "Generated Reports:"
    echo "- Test results: ${REPORT_DIR}/results/"
    echo "- JSON reports: Check playwright-report/ directory"
    exit 0
else
    echo -e "${RED}❌ Some test suites failed. Check the output above for details.${NC}"
    echo ""
    echo "Failed test reports are available in: ${REPORT_DIR}/"
    exit 1
fi

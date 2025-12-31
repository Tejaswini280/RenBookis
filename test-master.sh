#!/bin/bash

# RenBooks Comprehensive Test Master Script
# Runs complete test suite with detailed reporting and parallel execution

set -e  # Exit on any error

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
REPORT_DIR="${PROJECT_ROOT}/test-reports/${TIMESTAMP}"
LOG_FILE="${REPORT_DIR}/master_test.log"
SUMMARY_FILE="${REPORT_DIR}/test_summary.json"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Create report directory
mkdir -p "${REPORT_DIR}"

# Test results tracking
TEST_RESULTS_FILE="${REPORT_DIR}/test_results.tmp"
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
SKIPPED_TESTS=0

# Initialize test results file
> "${TEST_RESULTS_FILE}"

# Logging functions
log() {
    echo "$(date +"%Y-%m-%d %H:%M:%S") - $*" | tee -a "${LOG_FILE}"
}

log_section() {
    echo -e "\n${BLUE}================================================================================${NC}" | tee -a "${LOG_FILE}"
    echo -e "${BLUE}$*${NC}" | tee -a "${LOG_FILE}"
    echo -e "${BLUE}================================================================================${NC}\n" | tee -a "${LOG_FILE}"
}

log_success() {
    echo -e "${GREEN}✓ $*${NC}" | tee -a "${LOG_FILE}"
    ((PASSED_TESTS++))
}

log_failure() {
    echo -e "${RED}✗ $*${NC}" | tee -a "${LOG_FILE}"
    ((FAILED_TESTS++))
}

log_warning() {
    echo -e "${YELLOW}⚠ $*${NC}" | tee -a "${LOG_FILE}"
}

# Initialize logging
log "Starting RenBooks Comprehensive Test Suite"
log "Report Directory: ${REPORT_DIR}"
log "Timestamp: ${TIMESTAMP}"

# Function to run a test command and track results
run_test() {
    local test_name="$1"
    local test_command="$2"
    local test_type="$3"

    log "Running ${test_type}: ${test_name}"

    ((TOTAL_TESTS++))

    # Create a temporary log file for this test
    local test_log="${REPORT_DIR}/${test_name// /_}.log"

    if eval "${test_command}" > "${test_log}" 2>&1; then
        echo "${test_name}=PASS" >> "${TEST_RESULTS_FILE}"
        log_success "${test_name} completed successfully"
        ((PASSED_TESTS++))
        return 0
    else
        echo "${test_name}=FAIL" >> "${TEST_RESULTS_FILE}"
        log_failure "${test_name} failed"
        # Show last 20 lines of failure log
        echo "Last 20 lines of ${test_name} failure:" | tee -a "${LOG_FILE}"
        tail -20 "${test_log}" | tee -a "${LOG_FILE}"
        ((FAILED_TESTS++))
        return 1
    fi
}

# Function to run Playwright tests
run_playwright_tests() {
    local test_file="$1"
    local test_name="$2"

    if [ -f "QA/playwright/${test_file}" ]; then
        run_test "${test_name}" "npx playwright test QA/playwright/${test_file} --reporter=json --output=${REPORT_DIR}/playwright-results" "Playwright E2E"
    else
        log_warning "${test_file} not found, skipping ${test_name}"
        echo "${test_name}=SKIP" >> "${TEST_RESULTS_FILE}"
        ((SKIPPED_TESTS++))
        ((TOTAL_TESTS++))
    fi
}

# Function to run unit tests
run_unit_tests() {
    local test_pattern="$1"
    local test_name="$2"

    if [ -f "vitest.config.ts" ] || [ -f "vitest.config.js" ]; then
        run_test "${test_name}" "npm test -- ${test_pattern} --reporter=json --outputFile=${REPORT_DIR}/unit-results.json" "Unit Tests"
    else
        run_test "${test_name}" "npm run test:unit -- --reporter=json --outputFile=${REPORT_DIR}/unit-results.json" "Unit Tests"
    fi
}

# Function to run API tests
run_api_tests() {
    local test_file="$1"
    local test_name="$2"

    if [ -f "tests/api/${test_file}" ]; then
        run_test "${test_name}" "npm run test:api -- tests/api/${test_file}" "API Tests"
    else
        log_warning "${test_file} not found, skipping ${test_name}"
        ((SKIPPED_TESTS++))
    fi
}

# Pre-test setup
setup_test_environment() {
    log_section "Setting up Test Environment"

    # Check if services are running
    if ! curl -s http://localhost:4000/api/health > /dev/null 2>&1; then
        log_warning "Backend service not running on port 4000"
    fi

    if ! curl -s http://localhost:5173 > /dev/null 2>&1; then
        log_warning "Frontend service not running on port 5173"
    fi

    # Install dependencies if needed
    if [ ! -d "node_modules" ]; then
        log "Installing dependencies..."
        npm install
    fi

    # Setup test database
    log "Setting up test database..."
    npm run db:seed:test || log_warning "Test database seeding failed"
}

# Run security tests
run_security_tests() {
    log_section "Running Security Tests"

    run_test "Security Audit" "npm run security:audit" "Security"
    run_test "Vulnerability Scan" "npm audit --audit-level=moderate" "Security"
    run_test "OWASP ZAP Scan" "npm run security:zap" "Security"
}

# Run performance tests
run_performance_tests() {
    log_section "Running Performance Tests"

    run_test "Lighthouse Performance" "npm run lighthouse" "Performance"
    run_test "Load Testing" "npm run load-test" "Performance"
    run_test "Memory Leak Test" "npm run memory-test" "Performance"
}

# Run accessibility tests
run_accessibility_tests() {
    log_section "Running Accessibility Tests"

    run_test "WCAG Compliance" "npm run accessibility:test" "Accessibility"
    run_test "Screen Reader Test" "npm run screen-reader:test" "Accessibility"
}

# Run visual regression tests
run_visual_tests() {
    log_section "Running Visual Regression Tests"

    run_test "Visual Regression" "npm run visual-regression" "Visual"
}

# Main test execution
main() {
    log_section "RenBooks Comprehensive Test Suite"
    log "Test Environment Setup"

    setup_test_environment

    # 1. Unit Tests
    log_section "Phase 1: Unit Tests"
    run_unit_tests "tests/unit/**/*.test.*" "Frontend Unit Tests"
    run_unit_tests "server/tests/**/*.test.*" "Backend Unit Tests"

    # 2. API Tests
    log_section "Phase 2: API Integration Tests"
    run_api_tests "auth-rbac.test.ts" "Authentication & RBAC API"
    run_api_tests "expense-api.test.ts" "Expense Management API"
    run_api_tests "client-crud.test.ts" "Client Management API"
    run_api_tests "employee-crud.test.ts" "Employee Management API"
    run_api_tests "invoice-crud.test.ts" "Invoice Management API"
    run_api_tests "project-crud.test.ts" "Project Management API"
    run_api_tests "vendor-crud.test.ts" "Vendor Management API"

    # 3. E2E Tests
    log_section "Phase 3: End-to-End Tests"

    # Authentication flows
    run_playwright_tests "login-comprehensive.spec.ts" "Login Form Comprehensive"
    run_playwright_tests "register-comprehensive.spec.ts" "Registration Form Comprehensive"
    run_playwright_tests "auth.spec.ts" "Authentication Workflows"

    # Core business flows
    run_playwright_tests "dashboard-comprehensive.spec.ts" "Dashboard Comprehensive"
    run_playwright_tests "expenses-comprehensive.spec.ts" "Expense Management Comprehensive"
    run_playwright_tests "dashboard.spec.ts" "Dashboard Basic"
    run_playwright_tests "expenses.spec.ts" "Expense Workflows"
    run_playwright_tests "people.spec.ts" "Employee Management"
    run_playwright_tests "projects.spec.ts" "Project Management"

    # Advanced features
    run_playwright_tests "finance.spec.ts" "Financial Management"
    run_playwright_tests "billing.spec.ts" "Billing & Invoicing"
    run_playwright_tests "reports.spec.ts" "Reporting System"

    # Administrative functions
    run_playwright_tests "admin.spec.ts" "Admin Panel"
    run_playwright_tests "settings.spec.ts" "Settings Management"

    # Special test suites
    run_playwright_tests "multitenancy-rbac.spec.ts" "Multi-tenancy & RBAC"
    run_playwright_tests "clock-in-out.spec.ts" "Time Tracking"
    run_playwright_tests "theme-button-visual.test.ts" "Theme & Visual Components"

    # 4. Integration Tests
    log_section "Phase 4: Integration Tests"
    run_test "Database Integration" "npm run test:integration:db" "Integration"
    run_test "External API Integration" "npm run test:integration:api" "Integration"
    run_test "File Upload Integration" "npm run test:integration:upload" "Integration"

    # 5. Performance Tests
    log_section "Phase 5: Performance Tests"
    run_performance_tests

    # 6. Security Tests
    log_section "Phase 6: Security Tests"
    run_security_tests

    # 7. Accessibility Tests
    log_section "Phase 7: Accessibility Tests"
    run_accessibility_tests

    # 8. Visual Regression Tests
    log_section "Phase 8: Visual Regression Tests"
    run_visual_tests

    # Generate comprehensive report
    generate_report
}

# Generate comprehensive test report
generate_report() {
    log_section "Generating Test Report"

    # Calculate percentages
    local total_executed=$((TOTAL_TESTS - SKIPPED_TESTS))
    local pass_percentage=0
    local fail_percentage=0

    if [ $total_executed -gt 0 ]; then
        pass_percentage=$((PASSED_TESTS * 100 / total_executed))
        fail_percentage=$((FAILED_TESTS * 100 / total_executed))
    fi

    # Create summary JSON
    cat > "${SUMMARY_FILE}" << EOF
{
  "timestamp": "${TIMESTAMP}",
  "execution_time": "$(date +"%Y-%m-%d %H:%M:%S")",
  "test_summary": {
    "total_tests": ${TOTAL_TESTS},
    "passed_tests": ${PASSED_TESTS},
    "failed_tests": ${FAILED_TESTS},
    "skipped_tests": ${SKIPPED_TESTS},
    "executed_tests": ${total_executed},
    "pass_percentage": ${pass_percentage},
    "fail_percentage": ${fail_percentage}
  },
  "test_results": {
EOF

    # Add individual test results
    local first=true
    while IFS='=' read -r test_name result; do
        if [ "$first" = true ]; then
            first=false
        else
            echo "," >> "${SUMMARY_FILE}"
        fi
        echo "    \"$test_name\": \"$result\"" >> "${SUMMARY_FILE}"
    done < "${TEST_RESULTS_FILE}"

    cat >> "${SUMMARY_FILE}" << EOF
  },
  "environment": {
    "node_version": "$(node --version)",
    "npm_version": "$(npm --version)",
    "os": "$(uname -s)",
    "report_directory": "${REPORT_DIR}"
  }
}
EOF

    # Generate HTML report
    generate_html_report "${pass_percentage}" "${fail_percentage}"

    # Final summary
    log_section "Test Execution Summary"
    echo "Total Tests: ${TOTAL_TESTS}" | tee -a "${LOG_FILE}"
    echo "Passed: ${PASSED_TESTS} (${pass_percentage}%)" | tee -a "${LOG_FILE}"
    echo "Failed: ${FAILED_TESTS} (${fail_percentage}%)" | tee -a "${LOG_FILE}"
    echo "Skipped: ${SKIPPED_TESTS}" | tee -a "${LOG_FILE}"
    echo "" | tee -a "${LOG_FILE}"
    echo "Detailed logs: ${LOG_FILE}" | tee -a "${LOG_FILE}"
    echo "HTML Report: ${REPORT_DIR}/test_report.html" | tee -a "${LOG_FILE}"
    echo "JSON Summary: ${SUMMARY_FILE}" | tee -a "${LOG_FILE}"

    # Exit with appropriate code
    if [ $FAILED_TESTS -eq 0 ] && [ $total_executed -gt 0 ]; then
        log_success "All tests passed! 🎉"
        exit 0
    else
        log_failure "Some tests failed. Check the detailed logs for more information."
        exit 1
    fi
}

# Generate HTML report
generate_html_report() {
    local pass_percent="$1"
    local fail_percent="$2"

    cat > "${REPORT_DIR}/test_report.html" << EOF
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>RenBooks Test Report - ${TIMESTAMP}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background-color: #f5f5f5; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; margin-bottom: 30px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .metric { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; }
        .metric.pass { border-left: 4px solid #28a745; }
        .metric.fail { border-left: 4px solid #dc3545; }
        .metric.skip { border-left: 4px solid #ffc107; }
        .metric.total { border-left: 4px solid #007bff; }
        .metric h3 { margin: 0 0 10px 0; font-size: 2em; }
        .metric p { margin: 0; color: #666; font-size: 0.9em; }
        .results { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .test-result { padding: 10px; margin: 5px 0; border-radius: 4px; }
        .test-result.pass { background-color: #d4edda; border: 1px solid #c3e6cb; }
        .test-result.fail { background-color: #f8d7da; border: 1px solid #f5c6cb; }
        .test-result.skip { background-color: #fff3cd; border: 1px solid #ffeaa7; }
        .progress-bar { width: 100%; height: 20px; background-color: #e9ecef; border-radius: 10px; overflow: hidden; margin: 10px 0; }
        .progress-fill { height: 100%; transition: width 0.3s ease; }
        .pass-fill { background-color: #28a745; }
        .fail-fill { background-color: #dc3545; }
    </style>
</head>
<body>
    <div class="header">
        <h1>RenBooks Comprehensive Test Report</h1>
        <p>Execution Date: ${TIMESTAMP}</p>
        <p>Report Directory: ${REPORT_DIR}</p>
    </div>

    <div class="summary">
        <div class="metric total">
            <h3>${TOTAL_TESTS}</h3>
            <p>Total Tests</p>
        </div>
        <div class="metric pass">
            <h3>${PASSED_TESTS}</h3>
            <p>Passed (${pass_percent}%)</p>
        </div>
        <div class="metric fail">
            <h3>${FAILED_TESTS}</h3>
            <p>Failed (${fail_percent}%)</p>
        </div>
        <div class="metric skip">
            <h3>${SKIPPED_TESTS}</h3>
            <p>Skipped</p>
        </div>
    </div>

    <div class="progress-bar">
        <div class="progress-fill pass-fill" style="width: ${pass_percent}%"></div>
    </div>

    <div class="results">
        <h2>Test Results</h2>
EOF

    # Add individual test results
    while IFS='=' read -r test_name status; do
        local css_class=""

        case $status in
            "PASS") css_class="pass" ;;
            "FAIL") css_class="fail" ;;
            "SKIP") css_class="skip" ;;
        esac

        echo "        <div class=\"test-result ${css_class}\">" >> "${REPORT_DIR}/test_report.html"
        echo "            <strong>${test_name}</strong>: ${status}" >> "${REPORT_DIR}/test_report.html"
        echo "        </div>" >> "${REPORT_DIR}/test_report.html"
    done < "${TEST_RESULTS_FILE}"

    cat >> "${REPORT_DIR}/test_report.html" << EOF
    </div>

    <div class="results">
        <h2>Environment Information</h2>
        <ul>
            <li><strong>Node Version:</strong> $(node --version)</li>
            <li><strong>NPM Version:</strong> $(npm --version)</li>
            <li><strong>Operating System:</strong> $(uname -s)</li>
            <li><strong>Test Execution Time:</strong> $(date)</li>
        </ul>
    </div>
</body>
</html>
EOF
}

# Cleanup function
cleanup() {
    log "Cleaning up test environment..."
    # Add cleanup commands here if needed
}

# Trap cleanup on script exit
trap cleanup EXIT

# Run main function
main "$@"

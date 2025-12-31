#!/usr/bin/env bash
set -euo pipefail

# Deployment validation script
# Usage:
#   scripts/validate-deployment.sh [staging|production]
# Note: Local environment is development, dev branch is staging, main branch is production

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
AWS_REGION="ap-south-1"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    command -v aws >/dev/null 2>&1 || { log_error "aws cli is required but not installed"; exit 1; }
    command -v curl >/dev/null 2>&1 || { log_error "curl is required but not installed"; exit 1; }
    command -v jq >/dev/null 2>&1 || { log_error "jq is required but not installed"; exit 1; }
    
    # Check AWS credentials
    if ! aws sts get-caller-identity >/dev/null 2>&1; then
        log_error "AWS credentials not configured or invalid"
        exit 1
    fi
    
    log_success "Prerequisites check passed"
}

set_environment_vars() {
    local environment=$1
    
    if [[ "$environment" == "production" ]]; then
        export ECS_CLUSTER="$ECS_CLUSTER_PROD"
        export ECS_SERVICE="$ECS_SERVICE_PROD"
        export ALB_NAME="renbooks-prod-api"
        export DB_INSTANCE="renbooks-prod-pg"
        export WEB_URL="https://production.renbooks.com"
        export API_URL="https://api.renbooks.com"
    else
        export ECS_CLUSTER="$ECS_CLUSTER_DEV"
        export ECS_SERVICE="$ECS_SERVICE_DEV"
        export ALB_NAME="renbooks-staging-api"
        export DB_INSTANCE="renbooks-staging-pg"
        export WEB_URL="https://d15mp76iic94uk.cloudfront.net"
        export API_URL="https://staging-api.renbooks.com"
    fi
    
    log_info "Environment set to: $environment"
}

validate_infrastructure() {
    log_info "Validating infrastructure components..."
    
    # Check VPC
    log_info "Checking VPC..."
    VPC_COUNT=$(aws ec2 describe-vpcs --filters "Name=tag:Name,Values=renbooks-*" --query 'length(Vpcs)' --output text)
    if [[ "$VPC_COUNT" -gt 0 ]]; then
        log_success "VPC exists"
    else
        log_error "VPC not found"
        return 1
    fi
    
    # Check RDS instance
    log_info "Checking RDS instance..."
    DB_STATUS=$(aws rds describe-db-instances --db-instance-identifier "$DB_INSTANCE" --query 'DBInstances[0].DBInstanceStatus' --output text 2>/dev/null || echo "not-found")
    if [[ "$DB_STATUS" == "available" ]]; then
        log_success "RDS instance is available"
    else
        log_error "RDS instance status: $DB_STATUS"
        return 1
    fi
    
    # Check ECS cluster
    log_info "Checking ECS cluster..."
    CLUSTER_STATUS=$(aws ecs describe-clusters --clusters "$ECS_CLUSTER" --query 'clusters[0].status' --output text 2>/dev/null || echo "not-found")
    if [[ "$CLUSTER_STATUS" == "ACTIVE" ]]; then
        log_success "ECS cluster is active"
    else
        log_error "ECS cluster status: $CLUSTER_STATUS"
        return 1
    fi
    
    # Check ECS service
    log_info "Checking ECS service..."
    SERVICE_STATUS=$(aws ecs describe-services --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" --query 'services[0].status' --output text 2>/dev/null || echo "not-found")
    if [[ "$SERVICE_STATUS" == "ACTIVE" ]]; then
        log_success "ECS service is active"
    else
        log_error "ECS service status: $SERVICE_STATUS"
        return 1
    fi
    
    # Check ALB
    log_info "Checking Application Load Balancer..."
    ALB_STATUS=$(aws elbv2 describe-load-balancers --names "$ALB_NAME" --query 'LoadBalancers[0].State.Code' --output text 2>/dev/null || echo "not-found")
    if [[ "$ALB_STATUS" == "active" ]]; then
        log_success "ALB is active"
    else
        log_error "ALB status: $ALB_STATUS"
        return 1
    fi
    
    log_success "Infrastructure validation completed"
}

validate_application() {
    log_info "Validating application components..."
    
    # Get ALB DNS name
    ALB_DNS=$(aws elbv2 describe-load-balancers --names "$ALB_NAME" --query 'LoadBalancers[0].DNSName' --output text 2>/dev/null || echo "")
    
    if [[ -z "$ALB_DNS" ]]; then
        log_error "Could not get ALB DNS name"
        return 1
    fi
    
    # Health check
    log_info "Checking application health..."
    for i in {1..30}; do
        if curl -f -s "http://$ALB_DNS/api/health" >/dev/null 2>&1; then
            log_success "Application health check passed"
            break
        fi
        if [[ $i -eq 30 ]]; then
            log_error "Application health check failed after 30 attempts"
            return 1
        fi
        sleep 10
    done
    
    # Performance check
    log_info "Checking application performance..."
    RESPONSE_TIME=$(curl -w "%{time_total}" -o /dev/null -s "http://$ALB_DNS/api/health")
    echo "Response time: ${RESPONSE_TIME}s"
    
    if (( $(echo "$RESPONSE_TIME > 5" | bc -l) )); then
        log_warning "High response time detected: ${RESPONSE_TIME}s"
    else
        log_success "Response time is acceptable: ${RESPONSE_TIME}s"
    fi
    
    # Check ECS tasks
    log_info "Checking ECS tasks..."
    TASK_COUNT=$(aws ecs describe-services --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" --query 'services[0].runningCount' --output text)
    DESIRED_COUNT=$(aws ecs describe-services --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" --query 'services[0].desiredCount' --output text)
    
    if [[ "$TASK_COUNT" -eq "$DESIRED_COUNT" ]]; then
        log_success "ECS tasks running: $TASK_COUNT/$DESIRED_COUNT"
    else
        log_error "ECS tasks mismatch: $TASK_COUNT/$DESIRED_COUNT"
        return 1
    fi
    
    log_success "Application validation completed"
}

validate_database() {
    log_info "Validating database connectivity..."
    
    # Get database endpoint
    DB_ENDPOINT=$(aws rds describe-db-instances --db-instance-identifier "$DB_INSTANCE" --query 'DBInstances[0].Endpoint.Address' --output text 2>/dev/null || echo "")
    
    if [[ -z "$DB_ENDPOINT" ]]; then
        log_error "Could not get database endpoint"
        return 1
    fi
    
    # Check if database is accessible (basic connectivity test)
    log_info "Testing database connectivity..."
    if nc -z "$DB_ENDPOINT" 5432 2>/dev/null; then
        log_success "Database is accessible"
    else
        log_warning "Database connectivity test failed (may be expected due to security groups)"
    fi
    
    # Check database metrics
    log_info "Checking database metrics..."
    DB_CONNECTIONS=$(aws cloudwatch get-metric-statistics \
        --namespace AWS/RDS \
        --metric-name DatabaseConnections \
        --dimensions Name=DBInstanceIdentifier,Value="$DB_INSTANCE" \
        --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
        --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
        --period 300 \
        --statistics Average \
        --query 'Datapoints[0].Average' \
        --output text 2>/dev/null || echo "0")
    
    if [[ "$DB_CONNECTIONS" != "0" && "$DB_CONNECTIONS" != "null" ]]; then
        log_success "Database has active connections: $DB_CONNECTIONS"
    else
        log_warning "No database connections detected"
    fi
    
    log_success "Database validation completed"
}

validate_monitoring() {
    log_info "Validating monitoring and logging..."
    
    # Check CloudWatch logs
    log_info "Checking CloudWatch logs..."
    LOG_GROUPS=$(aws logs describe-log-groups --log-group-name-prefix "/ecs/$ECS_SERVICE" --query 'length(logGroups)' --output text 2>/dev/null || echo "0")
    
    if [[ "$LOG_GROUPS" -gt 0 ]]; then
        log_success "CloudWatch log groups exist"
    else
        log_warning "No CloudWatch log groups found"
    fi
    
    # Check recent log entries
    log_info "Checking recent application logs..."
    RECENT_LOGS=$(aws logs filter-log-events \
        --log-group-name "/ecs/$ECS_SERVICE" \
        --start-time $(date -u -d '1 hour ago' +%s)000 \
        --query 'length(events)' \
        --output text 2>/dev/null || echo "0")
    
    if [[ "$RECENT_LOGS" -gt 0 ]]; then
        log_success "Recent log entries found: $RECENT_LOGS"
    else
        log_warning "No recent log entries found"
    fi
    
    # Check ECS metrics
    log_info "Checking ECS metrics..."
    CPU_UTILIZATION=$(aws cloudwatch get-metric-statistics \
        --namespace AWS/ECS \
        --metric-name CPUUtilization \
        --dimensions Name=ClusterName,Value="$ECS_CLUSTER" Name=ServiceName,Value="$ECS_SERVICE" \
        --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
        --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
        --period 300 \
        --statistics Average \
        --query 'Datapoints[0].Average' \
        --output text 2>/dev/null || echo "0")
    
    if [[ "$CPU_UTILIZATION" != "0" && "$CPU_UTILIZATION" != "null" ]]; then
        log_success "ECS CPU utilization: ${CPU_UTILIZATION}%"
    else
        log_warning "No ECS CPU utilization data"
    fi
    
    log_success "Monitoring validation completed"
}

validate_security() {
    log_info "Validating security configuration..."
    
    # Check security groups
    log_info "Checking security groups..."
    SG_COUNT=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=renbooks-*" --query 'length(SecurityGroups)' --output text)
    
    if [[ "$SG_COUNT" -gt 0 ]]; then
        log_success "Security groups exist: $SG_COUNT"
    else
        log_warning "No security groups found"
    fi
    
    # Check IAM roles
    log_info "Checking IAM roles..."
    ROLE_COUNT=$(aws iam list-roles --query 'length(Roles[?contains(RoleName, `renbooks`)])' --output text)
    
    if [[ "$ROLE_COUNT" -gt 0 ]]; then
        log_success "IAM roles exist: $ROLE_COUNT"
    else
        log_warning "No IAM roles found"
    fi
    
    # Check secrets
    log_info "Checking AWS Secrets Manager..."
    if aws secretsmanager describe-secret --secret-id "renbooks/$ENVIRONMENT/app" >/dev/null 2>&1; then
        log_success "Secrets Manager configuration exists"
    else
        log_warning "Secrets Manager configuration not found"
    fi
    
    log_success "Security validation completed"
}

generate_report() {
    local environment=$1
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    log_info "Generating validation report..."
    
    cat > "validation-report-$environment-$(date +%Y%m%d-%H%M%S).md" << EOF
# Deployment Validation Report

**Environment**: $environment
**Timestamp**: $timestamp
**Generated by**: validate-deployment.sh

## Summary

This report contains the validation results for the $environment environment deployment.

## Infrastructure Components

- [ ] VPC: Active
- [ ] RDS: Available
- [ ] ECS Cluster: Active
- [ ] ECS Service: Active
- [ ] ALB: Active

## Application Components

- [ ] Health Check: Passed
- [ ] Response Time: Acceptable
- [ ] ECS Tasks: Running
- [ ] Database Connectivity: Verified

## Monitoring

- [ ] CloudWatch Logs: Configured
- [ ] ECS Metrics: Available
- [ ] Recent Logs: Found

## Security

- [ ] Security Groups: Configured
- [ ] IAM Roles: Present
- [ ] Secrets Manager: Configured

## Recommendations

1. Monitor application performance regularly
2. Set up alerting for critical metrics
3. Review security group rules periodically
4. Backup database regularly

## Next Steps

1. Run load tests to validate performance
2. Test rollback procedures
3. Verify monitoring alerts
4. Document any issues found

EOF
    
    log_success "Validation report generated"
}

main() {
    cd "$ROOT_DIR"
    
    # Parse arguments
    ENVIRONMENT=${1:-staging}
    
    # Validate environment
    if [[ "$ENVIRONMENT" != "staging" && "$ENVIRONMENT" != "production" ]]; then
        log_error "Invalid environment. Use 'staging' or 'production' for remote validation"
        log_info "For local development, use: docker-compose up -d"
        exit 1
    fi
    
    log_info "Starting deployment validation for $ENVIRONMENT environment..."
    
    check_prerequisites
    set_environment_vars "$ENVIRONMENT"
    
    # Run validations
    local failed=0
    
    validate_infrastructure || failed=1
    validate_application || failed=1
    validate_database || failed=1
    validate_monitoring || failed=1
    validate_security || failed=1
    
    generate_report "$ENVIRONMENT"
    
    if [[ $failed -eq 0 ]]; then
        log_success "Deployment validation completed successfully!"
        echo ""
        log_info "Access URLs:"
        echo "  Web Application: $WEB_URL"
        echo "  API Health: $API_URL/api/health"
        echo ""
        log_info "Validation report generated: validation-report-$ENVIRONMENT-$(date +%Y%m%d-%H%M%S).md"
    else
        log_error "Deployment validation failed. Please check the errors above."
        exit 1
    fi
}

main "$@"

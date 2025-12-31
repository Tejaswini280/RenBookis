# RenBooks Production Deployment & Maintenance Runbook

## Overview

This runbook provides comprehensive instructions for deploying, maintaining, and troubleshooting RenBooks in production environments using AWS services. It covers all phases from initial setup to ongoing operations.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [CI/CD Pipeline](#cicd-pipeline)
5. [Application Deployment](#application-deployment)
6. [Monitoring & Observability](#monitoring--observability)
7. [Backup & Recovery](#backup--recovery)
8. [Security Hardening](#security-hardening)
9. [Performance Optimization](#performance-optimization)
10. [Troubleshooting](#troubleshooting)
11. [Maintenance Procedures](#maintenance-procedures)

## Prerequisites

### System Requirements

#### Production Server
- **OS**: Ubuntu 22.04 LTS or RHEL 8+
- **CPU**: 4+ cores (8+ recommended)
- **RAM**: 8GB minimum (16GB+ recommended)
- **Storage**: 100GB SSD minimum (500GB+ recommended)
- **Network**: 1Gbps connection minimum

#### Database Server
- **PostgreSQL**: 15+ with pgvector extension
- **Redis**: 7+ with persistence enabled
- **Storage**: 200GB+ for database files

### Required Software
```bash
# System packages
sudo apt update
sudo apt install -y \
  curl \
  wget \
  git \
  htop \
  iotop \
  sysstat \
  nginx \
  certbot \
  postgresql-client \
  redis-tools \
  docker.io \
  docker-compose \
  fail2ban \
  ufw \
  unattended-upgrades

# Node.js 18+ (using NodeSource repository)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# PM2 process manager
sudo npm install -g pm2@latest
```

### Network Configuration
```bash
# Firewall setup
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 4000  # Application port
sudo ufw --force enable

# Fail2Ban configuration
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

## Environment Setup

### 1. Create Application User
```bash
# Create dedicated user for the application
sudo useradd -r -s /bin/false renbooks
sudo mkdir -p /opt/renbooks
sudo chown renbooks:renbooks /opt/renbooks
```

### 2. SSL Certificate Setup
```bash
# Using Let's Encrypt
sudo certbot certonly --standalone -d yourdomain.com -d api.yourdomain.com

# Certificate auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 3. Environment Variables
Create production environment file:

```bash
# /opt/renbooks/.env.production
NODE_ENV=production
PORT=4000
API_BASE_URL=https://api.yourdomain.com

# Database
DATABASE_URL=postgresql://renbooks_prod:SECURE_PASSWORD@db.yourdomain.com:5432/renbooks_prod?sslmode=require&connection_limit=20&pool_timeout=20
DB_SSL=true
DB_CONNECTION_LIMIT=20
DB_POOL_TIMEOUT=20

# Redis
REDIS_URL=redis://:SECURE_REDIS_PASSWORD@redis.yourdomain.com:6381/0
REDIS_PASSWORD=SECURE_REDIS_PASSWORD
REDIS_DB=0

# Security
JWT_SECRET=YOUR_JWT_SECRET_64_CHARS_MINIMUM
JWT_EXPIRES_IN=1h
SESSION_SECRET=YOUR_SESSION_SECRET_64_CHARS_MINIMUM
CSRF_SECRET=YOUR_CSRF_SECRET_64_CHARS_MINIMUM

# AWS Configuration
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_ACCESS_KEY
S3_BUCKET=renbooks-prod-files
S3_REGION=ap-south-1

# Email Configuration
SMTP_HOST=email-smtp.ap-south-1.amazonaws.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=YOUR_SMTP_USERNAME
SMTP_PASS=YOUR_SMTP_PASSWORD
EMAIL_FROM=noreply@yourdomain.com

# Monitoring
LOG_LEVEL=info
ENABLE_AUDIT_LOG=true
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
RATE_LIMIT_AUTH_MAX=5
ENABLE_RATE_LIMIT=true

# Performance
ENABLE_CACHE=true
CACHE_TTL_SHORT=300
CACHE_TTL_MEDIUM=1800
CACHE_TTL_LONG=3600

# Feature Flags
ENABLE_MULTI_COMPANY=true
ENABLE_ADVANCED_ANALYTICS=true
ENABLE_NOTIFICATIONS=true
ENABLE_REAL_TIME_UPDATES=true
```

## Database Setup

### 1. PostgreSQL Production Configuration
```bash
# /etc/postgresql/15/main/postgresql.conf
# Memory Configuration
shared_buffers = 512MB
effective_cache_size = 2GB
maintenance_work_mem = 128MB
work_mem = 8MB

# Checkpoint Configuration
checkpoint_completion_target = 0.9
wal_buffers = 16MB
min_wal_size = 2GB
max_wal_size = 8GB

# Connection Configuration
max_connections = 200
superuser_reserved_connections = 3

# Performance Configuration
random_page_cost = 1.1
effective_io_concurrency = 200
max_worker_processes = 8
max_parallel_workers_per_gather = 4
max_parallel_workers = 8
max_parallel_maintenance_workers = 4

# Logging Configuration
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '
log_statement = 'ddl'
log_duration = on
log_min_duration_statement = 1000
```

### 2. Database User and Permissions
```sql
-- Create production database and user
CREATE DATABASE renbooks_prod;
CREATE USER renbooks_prod WITH ENCRYPTED PASSWORD 'SECURE_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE renbooks_prod TO renbooks_prod;

-- Grant necessary permissions
\c renbooks_prod;
GRANT ALL ON SCHEMA public TO renbooks_prod;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO renbooks_prod;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO renbooks_prod;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
CREATE EXTENSION IF NOT EXISTS "pg_buffercache";
```

## CI/CD Pipeline

### AWS CodePipeline Setup

RenBooks uses AWS CodePipeline for automated CI/CD with the following components:

#### Pipeline Stages
1. **Source**: AWS CodeCommit repository monitoring
2. **Build**: AWS CodeBuild with quality gates
3. **Deploy**: AWS ECS blue/green deployment

#### Quality Gates (Staging Pipeline)
- **Linting**: ESLint for code quality
- **Testing**: Jest/Vitest with coverage requirements (80% minimum)
- **Security**: NPM audit for dependency vulnerabilities
- **Build**: TypeScript compilation and Docker image creation

#### Deployment Scripts
```bash
# Staging deployment
./scripts/deploy-staging.sh

# Production deployment (with safety checks)
./scripts/deploy-prod.sh
```

#### Pipeline Configuration Files
- `buildspec.yml`: Production build specification
- `buildspec.staging.yml`: Staging build with quality gates
- `infra/pipeline.yml`: CloudFormation template for pipeline creation

#### Branch Strategy
- `dev` → Staging environment
- `main` → Production environment
- Feature branches → Individual testing

#### Monitoring Pipeline Health
```bash
# Check pipeline status
aws codepipeline get-pipeline-state --name renbooks-staging-pipeline

# View build logs
aws codebuild batch-get-builds --ids <build-id>

# Manual pipeline trigger
aws codepipeline start-pipeline-execution --name renbooks-staging-pipeline
```

## Application Deployment
```bash
# Run migrations
cd /opt/renbooks
npm run db:migrate

# Seed initial data
npm run db:seed

# Verify migration
npm run db:verify
```

## Application Deployment

### 1. Application Build
```bash
# Clone repository
cd /opt/renbooks
git clone https://github.com/yourorg/renbooks.git .
git checkout production

# Install dependencies
npm ci --production=false

# Build application
npm run build

# Build frontend
cd marketing
npm ci
npm run build
cd ..
```

### 2. PM2 Configuration
```json
// /opt/renbooks/ecosystem.config.js
module.exports = {
  apps: [{
    name: 'renbooks-api',
    script: 'dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 4000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 4000
    },
    error_file: '/opt/renbooks/logs/err.log',
    out_file: '/opt/renbooks/logs/out.log',
    log_file: '/opt/renbooks/logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
```

### 3. PM2 Deployment
```bash
# Start application
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u renbooks --hp /opt/renbooks
```

### 4. Nginx Configuration
```nginx
# /etc/nginx/sites-available/renbooks
upstream renbooks_backend {
    server localhost:4000;
    keepalive 32;
}

server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Referrer-Policy "strict-origin-when-cross-origin";
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://api.yourdomain.com";

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Static files
    location /_next/static/ {
        proxy_pass http://renbooks_backend;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /static/ {
        proxy_pass http://renbooks_backend;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy
    location /api/ {
        proxy_pass http://renbooks_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # API specific headers
        add_header X-API-Version "v1";
        add_header Access-Control-Allow-Origin "https://yourdomain.com";
        add_header Access-Control-Allow-Credentials "true";
    }

    # Main application
    location / {
        proxy_pass http://renbooks_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# API subdomain
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    # SSL Configuration (same as above)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # API-specific configuration
    location / {
        proxy_pass http://renbooks_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # API rate limiting
        limit_req zone=api burst=100 nodelay;

        # CORS for API
        add_header Access-Control-Allow-Origin "https://yourdomain.com";
        add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS";
        add_header Access-Control-Allow-Headers "Content-Type, Authorization, X-CSRF-Token";
        add_header Access-Control-Allow-Credentials "true";
    }
}
```

## Monitoring & Observability

### 1. Prometheus Configuration
```yaml
# /etc/prometheus/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "alert_rules.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - localhost:9093

scrape_configs:
  - job_name: 'renbooks-api'
    static_configs:
      - targets: ['localhost:4000']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'postgres'
    static_configs:
      - targets: ['localhost:5432']
    scrape_interval: 30s

  - job_name: 'redis'
    static_configs:
      - targets: ['localhost:6379']
    scrape_interval: 30s

  - job_name: 'nginx'
    static_configs:
      - targets: ['localhost:80']
    scrape_interval: 30s
```

### 2. Grafana Dashboards
Key metrics to monitor:

#### Application Metrics
- Response time percentiles (p50, p95, p99)
- Error rates by endpoint
- Active users and sessions
- Database connection pool usage
- Cache hit/miss ratios

#### System Metrics
- CPU usage and load average
- Memory usage and swap
- Disk I/O and space
- Network traffic
- Database query performance

#### Business Metrics
- Daily active users
- Transaction volumes
- Error rates by feature
- Performance by user role

### 3. Alert Configuration
```yaml
# /etc/prometheus/alert_rules.yml
groups:
  - name: renbooks_alerts
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }}%"

      - alert: HighResponseTime
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High response time detected"
          description: "95th percentile response time is {{ $value }}s"

      - alert: DatabaseConnectionPoolExhausted
        expr: pg_stat_activity_count{state="active"} / pg_settings_max_connections > 0.8
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Database connection pool nearly exhausted"
          description: "Connection pool usage is {{ $value }}%"
```

## Backup & Recovery

### 1. Database Backup Strategy
```bash
# Daily full backup
0 2 * * * pg_dump -U renbooks_prod -h localhost -d renbooks_prod -F c -b -v -f /opt/backups/daily/renbooks_prod_$(date +\%Y\%m\%d).dump

# Hourly WAL archiving (if using PITR)
0 * * * * pg_dump -U renbooks_prod -h localhost -d renbooks_prod -F c -b -v -f /opt/backups/hourly/renbooks_prod_$(date +\%Y\%m\%d_\%H).dump

# Weekly full backup with verification
0 3 * * 0 pg_dump -U renbooks_prod -h localhost -d renbooks_prod -F c -b -v -f /opt/backups/weekly/renbooks_prod_$(date +\%Y\%m\%d).dump && pg_restore --list /opt/backups/weekly/renbooks_prod_$(date +\%Y\%m\%d).dump > /dev/null
```

### 2. File Backup Strategy
```bash
# Daily file backup
0 4 * * * tar -czf /opt/backups/files/renbooks_files_$(date +\%Y\%m\%d).tar.gz -C /opt/renbooks/uploads .

# Redis backup
0 5 * * * redis-cli -a $REDIS_PASSWORD --rdb /opt/backups/redis/redis_backup_$(date +\%Y\%m\%d).rdb
```

### 3. Backup Verification
```bash
# Verify database backup
pg_restore --list /opt/backups/daily/renbooks_prod_$(date +\%Y\%m\%d).dump

# Verify file backup
tar -tzf /opt/backups/files/renbooks_files_$(date +\%Y\%m\%d).tar.gz | head -10

# Test restore procedure (monthly)
# 1. Create test database
# 2. Restore from backup
# 3. Run integration tests
# 4. Verify data integrity
```

### 4. Disaster Recovery
```bash
# Complete system recovery procedure

# 1. Provision new server with same specifications
# 2. Install all prerequisites
# 3. Restore SSL certificates
# 4. Restore database from latest backup
createdb -U renbooks_prod renbooks_prod_recovery
pg_restore -U renbooks_prod -d renbooks_prod_recovery /opt/backups/daily/latest.dump

# 5. Restore Redis data
redis-cli -a $REDIS_PASSWORD --rdb /opt/backups/redis/latest.rdb

# 6. Restore uploaded files
tar -xzf /opt/backups/files/latest.tar.gz -C /opt/renbooks/uploads

# 7. Deploy application code
cd /opt/renbooks
git checkout production
npm ci
npm run build

# 8. Start services
pm2 start ecosystem.config.js --env production

# 9. Update DNS records
# 10. Verify system functionality
```

## Security Hardening

### 1. System Security
```bash
# Disable root login
sudo sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl restart sshd

# Configure automatic security updates
sudo dpkg-reconfigure --priority=low unattended-upgrades

# Install and configure auditd
sudo apt install auditd
sudo systemctl enable auditd
sudo systemctl start auditd

# Configure log rotation
sudo cat > /etc/logrotate.d/renbooks << EOF
/opt/renbooks/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 renbooks renbooks
    postrotate
        pm2 reloadLogs
    endscript
}
EOF
```

### 2. Application Security
```bash
# Configure fail2ban for application logs
sudo cat > /etc/fail2ban/jail.d/renbooks.conf << EOF
[renbooks]
enabled = true
port = http,https
filter = renbooks
logpath = /opt/renbooks/logs/err.log
maxretry = 3
bantime = 3600
EOF

# Create fail2ban filter
sudo cat > /etc/fail2ban/filter.d/renbooks.conf << EOF
[Definition]
failregex = ^.*Authentication failed for user.*$
ignoreregex =
EOF
```

### 3. Network Security
```bash
# Configure nginx rate limiting
sudo cat > /etc/nginx/conf.d/rate-limiting.conf << EOF
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=auth:10m rate=3r/m;
limit_req_zone $binary_remote_addr zone=uploads:10m rate=5r/m;

limit_req zone=api burst=20 nodelay;
limit_req zone=auth burst=5 nodelay;
limit_req zone=uploads burst=10 nodelay;
EOF
```

## Performance Optimization

### 1. Database Optimization
```sql
-- Create performance indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS "expense_company_date_idx" ON "Expense"("companyId", "date");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "expense_employee_status_idx" ON "Expense"("employeeId", "status");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "audit_log_timestamp_idx" ON "AuditLog"("timestamp");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "notification_user_status_idx" ON "Notification"("userId", "status");

-- Analyze table statistics
ANALYZE VERBOSE "Expense";
ANALYZE VERBOSE "User";
ANALYZE VERBOSE "Company";

-- Vacuum and reindex (monthly maintenance)
VACUUM ANALYZE;
REINDEX DATABASE renbooks_prod;
```

### 2. Application Optimization
```javascript
// PM2 clustering for multi-core utilization
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'renbooks-api',
    script: 'dist/index.js',
    instances: 'max', // Use all available CPU cores
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s',
    env: {
      NODE_ENV: 'production',
      UV_THREADPOOL_SIZE: 64 // Optimize for I/O operations
    }
  }]
};
```

### 3. Cache Optimization
```javascript
// Redis configuration for production
const redisConfig = {
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  // Connection pooling
  max: 20,
  min: 5,
  acquireTimeoutMillis: 60000,
  createTimeoutMillis: 30000,
  destroyTimeoutMillis: 30000,
  reapIntervalMillis: 1000,
  createRetryIntervalMillis: 200
};
```

## Troubleshooting

### 1. Application Issues

#### High Memory Usage
```bash
# Check PM2 process memory
pm2 monit

# Restart application
pm2 restart renbooks-api

# Check for memory leaks
pm2 logs renbooks-api --lines 100
```

#### Database Connection Issues
```bash
# Check database connections
psql -U renbooks_prod -d renbooks_prod -c "SELECT count(*) FROM pg_stat_activity;"

# Check connection pool status
pm2 logs | grep "connection pool"

# Restart database if needed
sudo systemctl restart postgresql
```

#### Slow Response Times
```bash
# Check system resources
htop
iotop -o

# Check database slow queries
psql -U renbooks_prod -d renbooks_prod -c "SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;"

# Check Redis performance
redis-cli -a $REDIS_PASSWORD info stats
```

### 2. Network Issues

#### SSL Certificate Problems
```bash
# Check certificate validity
openssl x509 -in /etc/letsencrypt/live/yourdomain.com/cert.pem -text -noout

# Renew certificate
sudo certbot renew

# Check nginx configuration
sudo nginx -t
sudo systemctl reload nginx
```

#### CORS Issues
```bash
# Check CORS headers
curl -I -H "Origin: https://yourdomain.com" https://api.yourdomain.com/api/health

# Verify nginx CORS configuration
sudo nginx -t
sudo systemctl reload nginx
```

### 3. Monitoring Issues

#### Prometheus Not Collecting Metrics
```bash
# Check Prometheus status
sudo systemctl status prometheus

# Check configuration syntax
promtool check config /etc/prometheus/prometheus.yml

# Restart Prometheus
sudo systemctl restart prometheus
```

#### Grafana Dashboard Issues
```bash
# Check Grafana logs
sudo journalctl -u grafana-server -f

# Verify data source configuration
curl -u admin:$GRAFANA_PASSWORD http://localhost:3001/api/datasources
```

## Maintenance Procedures

### 1. Weekly Maintenance
```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Update application dependencies
cd /opt/renbooks
npm audit
npm update --production

# Database maintenance
psql -U renbooks_prod -d renbooks_prod -c "VACUUM ANALYZE;"

# Log rotation
sudo logrotate /etc/logrotate.d/renbooks

# Backup verification
ls -la /opt/backups/daily/
```

### 2. Monthly Maintenance
```bash
# Full system backup
# Database optimization
psql -U renbooks_prod -d renbooks_prod -c "REINDEX DATABASE renbooks_prod;"

# Security audit
sudo lynis audit system

# Certificate renewal check
sudo certbot certificates

# Performance review
# - Analyze application metrics
# - Review error logs
# - Optimize slow queries
```

### 3. Quarterly Maintenance
```bash
# Major version updates
# Security patches
# Infrastructure scaling review
# Disaster recovery testing
```

### 4. Emergency Procedures

#### Application Down
```bash
# Check application status
pm2 status

# Check logs for errors
pm2 logs renbooks-api --lines 50

# Restart application
pm2 restart renbooks-api

# If restart fails, check system resources
free -h
df -h

# Last resort: server reboot
sudo reboot
```

#### Database Down
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check logs
sudo tail -f /var/log/postgresql/postgresql-15-main.log

# Try restart
sudo systemctl restart postgresql

# If restart fails, check disk space
df -h

# Emergency: Restore from backup
# (Follow disaster recovery procedure)
```

#### Complete System Failure
1. **Assess the situation**
   - Check monitoring alerts
   - Verify backup integrity
   - Contact stakeholders

2. **Execute recovery plan**
   - Provision replacement infrastructure
   - Restore from latest backups
   - Update DNS records
   - Verify system functionality

3. **Post-mortem analysis**
   - Identify root cause
   - Update incident response procedures
   - Implement preventive measures

## Support and Escalation

### Support Levels
- **Level 1**: Application monitoring and basic troubleshooting
- **Level 2**: Database and infrastructure issues
- **Level 3**: Critical system failures requiring immediate attention

### Escalation Matrix
- **Development Team**: Application code issues
- **DevOps Team**: Infrastructure and deployment issues
- **Security Team**: Security incidents and breaches
- **Database Team**: Database performance and corruption issues

### Contact Information
- **Primary On-Call**: oncall@yourcompany.com
- **Development Team**: dev@yourcompany.com
- **Infrastructure Team**: infra@yourcompany.com
- **Security Team**: security@yourcompany.com

### Incident Response
1. **Detection**: Monitoring alerts and user reports
2. **Assessment**: Severity and impact evaluation
3. **Communication**: Stakeholder notification
4. **Resolution**: Problem isolation and fix
5. **Recovery**: System restoration and verification
6. **Analysis**: Root cause analysis and documentation
7. **Prevention**: Implementation of preventive measures

This runbook should be reviewed and updated quarterly to reflect changes in the system architecture, new features, and lessons learned from incidents.

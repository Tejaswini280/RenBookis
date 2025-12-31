# System Architecture & Workflows Documentation

## Overview

This document provides a comprehensive view of RenBooks' system architecture, data flows, and business workflows. The architecture follows a modern, scalable design with clear separation of concerns and robust security measures.

---

## 1. SYSTEM ARCHITECTURE OVERVIEW

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │   Web Browser   │  │   Mobile App    │  │   Desktop App    │  │
│  │   (React SPA)   │  │   (React Native)│  │   (Electron)     │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                       EDGE LAYER                                │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │   CloudFront    │  │   API Gateway   │  │   Load Balancer │  │
│  │   (CDN)         │  │   (AWS)         │  │   (ALB)         │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                     APPLICATION LAYER                           │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │   Web Server    │  │   API Server    │  │   Background     │  │
│  │   (Next.js)     │  │   (Express)     │  │   Workers        │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                       DATA LAYER                                │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │   PostgreSQL    │  │   Redis Cache   │  │   S3 Storage    │  │
│  │   (Primary DB)  │  │   (Sessions)    │  │   (Files)       │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                     INFRASTRUCTURE LAYER                        │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │   ECS/EC2       │  │   RDS Aurora    │  │   ElastiCache    │  │
│  │   (Compute)     │  │   (Database)    │  │   (Cache)        │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack Details

#### Frontend Architecture
```typescript
// Client-Side Architecture
interface ClientArchitecture {
  framework: 'React 18 + TypeScript';
  routing: 'React Router v7';
  state: 'TanStack Query + Context API';
  styling: 'Tailwind CSS + Custom Components';
  realTime: 'Socket.IO Client';
  forms: 'React Hook Form + Zod';
  charts: 'Chart.js + react-chartjs-2';
  build: 'Vite';
  testing: 'Vitest + Testing Library';
}
```

#### Backend Architecture
```typescript
// Server-Side Architecture
interface ServerArchitecture {
  runtime: 'Node.js + TypeScript';
  framework: 'Express.js';
  database: 'PostgreSQL + Prisma ORM';
  cache: 'Redis + ioredis';
  auth: 'JWT + bcryptjs';
  realTime: 'Socket.IO';
  fileStorage: 'AWS S3 + multer';
  email: 'Nodemailer';
  pdf: 'PDFKit';
  ocr: 'Google Cloud Vision API';
  security: 'Helmet + CORS + Rate Limiting';
}
```

---

## 2. APPLICATION WORKFLOW PATTERNS

### 2.1 Expense Submission Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API Server
    participant V as Validation
    participant DB as Database
    participant Q as Queue
    participant W as Worker

    U->>F: Fill Expense Form
    F->>F: Client-side Validation
    F->>A: POST /api/expenses
    A->>V: Validate Request
    V->>A: Validation Result
    
    alt Validation Failed
        A->>F: 400 Bad Request
        F->>U: Display Errors
    else Validation Passed
        A->>DB: Insert Expense
        DB->>A: Expense ID
        
        A->>Q: Queue OCR Processing
        A->>F: 201 Created
        
        W->>Q: Process OCR Job
        W->>DB: Update Expense with OCR Data
        W->>A: Emit Real-time Update
        
        A->>U: Real-time Notification
    end
```

#### Workflow Steps:
1. **Form Submission**: User fills expense form with validation
2. **Client Validation**: Zod schema validation on frontend
3. **API Processing**: Server-side validation and business logic
4. **Database Storage**: Expense record creation
5. **Async Processing**: OCR processing in background
6. **Real-time Updates**: WebSocket notifications to user

### 2.2 Approval Workflow

```mermaid
stateDiagram-v2
    [*] --> Draft: Create Expense
    Draft --> Pending: Submit for Approval
    Pending --> Approved: Manager Approves
    Pending --> Rejected: Manager Rejects
    Approved --> [*]: Payment Processed
    Rejected --> Draft: User Revises
    Draft --> [*]: User Cancels
```

#### Business Rules:
- **Auto-approval**: Expenses under $100 auto-approve
- **Manager Assignment**: Based on employee hierarchy
- **Escalation**: Unreviewed expenses after 7 days escalate
- **Audit Trail**: All approval actions logged

### 2.3 Invoice Generation Workflow

```mermaid
graph TD
    A[Create Invoice] --> B{Client Selected}
    B -->|Yes| C[Select Projects/Time]
    B -->|No| D[Manual Line Items]
    C --> E[Calculate Totals]
    D --> E
    E --> F[Apply Tax Rules]
    F --> G[Generate PDF]
    G --> H[Send to Client]
    H --> I{Client Pays}
    I -->|Yes| J[Mark as Paid]
    I -->|No| K[Send Reminder]
    K --> L{Overdue}
    L -->|Yes| M[Send Final Notice]
    L -->|No| K
```

---

## 3. DATA FLOW PATTERNS

### 3.1 Request-Response Flow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Client    │    │   Express   │    │   Prisma    │    │ PostgreSQL  │
│             │    │   Server    │    │     ORM     │    │             │
└──────┬──────┘    └──────┬──────┘    └──────┬──────┘    └──────┬──────┘
       │                  │                  │                  │
       │  HTTP Request    │                  │                  │
       │─────────────────▶│                  │                  │
       │                  │                  │                  │
       │  Auth Middleware │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Route Handler   │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Business Logic  │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Prisma Query    │                  │                  │
       │─────────────────▶│                  │                  │
       │                  │                  │                  │
       │  SQL Execution   │                  │                  │
       │─────────────────▶│                  │                  │
       │                  │                  │                  │
       │     Result       │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  JSON Response   │                  │                  │
       │◀─────────────────│                  │                  │
```

### 3.2 Real-time Data Flow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Browser   │    │   Socket.IO │    │   Redis     │
│             │    │   Server    │    │   Pub/Sub   │
└──────┬──────┘    └──────┬──────┘    └──────┬──────┘
       │                  │                  │
       │  WebSocket       │                  │
       │  Connection      │                  │
       │─────────────────▶│                  │
       │                  │                  │
       │  Authentication  │                  │
       │◀─────────────────│                  │
       │                  │                  │
       │  Join Company    │                  │
       │  Room            │                  │
       │─────────────────▶│                  │
       │                  │                  │
       │  Listen for      │                  │
       │  Updates         │                  │
       │◀─────────────────│                  │
       │                  │                  │
       │  Background Job  │                  │
       │  Completion      │                  │
       │                  │                  │
       │  Publish Event   │                  │
       │─────────────────▶│                  │
       │                  │                  │
       │  Broadcast to    │                  │
       │  Company Room    │                  │
       │─────────────────▶│                  │
       │                  │                  │
       │  Real-time       │                  │
       │  Update          │                  │
       │◀─────────────────│                  │
```

### 3.3 File Upload Flow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Browser   │    │   Multer    │    │   AWS S3    │    │   Database  │
│             │    │   Parser    │    │   Storage   │    │             │
└──────┬──────┘    └──────┬──────┘    └──────┬──────┘    └──────┬──────┘
       │                  │                  │                  │
       │  Multipart       │                  │                  │
       │  Form Data       │                  │                  │
       │─────────────────▶│                  │                  │
       │                  │                  │                  │
       │  File Validation │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Generate        │                  │                  │
       │  Unique Key      │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Upload to S3    │                  │                  │
       │─────────────────▶│                  │                  │
       │                  │                  │                  │
       │  S3 Response     │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Save Metadata   │                  │                  │
       │  to Database     │                  │                  │
       │─────────────────▶│                  │                  │
       │                  │                  │                  │
       │  File Record     │                  │                  │
       │◀─────────────────│                  │                  │
       │                  │                  │                  │
       │  Success         │                  │                  │
       │  Response        │                  │                  │
       │◀─────────────────│                  │                  │
```

---

## 4. SECURITY ARCHITECTURE

### 4.1 Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant DB as Database
    participant J as JWT

    U->>F: Enter Credentials
    F->>A: POST /auth/login
    A->>DB: Validate Credentials
    DB->>A: User Data
    
    alt Valid Credentials
        A->>J: Generate JWT
        J->>A: Signed Token
        A->>F: Token + User Data
        F->>F: Store Token
        F->>U: Redirect to Dashboard
    else Invalid Credentials
        A->>F: 401 Unauthorized
        F->>U: Show Error
    end
```

### 4.2 Authorization Matrix

```typescript
// RBAC Permission Matrix
interface PermissionMatrix {
  // Expense Permissions
  'expense:create': { resources: ['company'], conditions: [] };
  'expense:read': { resources: ['company', 'own'], conditions: ['active_employee'] };
  'expense:update': { resources: ['own'], conditions: ['draft_status'] };
  'expense:approve': { resources: ['team'], conditions: ['manager_role'] };
  
  // Project Permissions
  'project:create': { resources: ['company'], conditions: ['project_manager'] };
  'project:read': { resources: ['company', 'assigned'], conditions: [] };
  'project:update': { resources: ['owned', 'assigned'], conditions: [] };
  
  // Administrative Permissions
  'company:manage': { resources: ['company'], conditions: ['admin_role'] };
  'users:manage': { resources: ['company'], conditions: ['admin_role'] };
  'reports:view': { resources: ['company'], conditions: ['manager_role'] };
}
```

### 4.3 Security Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT SECURITY                          │
├─────────────────────────────────────────────────────────────┤
│  • Input Validation (Zod)                                  │
│  • CSRF Token Validation                                   │
│  • XSS Prevention (DOMPurify)                              │
│  • Content Security Policy                                 │
└─────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────┐
│                   NETWORK SECURITY                          │
├─────────────────────────────────────────────────────────────┤
│  • TLS 1.3 Encryption                                      │
│  • Rate Limiting (Redis)                                   │
│  • CORS Policy Enforcement                                 │
│  • Helmet Security Headers                                 │
└─────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────┐
│                 APPLICATION SECURITY                        │
├─────────────────────────────────────────────────────────────┤
│  • JWT Authentication                                      │
│  • Role-Based Access Control                               │
│  • Input Sanitization                                      │
│  • SQL Injection Prevention (Prisma)                       │
└─────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────┐
│                   DATABASE SECURITY                         │
├─────────────────────────────────────────────────────────────┤
│  • Row Level Security (PostgreSQL)                         │
│  • Parameterized Queries                                   │
│  • Connection Pooling                                      │
│  • Audit Logging                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. SCALING ARCHITECTURE

### 5.1 Horizontal Scaling Strategy

```mermaid
graph TD
    A[Load Balancer] --> B[App Server 1]
    A --> C[App Server 2]
    A --> D[App Server N]
    
    B --> E[(Database Primary)]
    C --> E
    D --> E
    
    B --> F[(Redis Cache)]
    C --> F
    D --> F
    
    E --> G[(Read Replica 1)]
    E --> H[(Read Replica 2)]
    
    subgraph "Application Tier"
        B
        C
        D
    end
    
    subgraph "Data Tier"
        E
        G
        H
    end
    
    subgraph "Cache Tier"
        F
    end
```

### 5.2 Performance Optimization Layers

#### Database Optimization
```sql
-- Index Strategy
CREATE INDEX CONCURRENTLY "expense_company_date_idx" 
ON "Expense"("companyId", "date" DESC);

CREATE INDEX CONCURRENTLY "expense_status_company_idx" 
ON "Expense"("status", "companyId") 
WHERE "status" IN ('Pending', 'Approved');

-- Partitioning Strategy
CREATE TABLE "Expense_2024" PARTITION OF "Expense"
FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');

-- Query Optimization
EXPLAIN ANALYZE
SELECT * FROM "Expense" 
WHERE "companyId" = $1 
AND "date" >= $2 
AND "status" = 'Approved'
ORDER BY "date" DESC 
LIMIT 50;
```

#### Caching Strategy
```typescript
// Multi-layer Caching
interface CacheLayers {
  browser: {
    localStorage: 'user_preferences',
    sessionStorage: 'session_data'
  },
  cdn: {
    staticAssets: 'CloudFront',
    apiResponses: '30s TTL'
  },
  application: {
    redis: {
      sessionData: '24h TTL',
      userPermissions: '1h TTL',
      analyticsData: '5m TTL'
    }
  },
  database: {
    queryCache: 'Prepared statements',
    connectionPool: '20 connections'
  }
}
```

#### CDN Strategy
```typescript
// Content Delivery Optimization
const cdnConfig = {
  staticAssets: {
    images: '1 year cache',
    js: '1 year cache with hash',
    css: '1 year cache with hash',
    fonts: '1 year cache'
  },
  apiResponses: {
    analytics: '5 minutes',
    userData: '1 minute',
    publicData: '1 hour'
  },
  compression: {
    gzip: true,
    brotli: true,
    webp: true
  }
};
```

---

## 6. ERROR HANDLING & MONITORING

### 6.1 Error Boundary Architecture

```typescript
// Global Error Handling
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log to error reporting service
    logError(error, {
      componentStack: errorInfo.componentStack,
      userId: currentUser?.id,
      url: window.location.href,
      userAgent: navigator.userAgent
    });
    
    // Show user-friendly error page
    this.setState({ hasError: true });
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback onRetry={() => window.location.reload()} />;
    }
    
    return this.props.children;
  }
}
```

### 6.2 Monitoring Stack

```typescript
// Application Monitoring
interface MonitoringStack {
  performance: {
    lighthouse: 'Core Web Vitals',
    realUserMonitoring: 'Page load times',
    apiMonitoring: 'Response times and error rates'
  },
  errors: {
    frontend: 'Sentry',
    backend: 'Winston + CloudWatch',
    database: 'PostgreSQL logs'
  },
  business: {
    analytics: 'Custom events',
    conversion: 'Funnel analysis',
    retention: 'User engagement metrics'
  }
}
```

### 6.3 Health Check System

```typescript
// Comprehensive Health Checks
const healthCheck = {
  database: async () => {
    const start = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', latency: Date.now() - start };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  },
  
  redis: async () => {
    const start = Date.now();
    try {
      await redis.ping();
      return { status: 'healthy', latency: Date.now() - start };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  },
  
  external: async () => {
    // Check third-party integrations
    const checks = await Promise.allSettled([
      checkStripeConnection(),
      checkAWSConnection(),
      checkOCRService()
    ]);
    
    return checks.map(result => ({
      service: result.service,
      status: result.status === 'fulfilled' ? 'healthy' : 'unhealthy'
    }));
  }
};
```

---

## 7. DEPLOYMENT ARCHITECTURE

### 7.1 CI/CD Pipeline

```mermaid
graph LR
    A[Developer Push] --> B[GitHub Actions]
    B --> C[Build Stage]
    C --> D[Test Stage]
    D --> E[Security Scan]
    E --> F[Deploy to Staging]
    F --> G[Integration Tests]
    G --> H[Deploy to Production]
    H --> I[Post-Deploy Tests]
    I --> J[Monitoring Alert]
```

### 7.2 Infrastructure as Code

```hcl
# Terraform Infrastructure
resource "aws_ecs_service" "renbooks_api" {
  name            = "renbooks-api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = var.desired_count
  
  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 4000
  }
  
  lifecycle {
    ignore_changes = [desired_count]
  }
  
  depends_on = [aws_lb_listener.api]
}

# Auto Scaling
resource "aws_appautoscaling_target" "api" {
  max_capacity       = 10
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.renbooks_api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "api_cpu" {
  name               = "api-cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api.service_namespace
  
  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value = 70.0
  }
}
```

### 7.3 Blue-Green Deployment

```yaml
# Deployment Strategy
blue_green_deployment:
  blue_environment:
    - ECS Service: renbooks-api-blue
    - Target Group: api-blue-tg
    - Load Balancer: api-alb
    
  green_environment:
    - ECS Service: renbooks-api-green
    - Target Group: api-green-tg
    - Load Balancer: api-alb
    
  deployment_steps:
    1. Deploy to green environment
    2. Run smoke tests on green
    3. Switch load balancer to green
    4. Keep blue as rollback option
    5. Clean up blue after 24 hours
```

---

## 8. BUSINESS WORKFLOW AUTOMATION

### 8.1 Recurring Expense Processing

```typescript
// Automated Recurring Expense Creation
const processRecurringExpenses = async () => {
  const dueExpenses = await prisma.recurringExpense.findMany({
    where: {
      nextRunDate: {
        lte: new Date()
      }
    }
  });
  
  for (const recurring of dueExpenses) {
    // Create new expense
    await prisma.expense.create({
      data: {
        amount: recurring.amount,
        currency: recurring.currency,
        category: recurring.category,
        description: recurring.description,
        date: new Date(),
        employeeId: recurring.employeeId,
        companyId: recurring.companyId,
        status: 'Approved' // Auto-approve recurring
      }
    });
    
    // Update next run date
    const nextRun = calculateNextRunDate(recurring.cadence, recurring.nextRunDate);
    await prisma.recurringExpense.update({
      where: { id: recurring.id },
      data: { nextRunDate: nextRun }
    });
  }
};
```

### 8.2 Automated Notifications

```typescript
// Intelligent Notification System
const notificationEngine = {
  expenseApproval: async (expenseId: string) => {
    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      include: { employee: true, company: true }
    });
    
    // Find appropriate approver
    const approver = await findExpenseApprover(expense);
    
    // Send notification
    await notificationService.send({
      type: 'expense_approval_request',
      recipient: approver.email,
      data: {
        expenseId: expense.id,
        employeeName: expense.employee.name,
        amount: expense.amount,
        category: expense.category
      }
    });
  },
  
  overdueInvoices: async () => {
    const overdueInvoices = await prisma.invoice.findMany({
      where: {
        dueDate: { lt: new Date() },
        status: 'Sent'
      },
      include: { client: true }
    });
    
    for (const invoice of overdueInvoices) {
      await notificationService.send({
        type: 'invoice_overdue',
        recipient: invoice.client.email,
        data: {
          invoiceNumber: invoice.invoiceNumber,
          amount: invoice.total,
          daysOverdue: calculateDaysOverdue(invoice.dueDate)
        }
      });
    }
  }
};
```

---

## 9. INTEGRATION ARCHITECTURE

### 9.1 Third-Party Integrations

```typescript
// Integration Framework
interface IntegrationManager {
  // Bank Feed Integration
  plaid: {
    connect: (publicToken: string) => Promise<BankAccount>;
    syncTransactions: (accountId: string) => Promise<Transaction[]>;
    webhookHandler: (webhookData: any) => Promise<void>;
  };
  
  // Accounting Software
  quickbooks: {
    authenticate: () => Promise<OAuthToken>;
    syncInvoices: (startDate: Date, endDate: Date) => Promise<void>;
    createCustomer: (customerData: any) => Promise<string>;
  };
  
  // OCR Service
  googleVision: {
    extractText: (imageBuffer: Buffer) => Promise<OCRResult>;
    processReceipt: (imageUrl: string) => Promise<ExpenseData>;
  };
  
  // Email Service
  sendgrid: {
    sendTemplate: (templateId: string, data: any) => Promise<void>;
    createContact: (email: string, data: any) => Promise<string>;
  };
}
```

### 9.2 Webhook Architecture

```typescript
// Webhook Processing System
const webhookProcessor = {
  validateSignature: (payload: string, signature: string): boolean => {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.WEBHOOK_SECRET!)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  },
  
  processEvent: async (eventType: string, data: any) => {
    switch (eventType) {
      case 'bank.transaction.created':
        await processBankTransaction(data);
        break;
      case 'invoice.payment.succeeded':
        await processInvoicePayment(data);
        break;
      case 'user.subscription.updated':
        await processSubscriptionUpdate(data);
        break;
    }
  },
  
  retryFailed: async (webhookId: string) => {
    const webhook = await prisma.webhookDelivery.findUnique({
      where: { id: webhookId }
    });
    
    if (webhook.retryCount < 3) {
      await processEvent(webhook.eventType, webhook.payload);
      await prisma.webhookDelivery.update({
        where: { id: webhookId },
        data: { retryCount: webhook.retryCount + 1 }
      });
    }
  }
};
```

---

## 10. PERFORMANCE ARCHITECTURE

### 10.1 Database Performance

```sql
-- Performance Optimization Queries
-- Query 1: Recent Expenses with Pagination
SELECT e.*, emp.name as employee_name
FROM "Expense" e
JOIN "Employee" emp ON e."employeeId" = emp.id
WHERE e."companyId" = $1
  AND e."date" >= $2
ORDER BY e."date" DESC
LIMIT $3 OFFSET $4;

-- Query 2: Dashboard Statistics
SELECT
  COUNT(*) as total_expenses,
  SUM(amount) as total_amount,
  AVG(amount) as avg_amount,
  COUNT(CASE WHEN status = 'Approved' THEN 1 END) as approved_count
FROM "Expense"
WHERE "companyId" = $1
  AND "date" >= $2;

-- Query 3: Monthly Trends
SELECT
  DATE_TRUNC('month', date) as month,
  COUNT(*) as expense_count,
  SUM(amount) as total_amount
FROM "Expense"
WHERE "companyId" = $1
  AND "date" >= $2
GROUP BY DATE_TRUNC('month', date)
ORDER BY month DESC;
```

### 10.2 Caching Strategy

```typescript
// Intelligent Caching Layer
const cacheManager = {
  // User permissions cache
  getUserPermissions: async (userId: string) => {
    const cacheKey = `user_permissions:${userId}`;
    let permissions = await redis.get(cacheKey);
    
    if (!permissions) {
      permissions = await loadPermissionsFromDB(userId);
      await redis.setex(cacheKey, 3600, JSON.stringify(permissions)); // 1 hour
    }
    
    return JSON.parse(permissions);
  },
  
  // Company statistics cache
  getCompanyStats: async (companyId: string, dateRange: string) => {
    const cacheKey = `company_stats:${companyId}:${dateRange}`;
    let stats = await redis.get(cacheKey);
    
    if (!stats) {
      stats = await calculateCompanyStats(companyId, dateRange);
      await redis.setex(cacheKey, 300, JSON.stringify(stats)); // 5 minutes
    }
    
    return JSON.parse(stats);
  },
  
  // Invalidate related caches
  invalidateUserCache: async (userId: string) => {
    const pattern = `user_*${userId}*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(keys);
    }
  }
};
```

---

## 11. DISASTER RECOVERY

### 11.1 Backup Strategy

```typescript
// Comprehensive Backup System
const backupManager = {
  // Database Backup
  createDatabaseBackup: async () => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `renbooks-db-${timestamp}.sql`;
    
    await exec(`pg_dump -h ${DB_HOST} -U ${DB_USER} -d ${DB_NAME} > ${filename}`);
    
    // Upload to S3
    await s3.upload({
      Bucket: process.env.BACKUP_BUCKET!,
      Key: `database/${filename}`,
      Body: fs.createReadStream(filename)
    }).promise();
    
    // Clean up local file
    fs.unlinkSync(filename);
  },
  
  // File Storage Backup
  backupFiles: async () => {
    // Use AWS Backup or custom script
    await exec(`aws s3 sync s3://${PRIMARY_BUCKET} s3://${BACKUP_BUCKET}/files`);
  },
  
  // Configuration Backup
  backupConfiguration: async () => {
    const config = {
      environment: process.env.NODE_ENV,
      database: {
        host: process.env.DB_HOST,
        database: process.env.DB_NAME
      },
      redis: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT
      }
    };
    
    await s3.upload({
      Bucket: process.env.BACKUP_BUCKET!,
      Key: `config/${timestamp}.json`,
      Body: JSON.stringify(config, null, 2)
    }).promise();
  }
};
```

### 11.2 Recovery Procedures

```typescript
// Disaster Recovery Playbook
const disasterRecovery = {
  // Complete System Recovery
  fullRecovery: async () => {
    console.log('🚨 Initiating full system recovery...');
    
    // Step 1: Restore database
    await restoreDatabaseFromBackup();
    
    // Step 2: Restore file storage
    await restoreFilesFromBackup();
    
    // Step 3: Restore configuration
    await restoreConfigurationFromBackup();
    
    // Step 4: Rebuild search indexes
    await rebuildSearchIndexes();
    
    // Step 5: Validate system health
    await runHealthChecks();
    
    console.log('✅ Full system recovery completed');
  },
  
  // Point-in-Time Recovery
  pointInTimeRecovery: async (targetTimestamp: Date) => {
    console.log(`🔄 Initiating point-in-time recovery to ${targetTimestamp}`);
    
    // Find appropriate backup
    const backupFile = await findBackupForTimestamp(targetTimestamp);
    
    // Restore to temporary database
    await restoreToTemporaryDatabase(backupFile);
    
    // Apply WAL logs up to target timestamp
    await applyWALLogs(targetTimestamp);
    
    // Switch to recovered database
    await switchToRecoveredDatabase();
  },
  
  // Failover Procedures
  failoverToSecondary: async () => {
    console.log('🔄 Failing over to secondary region...');
    
    // Promote read replica to primary
    await promoteReadReplica();
    
    // Update DNS records
    await updateDNSRecords();
    
    // Redirect traffic to secondary region
    await updateLoadBalancer();
    
    // Notify stakeholders
    await sendFailoverNotification();
  }
};
```

---

## 12. FUTURE ARCHITECTURE ROADMAP

### 12.1 Microservices Evolution

```typescript
// Planned Microservices Architecture
const microservicesRoadmap = {
  phase1: {
    // Current: Monolithic Express App
    current: 'Single Express application with all routes',
    
    // Phase 1: Service Extraction
    services: {
      auth: 'Authentication & authorization service',
      expenses: 'Expense management service',
      billing: 'Invoice & payment processing service',
      notifications: 'Notification delivery service',
      files: 'File storage & processing service'
    }
  },
  
  phase2: {
    // Phase 2: API Gateway & Service Mesh
    infrastructure: {
      gateway: 'Kong API Gateway for routing',
      serviceMesh: 'Istio for service communication',
      registry: 'Consul for service discovery'
    }
  },
  
  phase3: {
    // Phase 3: Event-Driven Architecture
    messaging: {
      broker: 'Apache Kafka for event streaming',
      schemaRegistry: 'Event schema management',
      eventStore: 'Event sourcing for audit trails'
    }
  }
};
```

### 12.2 Performance Enhancements

```typescript
// Advanced Performance Optimizations
const performanceRoadmap = {
  database: {
    readReplicas: 'Multiple read replicas for analytics',
    sharding: 'Database sharding by company ID',
    caching: 'Advanced Redis caching strategies',
    compression: 'Database compression for historical data'
  },
  
  application: {
    cdn: 'Global CDN for static assets',
    edgeComputing: 'Cloudflare Workers for edge processing',
    webAssembly: 'WebAssembly for heavy computations',
    serviceWorker: 'Advanced caching and offline support'
  },
  
  monitoring: {
    observability: 'Distributed tracing with Jaeger',
    metrics: 'Prometheus metrics collection',
    alerting: 'Intelligent alerting with anomaly detection',
    dashboards: 'Real-time performance dashboards'
  }
};
```

### 12.3 Security Enhancements

```typescript
// Advanced Security Features
const securityRoadmap = {
  authentication: {
    passkeys: 'WebAuthn/FIDO2 support',
    deviceTrust: 'Device fingerprinting and trust scoring',
    stepUp: 'Step-up authentication for sensitive operations',
    biometrics: 'Biometric authentication support'
  },
  
  authorization: {
    abac: 'Attribute-Based Access Control',
    temporal: 'Time-based access restrictions',
    geographical: 'Location-based access control',
    contextual: 'Context-aware authorization decisions'
  },
  
  dataProtection: {
    encryption: 'Client-side encryption for sensitive data',
    masking: 'Dynamic data masking for PII',
    tokenization: 'Tokenization for payment data',
    dlp: 'Data Loss Prevention policies'
  }
};
```

---

This comprehensive architecture documentation provides a solid foundation for understanding RenBooks' system design, data flows, and future evolution plans. The modular architecture supports scalability, maintainability, and future enhancements while maintaining robust security and performance characteristics.

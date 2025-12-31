import { api } from './api';

export interface APIEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  parameters?: APIParameter[];
  requestBody?: APIRequestBody;
  responses: APIResponse[];
  tags: string[];
  deprecated?: boolean;
  authRequired?: boolean;
  rateLimited?: boolean;
}

export interface APIParameter {
  name: string;
  type: string;
  required: boolean;
  description: string;
  location: 'path' | 'query' | 'header';
  example?: any;
}

export interface APIRequestBody {
  contentType: string;
  schema: any;
  example?: any;
  required?: boolean;
}

export interface APIResponse {
  status: number;
  description: string;
  schema?: any;
  example?: any;
}

export interface APISpec {
  openapi: string;
  info: {
    title: string;
    version: string;
    description: string;
    contact?: {
      name: string;
      email: string;
      url?: string;
    };
    license?: {
      name: string;
      url?: string;
    };
  };
  servers: Array<{
    url: string;
    description?: string;
  }>;
  paths: Record<string, Record<string, any>>;
  components: {
    schemas: Record<string, any>;
    securitySchemes: Record<string, any>;
  };
  security: Array<Record<string, string[]>>;
  tags: Array<{
    name: string;
    description: string;
  }>;
}

export class APIDocumentationGenerator {
  private static instance: APIDocumentationGenerator;
  private endpoints: APIEndpoint[] = [];
  private schemas: Record<string, any> = {};

  private constructor() {
    this.initializeSchemas();
    this.discoverEndpoints();
  }

  static getInstance(): APIDocumentationGenerator {
    if (!APIDocumentationGenerator.instance) {
      APIDocumentationGenerator.instance = new APIDocumentationGenerator();
    }
    return APIDocumentationGenerator.instance;
  }

  private initializeSchemas() {
    // Common schemas used across the API
    this.schemas = {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          role: { type: 'string', enum: ['admin', 'manager', 'employee'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        },
        required: ['id', 'email', 'firstName', 'lastName', 'role']
      },

      Expense: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          amount: { type: 'number', format: 'decimal' },
          description: { type: 'string' },
          category: { type: 'string' },
          date: { type: 'string', format: 'date' },
          status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
          vendor: { type: 'string' },
          userId: { type: 'string', format: 'uuid' },
          receipts: {
            type: 'array',
            items: { type: 'string', format: 'uri' }
          }
        },
        required: ['amount', 'description', 'category', 'date', 'userId']
      },

      Company: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          industry: { type: 'string' },
          employeeCount: { type: 'integer' },
          address: { type: 'string' },
          taxId: { type: 'string' }
        },
        required: ['name']
      },

      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'object' }
            }
          }
        }
      },

      PaginatedResponse: {
        type: 'object',
        properties: {
          data: { type: 'array', items: { type: 'object' } },
          pagination: {
            type: 'object',
            properties: {
              page: { type: 'integer' },
              limit: { type: 'integer' },
              total: { type: 'integer' },
              totalPages: { type: 'integer' }
            }
          }
        }
      }
    };
  }

  private discoverEndpoints() {
    // Authentication endpoints
    this.addEndpoint({
      path: '/api/auth/login',
      method: 'POST',
      description: 'Authenticate user and return access token',
      requestBody: {
        contentType: 'application/json',
        schema: {
          type: 'object',
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 }
          },
          required: ['email', 'password']
        },
        example: {
          email: 'user@example.com',
          password: 'securepassword123'
        }
      },
      responses: [
        {
          status: 200,
          description: 'Authentication successful',
          schema: {
            type: 'object',
            properties: {
              token: { type: 'string' },
              user: { $ref: '#/components/schemas/User' },
              expiresIn: { type: 'integer' }
            }
          }
        },
        {
          status: 401,
          description: 'Invalid credentials',
          schema: { $ref: '#/components/schemas/Error' }
        }
      ],
      tags: ['Authentication'],
      authRequired: false
    });

    // User management endpoints
    this.addEndpoint({
      path: '/api/users',
      method: 'GET',
      description: 'Get list of users with pagination',
      parameters: [
        {
          name: 'page',
          type: 'integer',
          required: false,
          description: 'Page number',
          location: 'query',
          example: 1
        },
        {
          name: 'limit',
          type: 'integer',
          required: false,
          description: 'Items per page',
          location: 'query',
          example: 50
        },
        {
          name: 'role',
          type: 'string',
          required: false,
          description: 'Filter by user role',
          location: 'query',
          example: 'manager'
        }
      ],
      responses: [
        {
          status: 200,
          description: 'Users retrieved successfully',
          schema: {
            type: 'object',
            properties: {
              data: {
                type: 'array',
                items: { $ref: '#/components/schemas/User' }
              },
              pagination: {
                type: 'object',
                properties: {
                  page: { type: 'integer' },
                  limit: { type: 'integer' },
                  total: { type: 'integer' },
                  totalPages: { type: 'integer' }
                }
              }
            }
          }
        }
      ],
      tags: ['Users'],
      authRequired: true
    });

    // Expense management endpoints
    this.addEndpoint({
      path: '/api/expenses',
      method: 'GET',
      description: 'Get list of expenses with filtering and pagination',
      parameters: [
        {
          name: 'page',
          type: 'integer',
          required: false,
          description: 'Page number',
          location: 'query',
          example: 1
        },
        {
          name: 'status',
          type: 'string',
          required: false,
          description: 'Filter by expense status',
          location: 'query',
          example: 'pending'
        },
        {
          name: 'category',
          type: 'string',
          required: false,
          description: 'Filter by expense category',
          location: 'query',
          example: 'Meals'
        },
        {
          name: 'startDate',
          type: 'string',
          required: false,
          description: 'Start date filter',
          location: 'query',
          example: '2024-01-01'
        },
        {
          name: 'endDate',
          type: 'string',
          required: false,
          description: 'End date filter',
          location: 'query',
          example: '2024-12-31'
        }
      ],
      responses: [
        {
          status: 200,
          description: 'Expenses retrieved successfully',
          schema: {
            type: 'object',
            properties: {
              data: {
                type: 'array',
                items: { $ref: '#/components/schemas/Expense' }
              },
              pagination: {
                type: 'object',
                properties: {
                  page: { type: 'integer' },
                  limit: { type: 'integer' },
                  total: { type: 'integer' },
                  totalPages: { type: 'integer' }
                }
              }
            }
          }
        }
      ],
      tags: ['Expenses'],
      authRequired: true,
      rateLimited: true
    });

    this.addEndpoint({
      path: '/api/expenses',
      method: 'POST',
      description: 'Create a new expense',
      requestBody: {
        contentType: 'application/json',
        schema: {
          type: 'object',
          properties: {
            amount: { type: 'number', format: 'decimal', minimum: 0.01 },
            description: { type: 'string', minLength: 1, maxLength: 500 },
            category: { type: 'string' },
            date: { type: 'string', format: 'date' },
            vendor: { type: 'string' },
            receipts: {
              type: 'array',
              items: { type: 'string', format: 'uri' }
            }
          },
          required: ['amount', 'description', 'category', 'date']
        },
        example: {
          amount: 125.50,
          description: 'Team lunch meeting',
          category: 'Meals',
          date: '2024-01-15',
          vendor: 'Local Restaurant',
          receipts: ['https://example.com/receipt1.jpg']
        }
      },
      responses: [
        {
          status: 201,
          description: 'Expense created successfully',
          schema: { $ref: '#/components/schemas/Expense' }
        },
        {
          status: 400,
          description: 'Invalid request data',
          schema: { $ref: '#/components/schemas/Error' }
        }
      ],
      tags: ['Expenses'],
      authRequired: true,
      rateLimited: true
    });

    // Company management endpoints
    this.addEndpoint({
      path: '/api/companies',
      method: 'GET',
      description: 'Get list of companies',
      responses: [
        {
          status: 200,
          description: 'Companies retrieved successfully',
          schema: {
            type: 'array',
            items: { $ref: '#/components/schemas/Company' }
          }
        }
      ],
      tags: ['Companies'],
      authRequired: true
    });

    // Analytics endpoints
    this.addEndpoint({
      path: '/api/analytics/dashboard',
      method: 'GET',
      description: 'Get dashboard analytics data',
      responses: [
        {
          status: 200,
          description: 'Analytics data retrieved successfully',
          schema: {
            type: 'object',
            properties: {
              revenue: {
                type: 'object',
                properties: {
                  total: { type: 'number' },
                  growth: { type: 'number' },
                  byMonth: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        month: { type: 'string' },
                        amount: { type: 'number' }
                      }
                    }
                  }
                }
              },
              expenses: {
                type: 'object',
                properties: {
                  total: { type: 'number' },
                  byCategory: { type: 'object' },
                  trends: { type: 'array', items: { type: 'object' } }
                }
              },
              kpis: {
                type: 'object',
                properties: {
                  customerSatisfaction: { type: 'number' },
                  employeeTurnover: { type: 'number' },
                  cashRunway: { type: 'number' }
                }
              }
            }
          }
        }
      ],
      tags: ['Analytics'],
      authRequired: true
    });

    // Report generation endpoints
    this.addEndpoint({
      path: '/api/reports/generate',
      method: 'POST',
      description: 'Generate a custom report',
      requestBody: {
        contentType: 'application/json',
        schema: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['expenses', 'revenue', 'payroll', 'tax'] },
            format: { type: 'string', enum: ['pdf', 'csv', 'excel'] },
            filters: {
              type: 'object',
              properties: {
                startDate: { type: 'string', format: 'date' },
                endDate: { type: 'string', format: 'date' },
                categories: { type: 'array', items: { type: 'string' } },
                departments: { type: 'array', items: { type: 'string' } }
              }
            },
            schedule: {
              type: 'object',
              properties: {
                frequency: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
                recipients: { type: 'array', items: { type: 'string', format: 'email' } }
              }
            }
          },
          required: ['type', 'format']
        }
      },
      responses: [
        {
          status: 200,
          description: 'Report generated successfully',
          schema: {
            type: 'object',
            properties: {
              reportId: { type: 'string' },
              downloadUrl: { type: 'string', format: 'uri' },
              expiresAt: { type: 'string', format: 'date-time' }
            }
          }
        }
      ],
      tags: ['Reports'],
      authRequired: true,
      rateLimited: true
    });
  }

  private addEndpoint(endpoint: APIEndpoint) {
    this.endpoints.push(endpoint);
  }

  // Generate OpenAPI 3.0 specification
  generateOpenAPISpec(): APISpec {
    const paths: Record<string, Record<string, any>> = {};

    // Group endpoints by path
    this.endpoints.forEach(endpoint => {
      if (!paths[endpoint.path]) {
        paths[endpoint.path] = {};
      }

      const methodSpec: any = {
        summary: endpoint.description,
        tags: endpoint.tags,
        responses: {}
      };

      // Add parameters
      if (endpoint.parameters && endpoint.parameters.length > 0) {
        methodSpec.parameters = endpoint.parameters.map(param => ({
          name: param.name,
          in: param.location,
          required: param.required,
          description: param.description,
          schema: { type: this.mapTypeToOpenAPI(param.type) },
          example: param.example
        }));
      }

      // Add request body
      if (endpoint.requestBody) {
        methodSpec.requestBody = {
          required: endpoint.requestBody.required || false,
          content: {
            [endpoint.requestBody.contentType]: {
              schema: endpoint.requestBody.schema,
              example: endpoint.requestBody.example
            }
          }
        };
      }

      // Add responses
      endpoint.responses.forEach(response => {
        methodSpec.responses[response.status] = {
          description: response.description,
          content: response.schema ? {
            'application/json': {
              schema: response.schema,
              example: response.example
            }
          } : undefined
        };
      });

      // Add security
      if (endpoint.authRequired) {
        methodSpec.security = [{ bearerAuth: [] }];
      }

      // Add deprecated flag
      if (endpoint.deprecated) {
        methodSpec.deprecated = true;
      }

      paths[endpoint.path][endpoint.method.toLowerCase()] = methodSpec;
    });

    // Extract unique tags
    const tags = Array.from(new Set(this.endpoints.flatMap(e => e.tags))).map(tag => ({
      name: tag,
      description: `${tag} management endpoints`
    }));

    return {
      openapi: '3.0.3',
      info: {
        title: 'RenBooks API',
        version: '1.0.0',
        description: 'Enterprise expense management and financial operations API',
        contact: {
          name: 'RenBooks Support',
          email: 'support@renbooks.com'
        },
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT'
        }
      },
      servers: [
        {
          url: 'https://api.renbooks.com/v1',
          description: 'Production server'
        },
        {
          url: 'https://staging-api.renbooks.com/v1',
          description: 'Staging server'
        },
        {
          url: 'http://localhost:3001/v1',
          description: 'Development server'
        }
      ],
      paths,
      components: {
        schemas: this.schemas,
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT'
          },
          apiKey: {
            type: 'apiKey',
            in: 'header',
            name: 'X-API-Key'
          }
        }
      },
      security: [
        { bearerAuth: [] }
      ],
      tags
    };
  }

  private mapTypeToOpenAPI(type: string): string {
    const typeMap: Record<string, string> = {
      'string': 'string',
      'integer': 'integer',
      'number': 'number',
      'boolean': 'boolean',
      'array': 'array',
      'object': 'object'
    };
    return typeMap[type] || 'string';
  }

  // Generate HTML documentation
  async generateHTMLDocs(): Promise<string> {
    const spec = this.generateOpenAPISpec();

    // Group endpoints by tags
    const groupedEndpoints: Record<string, APIEndpoint[]> = {};
    this.endpoints.forEach(endpoint => {
      endpoint.tags.forEach(tag => {
        if (!groupedEndpoints[tag]) {
          groupedEndpoints[tag] = [];
        }
        groupedEndpoints[tag].push(endpoint);
      });
    });

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${spec.info.title} - API Documentation</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0; }
        .nav { background: #f8f9fa; padding: 20px; border-bottom: 1px solid #dee2e6; }
        .nav-tabs { display: flex; gap: 20px; list-style: none; margin: 0; padding: 0; }
        .nav-tab { padding: 10px 20px; background: white; border: 1px solid #dee2e6; border-radius: 4px; cursor: pointer; transition: all 0.2s; }
        .nav-tab.active { background: #007bff; color: white; border-color: #007bff; }
        .content { padding: 40px; }
        .endpoint { margin-bottom: 40px; border: 1px solid #dee2e6; border-radius: 8px; overflow: hidden; }
        .endpoint-header { background: #f8f9fa; padding: 20px; border-bottom: 1px solid #dee2e6; }
        .method { display: inline-block; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 12px; text-transform: uppercase; }
        .method-get { background: #28a745; color: white; }
        .method-post { background: #007bff; color: white; }
        .method-put { background: #ffc107; color: black; }
        .method-delete { background: #dc3545; color: white; }
        .endpoint-body { padding: 20px; }
        .code { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; padding: 15px; font-family: 'Monaco', 'Menlo', monospace; font-size: 14px; overflow-x: auto; }
        .badge { display: inline-block; padding: 2px 8px; background: #6c757d; color: white; border-radius: 12px; font-size: 12px; margin-right: 5px; }
        .badge-auth { background: #17a2b8; }
        .badge-rate-limited { background: #ffc107; color: #212529; }
        .response-status { margin: 10px 0; padding: 10px; border-left: 4px solid; border-radius: 4px; }
        .status-200 { border-color: #28a745; background: #d4edda; }
        .status-400 { border-color: #ffc107; background: #fff3cd; }
        .status-401 { border-color: #dc3545; background: #f8d7da; }
        .schema-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        .schema-table th, .schema-table td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #dee2e6; }
        .schema-table th { background: #f8f9fa; font-weight: 600; }
        .required { color: #dc3545; }
        .footer { text-align: center; padding: 20px; color: #6c757d; border-top: 1px solid #dee2e6; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>${spec.info.title}</h1>
            <p>${spec.info.description}</p>
            <p><strong>Version:</strong> ${spec.info.version}</p>
        </div>

        <nav class="nav">
            <ul class="nav-tabs">
                ${Object.keys(groupedEndpoints).map(tag => `<li class="nav-tab" onclick="showSection('${tag}')">${tag}</li>`).join('')}
            </ul>
        </nav>

        <div class="content">
            ${Object.entries(groupedEndpoints).map(([tag, endpoints]) => `
                <div id="${tag}" class="section">
                    <h2>${tag}</h2>
                    ${endpoints.map(endpoint => `
                        <div class="endpoint">
                            <div class="endpoint-header">
                                <span class="method method-${endpoint.method.toLowerCase()}">${endpoint.method}</span>
                                <span style="margin-left: 10px; font-family: monospace;">${endpoint.path}</span>
                                ${endpoint.authRequired ? '<span class="badge badge-auth">Auth Required</span>' : ''}
                                ${endpoint.rateLimited ? '<span class="badge badge-rate-limited">Rate Limited</span>' : ''}
                            </div>
                            <div class="endpoint-body">
                                <p>${endpoint.description}</p>

                                ${endpoint.parameters && endpoint.parameters.length > 0 ? `
                                    <h4>Parameters</h4>
                                    <table class="schema-table">
                                        <thead>
                                            <tr>
                                                <th>Name</th>
                                                <th>Type</th>
                                                <th>Required</th>
                                                <th>Description</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${endpoint.parameters.map(param => `
                                                <tr>
                                                    <td><code>${param.name}</code></td>
                                                    <td>${param.type}</td>
                                                    <td>${param.required ? '<span class="required">Yes</span>' : 'No'}</td>
                                                    <td>${param.description}</td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                ` : ''}

                                ${endpoint.requestBody ? `
                                    <h4>Request Body</h4>
                                    <p><strong>Content-Type:</strong> ${endpoint.requestBody.contentType}</p>
                                    <div class="code">${JSON.stringify(endpoint.requestBody.schema, null, 2)}</div>
                                    ${endpoint.requestBody.example ? `
                                        <p><strong>Example:</strong></p>
                                        <div class="code">${JSON.stringify(endpoint.requestBody.example, null, 2)}</div>
                                    ` : ''}
                                ` : ''}

                                <h4>Responses</h4>
                                ${endpoint.responses.map(response => `
                                    <div class="response-status status-${response.status}">
                                        <strong>${response.status}:</strong> ${response.description}
                                        ${response.schema ? `
                                            <div class="code">${JSON.stringify(response.schema, null, 2)}</div>
                                        ` : ''}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `).join('')}
        </div>

        <div class="footer">
            <p>Generated on ${new Date().toLocaleString()}</p>
            <p>Contact: ${spec.info.contact?.email}</p>
        </div>
    </div>

    <script>
        function showSection(sectionId) {
            // Hide all sections
            document.querySelectorAll('.section').forEach(section => {
                section.style.display = 'none';
            });

            // Remove active class from all tabs
            document.querySelectorAll('.nav-tab').forEach(tab => {
                tab.classList.remove('active');
            });

            // Show selected section
            document.getElementById(sectionId).style.display = 'block';

            // Add active class to clicked tab
            event.target.classList.add('active');
        }

        // Show first section by default
        document.addEventListener('DOMContentLoaded', function() {
            const firstTab = document.querySelector('.nav-tab');
            if (firstTab) {
                firstTab.click();
            }
        });
    </script>
</body>
</html>`;

    return html;
  }

  // Generate Postman collection
  generatePostmanCollection(): any {
    const spec = this.generateOpenAPISpec();

    return {
      info: {
        name: spec.info.title,
        description: spec.info.description,
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
      },
      variable: [
        {
          key: 'baseUrl',
          value: 'https://api.renbooks.com/v1',
          type: 'string'
        },
        {
          key: 'authToken',
          value: '',
          type: 'string'
        }
      ],
      item: Object.entries(spec.tags || []).map(([tagName, tag]) => ({
        name: tag.name,
        description: tag.description,
        item: this.endpoints
          .filter(endpoint => endpoint.tags.includes(tag.name))
          .map(endpoint => ({
            name: `${endpoint.method} ${endpoint.path}`,
            request: {
              method: endpoint.method,
              header: [
                {
                  key: 'Content-Type',
                  value: 'application/json'
                },
                ...(endpoint.authRequired ? [{
                  key: 'Authorization',
                  value: 'Bearer {{authToken}}'
                }] : [])
              ],
              url: {
                raw: '{{baseUrl}}' + endpoint.path,
                host: ['{{baseUrl}}'],
                path: endpoint.path.split('/').filter(p => p),
                query: endpoint.parameters
                  ?.filter(p => p.location === 'query')
                  .map(p => ({
                    key: p.name,
                    value: p.example?.toString() || '',
                    description: p.description
                  })) || []
              },
              body: endpoint.requestBody ? {
                mode: 'raw',
                raw: JSON.stringify(endpoint.requestBody.example, null, 2)
              } : undefined
            },
            response: endpoint.responses.map(response => ({
              name: `${response.status} - ${response.description}`,
              originalRequest: {},
              status: response.status.toString(),
              code: response.status,
              header: [
                {
                  key: 'Content-Type',
                  value: 'application/json'
                }
              ],
              body: response.example ? JSON.stringify(response.example, null, 2) : undefined
            }))
          }))
      }))
    };
  }

  // Export methods
  getEndpoints(): APIEndpoint[] {
    return [...this.endpoints];
  }

  getSchemas(): Record<string, any> {
    return { ...this.schemas };
  }

  addCustomEndpoint(endpoint: APIEndpoint) {
    this.addEndpoint(endpoint);
  }

  addCustomSchema(name: string, schema: any) {
    this.schemas[name] = schema;
  }
}

// React hooks for API documentation
export const useAPIDocs = () => {
  const generator = APIDocumentationGenerator.getInstance();

  const generateSpec = () => generator.generateOpenAPISpec();
  const generateHTML = () => generator.generateHTMLDocs();
  const generatePostman = () => generator.generatePostmanCollection();
  const getEndpoints = () => generator.getEndpoints();
  const getSchemas = () => generator.getSchemas();

  return {
    generateSpec,
    generateHTML,
    generatePostman,
    getEndpoints,
    getSchemas
  };
};

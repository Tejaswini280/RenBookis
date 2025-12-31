// Server-side environment configuration
export interface ServerConfig {
  environment: 'development' | 'staging' | 'production';
  isDevelopment: boolean;
  isProduction: boolean;
  port: number;
  databaseUrl: string;
  allowedOrigins: string[];
  jwtSecret: string;
  jwtExpiresIn: string;
  encryptionKey: string;
  database: {
    connectionLimit: number;
    connectionTimeout: number;
    poolTimeout: number;
    queryTimeout: number;
  };
  s3Config: {
    region: string;
    bucket: string;
    accessKeyId?: string;
    secretAccessKey?: string;
    forcePathStyle: boolean;
  };
}

// Determine environment
const getEnvironment = (): 'development' | 'staging' | 'production' => {
  const env = process.env.NODE_ENV || 'development';
  
  if (env === 'production' || env === 'prod') return 'production';
  if (env === 'staging' || env === 'stage') return 'staging';
  return 'development';
};

// Get allowed origins for CORS based on environment
const getAllowedOrigins = (): string[] => {
  const env = getEnvironment();
  
  // If explicitly set, use it
  if (process.env.ALLOWED_ORIGINS) {
    return process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim());
  }
  
  // Environment-specific defaults
  switch (env) {
    case 'production':
      return [
        'https://production.renbooks.com',
        'https://www.renbooks.com'
      ];
    case 'staging':
      return [
        'https://d3f1negykc0y7p.cloudfront.net',
        'http://localhost:5173', // Allow local development
        'http://localhost:4000'
      ];
    case 'development':
    default:
      return [
        'http://localhost:5173',
        'http://localhost:4000',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:4000'
      ];
  }
};

// Get database URL with connection pooling parameters
const getDatabaseUrl = (): string => {
  const env = getEnvironment();
  const baseUrl = process.env.DATABASE_URL;

  // If not explicitly set, return empty (expect via secrets or env)
  if (!baseUrl) {
    return '';
  }

  // Get database configuration for this environment
  const dbConfig = getDatabaseConfig();

  // Append connection pooling parameters to DATABASE_URL
  const url = new URL(baseUrl);
  url.searchParams.set('connection_limit', dbConfig.connectionLimit.toString());
  url.searchParams.set('pool_timeout', Math.floor(dbConfig.poolTimeout / 1000).toString()); // Convert to seconds
  url.searchParams.set('connect_timeout', Math.floor(dbConfig.connectionTimeout / 1000).toString()); // Convert to seconds

  // Add additional PostgreSQL optimizations
  url.searchParams.set('sslmode', env === 'production' ? 'require' : 'prefer');
  url.searchParams.set('keepalives', '1');
  url.searchParams.set('keepalives_idle', '30');
  url.searchParams.set('keepalives_interval', '10');
  url.searchParams.set('keepalives_count', '5');

  return url.toString();
};

// Get database configuration based on environment
const getDatabaseConfig = () => {
  const env = getEnvironment();

  switch (env) {
    case 'production':
      return {
        connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '20'),
        connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '60000'), // 60 seconds
        poolTimeout: parseInt(process.env.DB_POOL_TIMEOUT || '60000'), // 60 seconds
        queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT || '30000'), // 30 seconds
      };
    case 'staging':
      return {
        connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10'),
        connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '30000'), // 30 seconds
        poolTimeout: parseInt(process.env.DB_POOL_TIMEOUT || '30000'), // 30 seconds
        queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT || '20000'), // 20 seconds
      };
    case 'development':
    default:
      return {
        connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '5'),
        connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '15000'), // 15 seconds
        poolTimeout: parseInt(process.env.DB_POOL_TIMEOUT || '15000'), // 15 seconds
        queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT || '10000'), // 10 seconds
      };
  }
};

// Get S3 configuration
const getS3Config = () => {
  return {
    region: process.env.S3_REGION || 'ap-south-1',
    bucket: process.env.S3_BUCKET || 'renbooks-uploads',
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  };
};

// Create configuration object
export const config: ServerConfig = {
  environment: getEnvironment(),
  isDevelopment: getEnvironment() === 'development',
  isProduction: getEnvironment() === 'production',
  port: parseInt(process.env.PORT || '4000'),
  databaseUrl: getDatabaseUrl(),
  database: getDatabaseConfig(),
  allowedOrigins: getAllowedOrigins(),
  jwtSecret: (() => {
    if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
    if (getEnvironment() === 'production') {
      throw new Error('JWT_SECRET environment variable is required in production');
    }
    return 'dev-secret-key-change-in-production';
  })(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  encryptionKey: (() => {
    if (process.env.ENCRYPTION_KEY) return process.env.ENCRYPTION_KEY;
    if (getEnvironment() === 'production') {
      throw new Error('ENCRYPTION_KEY environment variable is required in production');
    }
    return 'dev-encryption-key-change-in-production-32-chars';
  })(),
  s3Config: getS3Config(),
};

// Log configuration in development
if (config.isDevelopment) {
  console.log('🔧 Server Configuration:', {
    environment: config.environment,
    port: config.port,
    allowedOrigins: config.allowedOrigins,
    databaseUrl: config.databaseUrl.replace(/\/\/.*@/, '//***:***@'), // Hide credentials
  });
}

export default config;

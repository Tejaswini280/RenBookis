// Environment-based configuration
export interface AppConfig {
  apiBaseUrl: string;
  environment: 'development' | 'staging' | 'production';
  isDevelopment: boolean;
  isProduction: boolean;
  databaseUrl: string;
  allowedOrigins: string[];
}

// Determine environment
const getEnvironment = (): 'development' | 'staging' | 'production' => {
  const env = import.meta.env.VITE_APP_ENV || import.meta.env.MODE || 'development';
  
  if (env === 'production' || env === 'prod') return 'production';
  if (env === 'staging' || env === 'stage') return 'staging';
  return 'development';
};

// Get API base URL based on environment
const getApiBaseUrl = (): string => {
  const env = getEnvironment();

  // If explicitly set, use it
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }

  // Environment-specific defaults
  switch (env) {
    case 'production':
      return 'https://api.renbooks.com/api'; // Production API endpoint
    case 'staging':
      return 'https://d3f1negykc0y7p.cloudfront.net/api'; // Staging API endpoint
    case 'development':
    default:
      return 'http://localhost:4000/api';
  }
};

// Database URL is not needed on client; remove sensitive defaults
const getDatabaseUrl = (): string => {
  return '';
};

// Get allowed origins for CORS
const getAllowedOrigins = (): string[] => {
  const env = getEnvironment();
  
  switch (env) {
    case 'production':
      return [
        'https://production.renbooks.com',
        'https://www.renbooks.com'
      ];
    case 'staging':
      return [
        'https://d3f1negykc0y7p.cloudfront.net',
        'http://localhost:5173' // Allow local development
      ];
    case 'development':
    default:
      return [
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:4000',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
        'http://127.0.0.1:4000'
      ];
  }
};

// Create configuration object
export const config: AppConfig = {
  apiBaseUrl: getApiBaseUrl(),
  environment: getEnvironment(),
  isDevelopment: getEnvironment() === 'development',
  isProduction: getEnvironment() === 'production',
  databaseUrl: getDatabaseUrl(),
  allowedOrigins: getAllowedOrigins(),
};

// Log configuration in development
if (config.isDevelopment) {
  console.log('🔧 App Configuration:', {
    environment: config.environment,
    apiBaseUrl: config.apiBaseUrl,
    allowedOrigins: config.allowedOrigins,
  });
}

export default config;

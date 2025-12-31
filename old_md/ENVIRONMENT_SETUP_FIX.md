# Environment Setup Fix - CORS Issue Resolution

## Problem Summary

You were experiencing CORS errors because your frontend (running on `http://localhost:5173`) was trying to make API calls to the production CloudFront URL (`https://d15mp76iic94uk.cloudfront.net`). This happened because:

1. The frontend was hardcoded to use the production URL when `VITE_API_BASE_URL` wasn't set
2. The production backend doesn't have CORS configured to allow requests from localhost
3. There was no environment-specific configuration system

## Solution Implemented

### 1. Dynamic Environment Configuration

Created a comprehensive environment-based configuration system that automatically determines URLs based on the environment:

**Frontend Configuration (`src/lib/config.ts`):**
- Automatically detects environment (development/staging/production)
- Sets appropriate API base URLs for each environment
- Provides fallback defaults if environment variables aren't set

**Backend Configuration (`server/src/config/environment.ts`):**
- Dynamic CORS origins based on environment
- Environment-specific database URLs
- Configurable JWT and S3 settings

### 2. Environment-Specific URLs

| Environment | Branch | Frontend URL | Backend API URL | Database |
|-------------|--------|--------------|-----------------|----------|
| Development | local | http://localhost:5173 | http://localhost:4000/api | Local PostgreSQL (renbooks_dev_db) |
| Staging | dev | https://d15mp76iic94uk.cloudfront.net | https://d15mp76iic94uk.cloudfront.net/api | Staging PostgreSQL (renbooks_staging_db) |
| Production | main | https://production.renbooks.com | https://production-api.renbooks.com/api | Production PostgreSQL (renbooks_prod_db) |

### 3. Updated Components

All components that were using hardcoded URLs have been updated to use the new configuration:

- `src/lib/api.ts` - API utility
- `src/lib/realtime.ts` - WebSocket connections
- `src/components/layout/Header.tsx` - Health checks
- `src/components/expenses/ExpenseForm.tsx` - OCR uploads
- `src/pages/Reports.tsx` - Report downloads
- `server/src/middleware/security.ts` - CORS configuration
- `server/src/routes/auth.ts` - JWT configuration

### 4. Environment Files

Created environment-specific configuration files:

- `docs/env.development.example` - Development settings
- `docs/env.production.example` - Production settings
- `scripts/setup-env.sh` - Automated setup script

## How to Fix Your CORS Issue

### Step 1: Run the Setup Script
```bash
./scripts/setup-env.sh
```

This will create:
- `.env.development` - Frontend development environment
- `.env.production` - Frontend production environment  
- `server/.env` - Backend environment

### Step 2: Configure Your Local Environment

Edit `.env.development`:
```env
NODE_ENV=development
VITE_API_BASE_URL=http://localhost:4000/api
VITE_APP_ENV=development
```

Edit `server/.env`:
```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public
JWT_SECRET=dev-secret-key-change-in-production
```

### Step 3: Restart Your Servers

```bash
# Terminal 1: Backend
cd server
npm run dev

# Terminal 2: Frontend  
npm run dev
```

### Step 4: Verify the Fix

Your frontend should now:
- Connect to `http://localhost:4000/api` instead of CloudFront
- No longer show CORS errors
- Work with your local database

## Environment Detection Logic

The system automatically detects the environment using this priority:

1. **Explicit Environment Variable**: `VITE_APP_ENV` or `NODE_ENV`
2. **Build Mode**: Vite's `MODE` (development/production)
3. **Default**: Falls back to 'development'

## CORS Configuration

The backend automatically configures CORS origins based on environment:

**Development:**
- http://localhost:5173
- http://localhost:4000
- http://127.0.0.1:5173
- http://127.0.0.1:4000

**Production (main branch):**
- https://production.renbooks.com
- https://www.renbooks.com

**Staging (dev branch):**
- https://d15mp76iic94uk.cloudfront.net
- http://localhost:5173 (for development access)

## Benefits of This Solution

1. **No More CORS Issues**: Environment-specific CORS configuration
2. **Easy Local Development**: Automatic localhost URLs in development
3. **Production Safety**: Proper production URLs in production
4. **Flexible Configuration**: Easy to add new environments
5. **Consistent URLs**: All components use the same configuration
6. **Automated Setup**: Script handles environment file creation

## Testing

Run the test script to verify configuration:
```bash
node test-config.js
```

This will show you the URLs and CORS origins for each environment.

## Troubleshooting

If you still see CORS errors:

1. **Check Environment Files**: Ensure `.env.development` and `server/.env` exist
2. **Verify URLs**: Frontend should use `http://localhost:4000/api`
3. **Restart Servers**: Both frontend and backend need to be restarted
4. **Check Database**: Ensure your local PostgreSQL is running
5. **Clear Browser Cache**: Hard refresh (Ctrl+F5) to clear cached requests

## Next Steps

1. Set up your local PostgreSQL database: `./scripts/setup-local-db.sh`
2. Run database migrations: `cd server && npx prisma migrate dev`
3. Seed the database: `npx tsx prisma/seed.ts`
4. Start both servers
5. Access the application at http://localhost:5173

Your CORS issue should now be resolved! 🎉

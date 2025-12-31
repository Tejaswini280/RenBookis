# Trigger Staging Database Seeding

## Purpose
This file is used to trigger a new deployment of the staging environment, which will automatically seed the database since `ENABLE_SEED=true` is set in the task definition.

## How it works
1. The ECS task definition has `ENABLE_SEED=true` environment variable
2. When the application starts, it automatically runs the seeding process
3. This deployment will restart the ECS service and trigger seeding

## Expected Result
- ✅ ECS service restarts with new deployment
- ✅ Application automatically seeds the database
- ✅ Staging environment has demo data

## Next Steps
After this deployment completes:
1. Check ECS logs for seeding messages
2. Verify database has demo data
3. Test the application with seeded data

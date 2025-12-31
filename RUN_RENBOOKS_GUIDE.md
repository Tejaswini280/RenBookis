# 🚀 RenBooks Application Management Guide

## Overview

The `run-renbooks.sh` script is a comprehensive management tool for the RenBooks application. It handles setup, starting, stopping, and cleaning of all application components.

## Quick Start

```bash
# First time setup
./run-renbooks.sh setup

# Start the application
./run-renbooks.sh start

# Check status
./run-renbooks.sh status

# Stop the application
./run-renbooks.sh stop
```

---

## Commands

### 1. Setup (`setup`)

Installs dependencies and configures the entire application.

```bash
./run-renbooks.sh setup
```

**What it does:**
- ✅ Checks prerequisites (Node.js, npm, PostgreSQL, Redis)
- ✅ Installs frontend dependencies
- ✅ Installs backend dependencies
- ✅ Creates .env files from examples if missing
- ✅ Generates Prisma client
- ✅ Runs database migrations
- ✅ Seeds the database with initial data
- ✅ Starts Redis (if available)

**When to use:**
- First time setting up the project
- After pulling major changes
- After cleaning the project

---

### 2. Start (`start`)

Starts all application services (frontend, backend, Redis).

```bash
./run-renbooks.sh start
```

**What it does:**
- ✅ Kills any processes on ports 5173 and 4000 if already in use
- ✅ Starts Redis (if not running)
- ✅ Starts backend server on port 4000
- ✅ Starts frontend server on port 5173
- ✅ Waits for services to be ready
- ✅ Displays access URLs and log locations

**Output:**
```
🚀 RenBooks is running!

Frontend: http://localhost:5173
Backend:  http://localhost:4000
Health:   http://localhost:4000/health

Logs:
  Frontend: tail -f /path/to/frontend.log
  Backend:  tail -f /path/to/backend.log

To stop: ./run-renbooks.sh stop
```

**Ports Used:**
- Frontend: `5173` (Vite dev server)
- Backend: `4000` (Express API)
- Redis: `6379` (Cache & sessions)
- PostgreSQL: `5432` (Database)

---

### 3. Stop (`stop`)

Stops all running services gracefully.

```bash
./run-renbooks.sh stop
```

**What it does:**
- ✅ Stops frontend process
- ✅ Stops backend process
- ✅ Kills any remaining processes on application ports
- ✅ Stops Redis Docker container (if started by script)
- ✅ Cleans up PID files

**When to use:**
- When done working on the project
- Before running `clean`
- Before running `start` again (though start auto-kills ports)

---

### 4. Clean (`clean`)

Removes all generated files and resources.

```bash
./run-renbooks.sh clean
```

**What it does:**
- ✅ Stops all running services
- ✅ Removes `node_modules` from frontend
- ✅ Removes `node_modules` from backend
- ✅ Removes `dist` and `.vite` build directories
- ✅ Removes log files
- ✅ Removes Docker containers
- ⚠️ Optionally cleans database (asks for confirmation)

**Warning:** This is a destructive operation. You'll need to run `setup` again after cleaning.

**When to use:**
- Fixing dependency issues
- Cleaning up before archiving
- Starting fresh after major changes
- Troubleshooting build problems

---

### 5. Status (`status`)

Shows the current status of all services.

```bash
./run-renbooks.sh status
```

**Output example:**
```
ℹ RenBooks Status

✓ Frontend: Running (PID: 12345)
✓ Backend: Running (PID: 12346)
✓ Redis: Running

ℹ Port Status:
✓ Port 5173: In use
✓ Port 4000: In use
✓ Port 6379: In use
```

---

### 6. Restart (`restart`)

Stops and starts the application.

```bash
./run-renbooks.sh restart
```

Equivalent to:
```bash
./run-renbooks.sh stop
./run-renbooks.sh start
```

---

### 7. Logs (`logs`)

Shows real-time application logs.

```bash
./run-renbooks.sh logs
```

**What it does:**
- Tails both frontend and backend log files
- Shows real-time output
- Press `Ctrl+C` to exit

**Alternative:** View logs separately:
```bash
# Frontend logs
tail -f frontend.log

# Backend logs
tail -f backend.log

# Both together
tail -f frontend.log backend.log
```

---

### 8. Help (`help`)

Shows usage information.

```bash
./run-renbooks.sh help
# or
./run-renbooks.sh --help
# or
./run-renbooks.sh -h
```

---

## Prerequisites

### Required
- **Node.js** (v18+)
- **npm** (v8+)

### Recommended
- **PostgreSQL** (v14+) or Docker
- **Redis** (v6+) or Docker

### Optional
- **Docker** (for Redis/PostgreSQL containers)

---

## Typical Workflows

### First Time Setup

```bash
# 1. Clone the repository
git clone <repository-url>
cd RenBooks

# 2. Make script executable (if not already)
chmod +x run-renbooks.sh

# 3. Run setup
./run-renbooks.sh setup

# 4. Start the application
./run-renbooks.sh start

# 5. Access the application
open http://localhost:5173
```

### Daily Development

```bash
# Start work
./run-renbooks.sh start

# Check if everything is running
./run-renbooks.sh status

# View logs if needed
./run-renbooks.sh logs

# Stop when done
./run-renbooks.sh stop
```

### Troubleshooting

```bash
# If services won't start
./run-renbooks.sh stop
./run-renbooks.sh start

# If there are dependency issues
./run-renbooks.sh clean
./run-renbooks.sh setup

# If ports are in use
# The start command auto-kills ports, but you can manually check:
lsof -i :5173
lsof -i :4000
```

### After Pulling Changes

```bash
# Stop running services
./run-renbooks.sh stop

# Pull latest changes
git pull

# Update dependencies and database
./run-renbooks.sh setup

# Restart
./run-renbooks.sh start
```

---

## Configuration

### Environment Variables

The script looks for `.env` files in:
- Frontend: `/path/to/RenBooks/.env`
- Backend: `/path/to/RenBooks/server/.env`

If not found, it copies from:
- `docs/env.example`

### Ports

Default ports can be changed by editing the script:
```bash
FRONTEND_PORT=5173
BACKEND_PORT=4000
REDIS_PORT=6379
POSTGRES_PORT=5432
```

### Database Connection

Set in `server/.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/renbooks"
```

---

## Troubleshooting

### Port Already in Use

**Problem:** Port 5173 or 4000 is already in use

**Solution:**
```bash
# The start command auto-kills ports, but you can manually:
./run-renbooks.sh stop
lsof -ti :5173 | xargs kill -9
lsof -ti :4000 | xargs kill -9
./run-renbooks.sh start
```

### Redis Not Running

**Problem:** Redis connection errors

**Solution:**
```bash
# If Redis is installed locally
redis-server --daemonize yes

# Or with Docker
docker run -d -p 6379:6379 --name renbooks-redis redis:alpine

# Check Redis is running
redis-cli ping  # Should return "PONG"
```

### Database Connection Failed

**Problem:** Cannot connect to PostgreSQL

**Solution:**
1. Ensure PostgreSQL is running
2. Check `DATABASE_URL` in `server/.env`
3. Test connection:
   ```bash
   psql $DATABASE_URL
   ```

### Module Not Found Errors

**Problem:** Cannot find module 'xyz'

**Solution:**
```bash
# Clean and reinstall
./run-renbooks.sh clean
./run-renbooks.sh setup
```

### Permission Denied

**Problem:** `./run-renbooks.sh: Permission denied`

**Solution:**
```bash
chmod +x run-renbooks.sh
```

---

## Advanced Usage

### Custom Port Configuration

Edit the script or set environment variables:
```bash
FRONTEND_PORT=3000 BACKEND_PORT=8000 ./run-renbooks.sh start
```

### Docker-Only Mode

If you prefer Docker for everything:
```bash
# Start PostgreSQL
docker run -d -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=renbooks \
  --name renbooks-postgres postgres:14

# Start Redis
docker run -d -p 6379:6379 \
  --name renbooks-redis redis:alpine

# Then use the script normally
./run-renbooks.sh setup
./run-renbooks.sh start
```

### Background Execution

To run services in background without logs:
```bash
./run-renbooks.sh start &
```

To check if running:
```bash
./run-renbooks.sh status
```

---

## File Locations

```
RenBooks/
├── run-renbooks.sh          # This script
├── frontend.log             # Frontend logs (created on start)
├── backend.log              # Backend logs (created on start)
├── .frontend.pid            # Frontend process ID (created on start)
├── .backend.pid             # Backend process ID (created on start)
├── server/
│   └── .env                 # Backend environment variables
└── .env                     # Frontend environment variables
```

---

## Getting Help

If you encounter issues:

1. Check the logs:
   ```bash
   ./run-renbooks.sh logs
   ```

2. Check service status:
   ```bash
   ./run-renbooks.sh status
   ```

3. Try a clean restart:
   ```bash
   ./run-renbooks.sh clean
   ./run-renbooks.sh setup
   ./run-renbooks.sh start
   ```

4. Check the documentation in `/docs` folder

5. Review environment configuration:
   - `server/.env`
   - `.env`

---

## Best Practices

1. **Always run `setup` after cloning** or pulling major changes
2. **Check `status`** before starting if unsure
3. **Use `stop`** instead of killing processes manually
4. **Check logs** if something isn't working
5. **Run `clean`** if you have dependency issues
6. **Commit `.env.example`** but never commit `.env`

---

## Script Features

- ✅ Colored output for better readability
- ✅ Automatic port conflict resolution
- ✅ Prerequisite checking
- ✅ Graceful service shutdown
- ✅ PID file management
- ✅ Docker support
- ✅ Comprehensive error handling
- ✅ Interactive prompts for destructive operations
- ✅ Service health checks
- ✅ Detailed status reporting

---

**Last Updated:** October 11, 2025  
**Script Version:** 1.0.0  
**Maintainer:** RenBooks Engineering Team


# Rate Limiting Guide

This guide explains how to manage rate limiting in the RenBooks application, particularly for development and testing purposes.

## Understanding Rate Limiting

The application implements rate limiting to protect against brute force attacks and abuse. There are two main types of rate limits:

1. **General API Rate Limit**: Applied to all `/api` endpoints
2. **Authentication Rate Limit**: Stricter limits specifically for `/auth` endpoints like login and registration

By default, the authentication rate limit is:
- 5 requests per 15 minutes in production
- 100 requests per 15 minutes in development/staging

## Temporarily Modifying Rate Limits

### Option 1: Using the Set Rate Limit Script

We've created a script to easily modify rate limiting settings:

```bash
# Disable rate limiting completely
node scripts/set-rate-limit.js disable

# Enable rate limiting with a custom auth limit
node scripts/set-rate-limit.js enable 200

# Reset to default settings
node scripts/set-rate-limit.js reset

# Check current status
node scripts/set-rate-limit.js status
```

### Option 2: Using Environment Variables

You can also set environment variables directly when starting the server:

```bash
# Disable rate limiting
ENABLE_RATE_LIMIT=false npm run dev

# Set a custom auth rate limit
RATE_LIMIT_AUTH_MAX=200 npm run dev

# Both options combined
ENABLE_RATE_LIMIT=true RATE_LIMIT_AUTH_MAX=200 npm run dev
```

### Option 3: Using the Disable Rate Limit Script

For quick development, you can use the provided script:

```bash
# Run server with rate limiting disabled
./scripts/disable-rate-limit.sh
```

## Troubleshooting

If you're encountering rate limiting issues (HTTP 429 errors):

1. Check if you're making too many failed login attempts
2. Try disabling rate limiting temporarily using one of the methods above
3. Wait for the rate limit window to expire (15 minutes by default)
4. Check server logs for more details about rate limit violations

## Security Considerations

- Only disable rate limiting in development environments
- Never disable rate limiting in production
- Remember to re-enable rate limiting after testing
- Consider using higher limits rather than disabling completely

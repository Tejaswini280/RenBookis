# Environment Configuration

## Setup Instructions

1. Copy the example file to create your local environment configuration:
   ```bash
   cp .env.example .env
   ```

2. Fill in the actual values for your environment in the `.env` file.

3. **Important**: Never commit the `.env` file to version control. It's already in `.gitignore`.

## Required Environment Variables

### Database
- `DATABASE_URL`: PostgreSQL connection string

### Authentication
- `JWT_SECRET`: Secret key for JWT tokens
- `JWT_EXPIRES_IN`: JWT token expiration time
- `REFRESH_TOKEN_SECRET`: Secret for refresh tokens

### Email Notifications (Optional)
- `EMAIL_ENABLED`: Set to `true` to enable email notifications
- `SMTP_HOST`: SMTP server hostname
- `SMTP_USER`: SMTP username
- `SMTP_PASS`: SMTP password

### Slack Integration (Optional)
- `SLACK_ENABLED`: Set to `true` to enable Slack notifications
- `SLACK_TOKEN`: Slack bot token
- `SLACK_DEFAULT_CHANNEL`: Default Slack channel for notifications

### OAuth Integrations (Optional)
- `GITHUB_CLIENT_ID`: GitHub OAuth app client ID
- `GITHUB_CLIENT_SECRET`: GitHub OAuth app client secret
- `SLACK_CLIENT_ID`: Slack OAuth app client ID
- `SLACK_CLIENT_SECRET`: Slack OAuth app client secret
- `JIRA_CLIENT_ID`: Jira OAuth app client ID
- `JIRA_CLIENT_SECRET`: Jira OAuth app client secret
- `JIRA_REDIRECT_URI`: Jira OAuth redirect URI

### Currency Exchange (Optional)
- `OPEN_EXCHANGE_RATES_API_KEY`: API key for live exchange rates

## Feature Flags

- `EMAIL_ENABLED`: Enable/disable email notifications
- `SLACK_ENABLED`: Enable/disable Slack integration
- `TEAMS_ENABLED`: Enable/disable Microsoft Teams integration
- `ENABLE_ANALYTICS`: Enable/disable analytics features

## Security Notes

- All secret keys should be generated using secure random generators
- SMTP passwords should use app-specific passwords when possible
- API keys should have minimal required permissions
- Database URLs should use secure connection parameters in production


import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

type SecretShape = Partial<{
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_HOST: string;
  DB_PORT: string | number;
  DATABASE_URL: string;
  S3_REGION: string;
  S3_BUCKET: string;
  S3_ACCESS_KEY_ID: string;
  S3_SECRET_ACCESS_KEY: string;
  S3_FORCE_PATH_STYLE: string;
}>;

export async function loadSecretsFromAWSIfConfigured(): Promise<void> {
  const secretIdentifier = process.env.AWS_SECRETS_NAME || process.env.AWS_SECRETS_ARN;
  if (!secretIdentifier) return;

  const client = new SecretsManagerClient({ region: process.env.AWS_REGION || process.env.S3_REGION });
  const res = await client.send(new GetSecretValueCommand({ SecretId: secretIdentifier }));
  const raw = res.SecretString || (res.SecretBinary ? Buffer.from(res.SecretBinary as any, 'base64').toString('utf8') : undefined);
  if (!raw) return;

  let parsed: SecretShape;
  try { parsed = JSON.parse(raw); } catch {
    return;
  }

  // Populate process.env if missing
  for (const [key, value] of Object.entries(parsed)) {
    if (value == null) continue;
    if (!process.env[key]) process.env[key] = String(value);
  }

  // Compose DATABASE_URL if parts provided and not already present
  if (!process.env.DATABASE_URL) {
    const name = process.env.DB_NAME || parsed.DB_NAME;
    const user = process.env.DB_USER || parsed.DB_USER;
    const pass = process.env.DB_PASSWORD || parsed.DB_PASSWORD;
    const host = process.env.DB_HOST || parsed.DB_HOST;
    const port = String(process.env.DB_PORT || parsed.DB_PORT || '5432');
    if (name && user && pass && host) {
      process.env.DATABASE_URL = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}/${name}?schema=public`;
    }
  }
}



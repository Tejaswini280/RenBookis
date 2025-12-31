import crypto from 'crypto';
import { config } from '../config/environment.js';

export class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private key: Buffer;
  private ivLength = 12; // Recommended IV length for GCM

  constructor() {
    // Use environment variable for encryption key
    const keyString = config.encryptionKey || process.env.ENCRYPTION_KEY;
    if (!keyString) {
      throw new Error('ENCRYPTION_KEY environment variable is required');
    }

    // Ensure key is 32 bytes for AES-256
    this.key = crypto.scryptSync(keyString, 'salt', 32);
  }

  /**
   * Encrypt sensitive data
   */
  encrypt(text: string): string {
    const iv = crypto.randomBytes(this.ivLength);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv) as crypto.CipherGCM;

    let encrypted = cipher.update(text, 'utf8', 'base64');
    encrypted += cipher.final('base64');

    const authTag = cipher.getAuthTag();

    // Return format: iv:authTag:encryptedData (all base64 for compactness)
    return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`;
  }

  /**
   * Decrypt sensitive data
   */
  decrypt(encryptedText: string): string {
    // Check if data looks like encrypted format (should have at least 2 colons)
    if (!encryptedText || typeof encryptedText !== 'string' || encryptedText.split(':').length < 3) {
      // If data doesn't look encrypted, return as-is (might be unencrypted legacy data)
      return encryptedText;
    }

    const [ivB64, authTagB64, encrypted] = encryptedText.split(':');
    if (!ivB64 || !authTagB64 || !encrypted) {
      // If format is incomplete, return as-is
      return encryptedText;
    }

    try {
      const iv = Buffer.from(ivB64, 'base64');
      const authTag = Buffer.from(authTagB64, 'base64');

      const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv) as crypto.DecipherGCM;
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted, 'base64', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      // If decryption fails for any reason, return original data
      console.warn('Decryption failed, returning original data:', error);
      return encryptedText;
    }
  }

  /**
   * Encrypt object fields selectively
   */
  encryptObjectFields(obj: any, fieldsToEncrypt: string[]): any {
    const result = { ...obj };

    for (const field of fieldsToEncrypt) {
      if (result[field] !== undefined && result[field] !== null) {
        if (typeof result[field] === 'object') {
          result[field] = this.encrypt(JSON.stringify(result[field]));
        } else {
          result[field] = this.encrypt(String(result[field]));
        }
      }
    }

    return result;
  }

  /**
   * Decrypt object fields selectively
   */
  decryptObjectFields(obj: any, fieldsToDecrypt: string[]): any {
    const result = { ...obj };

    for (const field of fieldsToDecrypt) {
      if (result[field] !== undefined && result[field] !== null && typeof result[field] === 'string') {
        try {
          const decrypted = this.decrypt(result[field]);
          try {
            // Try to parse as JSON first
            result[field] = JSON.parse(decrypted);
          } catch {
            // If not JSON, keep as string
            result[field] = decrypted;
          }
        } catch (error) {
          console.error(`Failed to decrypt field ${field}:`, error);
          // Keep original value if decryption fails
        }
      }
    }

    return result;
  }

  /**
   * Hash data for non-reversible storage (like device fingerprints)
   */
  hashData(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Generate a secure random token
   */
  generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }
}

// Export singleton instance
export const encryptionService = new EncryptionService();

// Sensitive fields that should be encrypted
export const SENSITIVE_SESSION_FIELDS = [
  'ipAddress',
  'geoLocation',
  'endGeoLocation',
  'deviceInfo'
];

// Fields that should be hashed instead of encrypted
export const HASHED_SESSION_FIELDS = [
  'deviceFingerprint'
];

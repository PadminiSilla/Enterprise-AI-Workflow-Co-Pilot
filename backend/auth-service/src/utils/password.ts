import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { config } from '../config';
import { AuthError } from '../types';

export class PasswordService {
  /**
   * Hash a password
   */
  static async hash(password: string): Promise<string> {
    this.validatePassword(password);
    return bcrypt.hash(password, config.BCRYPT_ROUNDS);
  }

  /**
   * Compare password with hash
   */
  static async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): boolean {
    if (password.length < config.PASSWORD_MIN_LENGTH) {
      throw new AuthError(
        'WEAK_PASSWORD',
        400,
        `Password must be at least ${config.PASSWORD_MIN_LENGTH} characters`
      );
    }

    // Require mix of uppercase, lowercase, numbers
    if (!/[a-z]/.test(password)) {
      throw new AuthError('WEAK_PASSWORD', 400, 'Password must contain lowercase letters');
    }
    if (!/[A-Z]/.test(password)) {
      throw new AuthError('WEAK_PASSWORD', 400, 'Password must contain uppercase letters');
    }
    if (!/\d/.test(password)) {
      throw new AuthError('WEAK_PASSWORD', 400, 'Password must contain numbers');
    }

    return true;
  }

  /**
   * Generate a random token for password reset or email verification
   */
  static generateToken(): string {
    return randomBytes(32).toString('base64url');
  }
}

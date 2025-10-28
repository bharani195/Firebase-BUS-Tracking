import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import type { UserRole } from './types';

const secret = (() => {
  const value = process.env.AUTH_SECRET;
  if (!value) {
    throw new Error('AUTH_SECRET environment variable is not set. Please define it in your .env file.');
  }
  return value;
})();

export interface AuthTokenPayload {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
}

export function signAuthToken(payload: AuthTokenPayload, expiresIn: string | number = '7d'): string {
  const options: SignOptions = { expiresIn: expiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, secret, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === 'string') {
      return null;
    }

    const { uid, email, name, role } = decoded as Partial<AuthTokenPayload>;
    if (!uid || !email || !name || !role) {
      return null;
    }

    return { uid, email, name, role };
  } catch (error) {
    console.error('Failed to verify auth token:', error);
    return null;
  }
}

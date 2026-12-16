import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { IUserRepository } from './user.repository';
import type { User } from './user.types';
import { ConflictError, UnauthorizedError } from '../../shared/errors';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export const isDemoAuth = () => process.env.DEMO_AUTH === 'true';

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}

// Autenticación propia con JWT (registro e inicio de sesión con email y contraseña).
export class DemoAuthService {
  constructor(private readonly users: IUserRepository) {}

  static sign(uid: string) {
    return jwt.sign({ uid }, JWT_SECRET, { expiresIn: '12h' });
  }

  static verify(token: string): { uid: string } {
    return jwt.verify(token, JWT_SECRET) as { uid: string };
  }

  async register(email: string, password: string, displayName: string) {
    if (await this.users.findByEmailWithSecret(email)) throw new ConflictError('El email ya está registrado');
    const user = await this.users.create({
      firebaseId: `local:${email.toLowerCase()}`,
      email,
      displayName,
      passwordHash: hashPassword(password),
    });
    return { user, token: DemoAuthService.sign(user.firebaseId) };
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmailWithSecret(email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedError('Credenciales inválidas');
    }
    const { passwordHash: _secret, ...safe } = user;
    return { user: safe as User, token: DemoAuthService.sign(user.firebaseId) };
  }
}

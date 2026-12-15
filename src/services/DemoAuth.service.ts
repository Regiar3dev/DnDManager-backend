import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models';
import { IUserRole } from '../models/User.model';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export const isDemoAuth = () => process.env.DEMO_AUTH === 'true';

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

export default class DemoAuthService {
  static sign(uid: string) {
    return jwt.sign({ uid }, JWT_SECRET, { expiresIn: '12h' });
  }

  static verify(token: string): { uid: string } {
    return jwt.verify(token, JWT_SECRET) as { uid: string };
  }

  static async register(email: string, password: string, displayName: string) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new Error('El email ya está registrado');

    const user = await User.create({
      firebaseId: `local:${email.toLowerCase()}`,
      email,
      displayName,
      passwordHash: hashPassword(password),
      role: [IUserRole.User],
    });
    return { user, token: this.sign(user.firebaseId) };
  }

  static async login(email: string, password: string) {
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new Error('Credenciales inválidas');
    }
    const { passwordHash, ...safeUser } = user.toObject();
    return { user: safeUser, token: this.sign(user.firebaseId) };
  }

  static hashPassword = hashPassword;
}

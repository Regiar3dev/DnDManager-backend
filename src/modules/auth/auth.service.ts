import admin from '../../config/firebase.config';
import type { IUserRepository } from './user.repository';

// Autenticación con Firebase (cuando DEMO_AUTH no está activo).
export class AuthService {
  constructor(private readonly users: IUserRepository) {}

  async registerUser(email: string, password: string, displayName: string) {
    try {
      const record = await admin.auth().createUser({ email, password, displayName });
      return this.users.create({ firebaseId: record.uid, email: record.email!, displayName: record.displayName || 'No Name' });
    } catch (error) {
      throw new Error(`Error creating user: ${(error as Error).message}`);
    }
  }

  async login(externalId: string) {
    const existing = await this.users.findByExternalId(externalId);
    if (existing) return existing;
    const fb = await admin.auth().getUser(externalId);
    return this.users.create({ firebaseId: fb.uid, email: fb.email!, displayName: fb.displayName || 'No Name' });
  }
}

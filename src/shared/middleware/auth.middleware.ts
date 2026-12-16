import { NextFunction, Request, Response } from 'express';
import admin from '../../config/firebase.config';
import { DemoAuthService, isDemoAuth } from '../../modules/auth/demoAuth.service';
import type { IUserRepository } from '../../modules/auth/user.repository';
import { NotFoundError, UnauthorizedError } from '../errors';

// Verifica el token (JWT propio o Firebase) y deja el identificador externo en req.auth.
export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  if (req.user) return next();
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) throw new UnauthorizedError('No token provided');
  const token = header.split('Bearer ')[1];
  if (!token) throw new UnauthorizedError('Token extraction failed');
  try {
    const decoded = isDemoAuth() ? DemoAuthService.verify(token) : await admin.auth().verifyIdToken(token);
    req.auth = { uid: decoded.uid };
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
  next();
};

// Carga el usuario de la aplicación a partir del identificador externo.
export const createUserContext = (users: IUserRepository) => async (req: Request, _res: Response, next: NextFunction) => {
  if (req.user) return next();
  const uid = req.auth?.uid;
  if (!uid) throw new UnauthorizedError('User not authenticated');
  const user = await users.findByExternalId(uid);
  if (!user) throw new NotFoundError('User not found');
  req.user = user;
  next();
};

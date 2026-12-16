import type { User } from '../modules/auth/user.types';

declare global {
  namespace Express {
    interface Request {
      auth?: { uid: string };
      user?: User;
    }
  }
}
export {};

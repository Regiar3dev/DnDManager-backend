import express, { RequestHandler } from 'express';
import type { AuthController } from './auth.controller';

export function createAuthRouter(controller: AuthController, authenticate: RequestHandler) {
  const router = express.Router();
  router.post('/register', controller.register);
  router.get('/login', authenticate, controller.login);
  // Autenticación propia con JWT (DEMO_AUTH=true)
  router.post('/demo/register', controller.demoRegister);
  router.post('/demo/login', controller.demoLogin);
  return router;
}

import { Request, Response } from 'express';
import type { AuthService } from './auth.service';
import type { DemoAuthService } from './demoAuth.service';
import { DomainError } from '../../shared/errors';

export class AuthController {
  constructor(private readonly auth: AuthService, private readonly demoAuth: DemoAuthService) {}

  register = async (req: Request, res: Response) => {
    const { email, password, displayName } = req.body;
    res.status(201).json(await this.auth.registerUser(email, password, displayName));
  };

  login = async (req: Request, res: Response) => {
    res.status(200).json(await this.auth.login(req.auth!.uid));
  };

  demoRegister = async (req: Request, res: Response) => {
    const { email, password, displayName } = req.body;
    if (!email || !password || !displayName) throw new DomainError('Email, contraseña y nombre son obligatorios');
    res.status(201).json(await this.demoAuth.register(email, password, displayName));
  };

  demoLogin = async (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) throw new DomainError('Email y contraseña son obligatorios');
    res.status(200).json(await this.demoAuth.login(email, password));
  };
}

import { NextFunction, Request, Response } from 'express';
import { DomainError, UnauthorizedError } from './errors';

export function currentUser(req: Request) {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}

export function param(req: Request, name: string): string {
  const value = req.params[name];
  if (!value || typeof value !== 'string') throw new DomainError(`Falta el parámetro ${name}`, 400);
  return value;
}

// Traduce los errores de dominio a respuestas HTTP; el resto son errores internos.
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof DomainError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error('Error no controlado:', error);
  res.status(500).json({ error: 'Error interno' });
}

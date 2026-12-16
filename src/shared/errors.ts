export class DomainError extends Error {
  constructor(message: string, public readonly status: number = 400) {
    super(message);
    this.name = new.target.name;
  }
}
export class UnauthorizedError extends DomainError { constructor(m = 'No autenticado') { super(m, 401); } }
export class ForbiddenError extends DomainError { constructor(m = 'No tenés permiso para esta operación') { super(m, 403); } }
export class NotFoundError extends DomainError { constructor(m = 'No encontrado') { super(m, 404); } }
export class ConflictError extends DomainError { constructor(m: string) { super(m, 409); } }
export class UnprocessableError extends DomainError { constructor(m: string) { super(m, 422); } }
export class ServiceUnavailableError extends DomainError { constructor(m = 'Servicio no disponible') { super(m, 503); } }

import type { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import type { EventResult } from './event.types';
import type { User } from '../auth/user.types';

// Interfaz: oculta la tecnología de entrega en tiempo real.
// La fuente de verdad es la base de datos; la entrega es un mecanismo adicional.
export interface IEventPublisher {
  publish(sessionId: string, notification: EventResult): void;
}

export class NullEventPublisher implements IEventPublisher {
  publish() {}
}

export interface SocketSecurity {
  authenticate(token: string): Promise<User | null>;
  canJoin(user: User, sessionId: string): Promise<boolean>;
}

// Entrega en tiempo real con Socket.IO: una sala por sesión ("session:{id}").
export class SocketEventPublisher implements IEventPublisher {
  private readonly io: Server;

  constructor(httpServer: HttpServer, private readonly security: SocketSecurity, corsOrigin: string = '*') {
    this.io = new Server(httpServer, { cors: { origin: corsOrigin } });
    this.io.use((socket, next) => this.authenticateHandshake(socket, next));
    this.io.on('connection', (socket) => {
      socket.on('session:join', (sessionId: string, ack?: (r: { ok: boolean; error?: string }) => void) => this.joinRoom(socket, sessionId, ack));
      socket.on('session:leave', (sessionId: string) => socket.leave(SocketEventPublisher.room(sessionId)));
    });
  }

  static room(sessionId: string) {
    return `session:${sessionId}`;
  }

  publish(sessionId: string, notification: EventResult) {
    this.io.to(SocketEventPublisher.room(sessionId)).emit('session:event', notification);
  }

  close() {
    return this.io.close();
  }

  private async authenticateHandshake(socket: Socket, next: (err?: Error) => void) {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      const user = token ? await this.security.authenticate(token) : null;
      if (!user) return next(new Error('No autenticado'));
      socket.data.user = user;
      next();
    } catch {
      next(new Error('No autenticado'));
    }
  }

  private async joinRoom(socket: Socket, sessionId: string, ack?: (r: { ok: boolean; error?: string }) => void) {
    try {
      const user = socket.data.user as User;
      if (!(await this.security.canJoin(user, sessionId))) return ack?.({ ok: false, error: 'No sos miembro de la campaña' });
      await socket.join(SocketEventPublisher.room(sessionId));
      ack?.({ ok: true });
    } catch {
      ack?.({ ok: false, error: 'No se pudo unir a la sesión' });
    }
  }
}

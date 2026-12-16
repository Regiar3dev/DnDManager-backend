import { Request, Response } from 'express';
import type { SessionEventService } from './event.service';
import type { EventType } from './event.types';
import { param } from '../../shared/http';

export class SessionEventController {
  constructor(private readonly service: SessionEventService) {}

  register = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.registerEvent(param(req, 'sessionId'), req.body));
  };

  list = async (req: Request, res: Response) => {
    const type = typeof req.query.type === 'string' ? (req.query.type as EventType) : undefined;
    res.status(200).json(await this.service.getEventsBySession(param(req, 'sessionId'), type));
  };
}

import { Request, Response } from 'express';
import type { SessionLogService } from './session-log.service';
import type { LogType } from './session-log.types';
import { param } from '../../shared/http';

export class SessionLogController {
  constructor(private readonly service: SessionLogService) {}

  create = async (req: Request, res: Response) => {
    const { type, message, characterIds } = req.body;
    res.status(201).json(await this.service.addSessionLog(param(req, 'sessionId'), type, message, characterIds ?? []));
  };
  list = async (req: Request, res: Response) => {
    const type = typeof req.query.type === 'string' ? (req.query.type as LogType) : undefined;
    res.status(200).json(await this.service.getSessionLogs(param(req, 'sessionId'), type));
  };
}

import { Request, Response } from 'express';
import type { NpcDialogueService } from './npc-dialogue.service';
import { DialogueFailureSwitch } from './DialogueFailureSwitch';
import { param } from '../../shared/http';

export class NpcDialogueController {
  constructor(private readonly service: NpcDialogueService) {}

  generate = async (req: Request, res: Response) => {
    res.status(200).json({ text: await this.service.generateDialogue(param(req, 'sessionId'), req.body) });
  };
  save = async (req: Request, res: Response) => {
    const { text, ...params } = req.body;
    res.status(201).json(await this.service.saveToLog(param(req, 'sessionId'), text, params));
  };
  list = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.getSavedDialogues(param(req, 'sessionId')));
  };

  // Solo para la demo: simula la caída del servicio de IA.
  getFailureSwitch = (_req: Request, res: Response) => {
    res.json({ enabled: DialogueFailureSwitch.get() });
  };
  setFailureSwitch = (req: Request, res: Response) => {
    DialogueFailureSwitch.set(Boolean(req.body.enabled));
    res.json({ enabled: DialogueFailureSwitch.get() });
  };
}

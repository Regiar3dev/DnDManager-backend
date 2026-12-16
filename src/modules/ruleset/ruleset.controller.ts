import { Request, Response } from 'express';
import type { RuleSetService } from './ruleset.service';
import type { TargetType } from './ruleset.types';
import { DomainError } from '../../shared/errors';
import { param } from '../../shared/http';

const TYPES: TargetType[] = ['item', 'spell', 'weapon', 'category'];

export class RuleSetController {
  constructor(private readonly service: RuleSetService) {}

  listSystems = async (_req: Request, res: Response) => res.status(200).json(await this.service.listRuleSystems());

  effective = async (req: Request, res: Response) => {
    const type = (typeof req.query.type === 'string' ? req.query.type : 'item') as TargetType;
    if (!TYPES.includes(type)) throw new DomainError('Tipo de regla inválido');
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    res.status(200).json(await this.service.getEffectiveRuleSet(param(req, 'campaignId'), type, query));
  };

  entry = async (req: Request, res: Response) => {
    const type = param(req, 'type') as TargetType;
    if (!TYPES.includes(type)) throw new DomainError('Tipo de regla inválido');
    res.status(200).json(await this.service.getEffectiveEntry(param(req, 'campaignId'), type, param(req, 'key')));
  };

  overrides = async (req: Request, res: Response) => res.status(200).json(await this.service.getOverrides(param(req, 'campaignId')));

  createOverride = async (req: Request, res: Response) =>
    res.status(201).json(await this.service.createOverride(param(req, 'campaignId'), req.body));

  removeOverride = async (req: Request, res: Response) => {
    await this.service.removeOverride(param(req, 'campaignId'), param(req, 'overrideId'));
    res.status(200).json({ message: 'Override eliminado' });
  };
}

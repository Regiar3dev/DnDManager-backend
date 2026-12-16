import { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ICampaignRepository } from '../../modules/campaign/campaign.repository';
import type { CampaignRole } from '../../modules/campaign/campaign.types';
import { ForbiddenError, NotFoundError } from '../errors';

// Resuelve la campaña (directa o a partir de la sesión) y valida el rol del usuario.
export interface CampaignAccess {
  requireRole(role: CampaignRole): RequestHandler;
  requireMember: RequestHandler;
}

export function createCampaignAccess(
  campaigns: ICampaignRepository,
  sessions: { findById(id: string): Promise<{ campaign: string } | null> }
): CampaignAccess {
  async function resolveRole(req: Request): Promise<CampaignRole> {
    let campaignId = req.params.campaignId;
    if (!campaignId && req.params.sessionId) {
      const session = await sessions.findById(req.params.sessionId);
      if (!session) throw new NotFoundError('La sesión no existe');
      campaignId = session.campaign;
    }
    if (!campaignId) throw new NotFoundError('La campaña no existe');
    const campaign = await campaigns.findById(campaignId);
    if (!campaign) throw new NotFoundError('La campaña no existe');
    const userId = req.user!._id;
    if (campaign.DM === userId) return 'DM';
    if (campaign.players.includes(userId)) return 'Player';
    throw new ForbiddenError('No sos miembro de esta campaña');
  }

  return {
    requireRole: (role) => async (req: Request, _res: Response, next: NextFunction) => {
      const actual = await resolveRole(req);
      if (actual !== role) throw new ForbiddenError(`Se requiere el rol ${role === 'DM' ? 'de DM' : 'de Jugador'}`);
      next();
    },
    requireMember: async (req: Request, _res: Response, next: NextFunction) => {
      await resolveRole(req);
      next();
    },
  };
}

// Middleware para validar el rol de un usuario en una campaña

import { Request, Response, NextFunction } from 'express';
import { Campaign } from '../models/Campaign.model';
import { Session } from '../models/Session.model';
import UserService from '../services/User.service';
import { Types } from 'mongoose';
import CampaignService from '../services/Campaign.service';

export const requireCampaignRole = (role: string) => async (req: Request, res: Response, next: NextFunction) => {
    
    const user = req.user;
    const userId = user?._id.toString();

    let { campaignId } = req.params;
    const { sessionId } = req.params;

    if (!campaignId) {
        campaignId = '';
    }
 
    try {
        if ((!campaignId || campaignId === '') && sessionId ) { // Obtener campaignId desde sessionId si no se proporciona (para endpoints de sesión)
            const session = await Session.findById(sessionId);
            
            if (!session) {
                return res.status(404).json({ error: 'Session not found' });
            }
            
            campaignId = session.campaign.toString();
        }
        
        const campaign = await CampaignService.getCampaignById(campaignId);

        if (!campaign) {
            return res.status(404).json({ error: 'Campaign not found' });
        }
        
       const userRole = campaign.DM.toString() === (userId)
       ? 'DM' : campaign.players.some(playerId => playerId.toString() === userId)
       ? 'Player' : null;

        if (!userRole || userRole === null) {
            return res.status(403).json({ error: 'Forbidden: Not a member of the campaign' });
        }

        if (userRole !== role) {
            return res.status(403).json({ error: 'Forbidden: Insufficient role' });
        }

        next();

    } catch (error) {
        console.error('Error checking campaign role:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

export const requireCampaignMember = async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id.toString();
    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const campaign = await CampaignService.getCampaignById(session.campaign.toString());
    const isMember = campaign && (campaign.DM.toString() === userId || campaign.players.some(p => p.toString() === userId));
    if (!isMember) return res.status(403).json({ error: 'Forbidden: Not a member of the campaign' });
    next();
};

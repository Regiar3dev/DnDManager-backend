import { Campaign } from '../models';
import { Session } from '../models/Session.model';
import { SessionRuleError } from './SessionPlanning.service';

export interface createSessionData {
    campaign: string;
    sessionNumber?: number;
    title: string;
    description?: string;
    startDate?: Date;
    coverPhoto?: string;
    notesDM?: string;
    notesPlayers?: string;
    participants?: string[];
    events?: string[];
    endDate?: Date;
}

export default class SessionService {
    static async createSession(data: createSessionData) {

        const ExistingCampaign = await Campaign.findById(data.campaign);
        if (!ExistingCampaign) {
            throw new Error('Campaign not found');
        }
        
        const lastSession = await Session.findOne({ campaign: data.campaign })
            .sort({ sessionNumber: -1 })
            .select('sessionNumber');

        const nextSessionNumber = lastSession ? lastSession.sessionNumber + 1 : 1;

        const session = new Session({
            ...data,
            campaign: ExistingCampaign._id,
            sessionNumber: nextSessionNumber,
            status: 'planned',
        });

        await session.save();

        await Campaign.findByIdAndUpdate(data.campaign, {
            $push: { sessions: session._id }
        });

        return session;
    }

    static async getSessionsByCampaign(campaignId: string) {
        return Session.find({ campaign: campaignId });
    }

    static async joinSession(sessionId: string, userId: string) {
        return Session.findByIdAndUpdate(
            sessionId,
            { $addToSet: { participants: userId } },
            { new: true }
        );
    }

    static async leaveSession(sessionId: string, userId: string) {
        return Session.findByIdAndUpdate(
            sessionId,
            { $pull: { participants: userId } },
            { new: true }
        );
    }

    static async getSessionById(sessionId: string) {
        const session = await Session.findById(sessionId);
        return session;
    }

    private static async transition(sessionId: string, allowed: string[], apply: (s: any) => void) {
        const session = await Session.findById(sessionId);
        if (!session) return null;
        if (!allowed.includes(session.status)) {
            throw new SessionRuleError(`Transición no permitida desde el estado "${session.status}"`);
        }
        apply(session);
        await session.save();
        return session;
    }

    static async startSession(sessionId: string) {
        return this.transition(sessionId, ['planned'], (session) => {
            const now = new Date();
            const sameDay = session.startDate && session.startDate.toDateString() === now.toDateString();
            if (!sameDay) session.startDate = now;
            session.status = 'ongoing';
        });
    }

    static async pauseSession(sessionId: string) {
        return this.transition(sessionId, ['ongoing'], (session) => { session.status = 'paused'; });
    }

    static async resumeSession(sessionId: string) {
        return this.transition(sessionId, ['paused'], (session) => { session.status = 'ongoing'; });
    }

    static async endSession(sessionId: string) {
        return this.transition(sessionId, ['ongoing', 'paused'], (session) => {
            session.status = 'completed';
            session.endDate = new Date();
        });
    }

    static async addNoteToSession(sessionId: string, note: string, forDM: boolean) {
        const updateField = forDM ? 'notesDM' : 'notesPlayers';
        return Session.findByIdAndUpdate(
            sessionId,
            { [updateField]: note },
            { new: true }
        );
    }

}
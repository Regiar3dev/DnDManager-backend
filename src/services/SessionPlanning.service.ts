import { Types } from 'mongoose';
import { Session } from '../models/Session.model';
import type { VoteValue } from '../models/Session.model';
import DateSuggestionPolicy from './DateSuggestionPolicy';

export class SessionRuleError extends Error {
    constructor(message: string, public status = 409) {
        super(message);
    }
}

export default class SessionPlanningService {
    private static async load(sessionId: string) {
        const session = await Session.findById(sessionId);
        if (!session) throw new SessionRuleError('Session not found', 404);
        return session;
    }

    static async getProposals(sessionId: string) {
        const session = await Session.findById(sessionId).populate('dateProposals.votes.user', 'displayName');
        if (!session) throw new SessionRuleError('Session not found', 404);

        const proposals = session.dateProposals.map(p => {
            const votes = p.votes.map(v => {
                const user = v.user as any;
                return { user: { _id: user._id, displayName: user.displayName }, vote: v.vote };
            });
            return { _id: p._id, date: p.date, votes, ...DateSuggestionPolicy.tally(votes) };
        });

        const suggestedId = session.dateConfirmed
            ? null
            : DateSuggestionPolicy.suggest(proposals.map(p => ({ id: p._id.toString(), votes: p.votes })));

        return { confirmed: session.dateConfirmed, startDate: session.startDate ?? null, suggestedId, proposals };
    }

    static async addProposal(sessionId: string, date: Date) {
        const session = await this.load(sessionId);
        if (session.dateConfirmed) throw new SessionRuleError('La fecha ya fue confirmada');
        if (session.status === 'completed') throw new SessionRuleError('La sesión ya finalizó');
        session.dateProposals.push({ date, votes: [] } as any);
        await session.save();
        return this.getProposals(sessionId);
    }

    static async removeProposal(sessionId: string, proposalId: string) {
        const session = await this.load(sessionId);
        if (session.dateConfirmed) throw new SessionRuleError('La fecha ya fue confirmada');
        const before = session.dateProposals.length;
        session.dateProposals = session.dateProposals.filter(p => p._id.toString() !== proposalId) as any;
        if (session.dateProposals.length === before) throw new SessionRuleError('Proposal not found', 404);
        await session.save();
        return this.getProposals(sessionId);
    }

    static async vote(sessionId: string, proposalId: string, userId: string, vote: VoteValue) {
        const session = await this.load(sessionId);
        if (session.dateConfirmed) throw new SessionRuleError('La votación está cerrada: la fecha ya fue confirmada');
        const proposal = session.dateProposals.find(p => p._id.toString() === proposalId);
        if (!proposal) throw new SessionRuleError('Proposal not found', 404);

        const existing = proposal.votes.find(v => v.user.toString() === userId);
        if (existing) existing.vote = vote;
        else proposal.votes.push({ user: new Types.ObjectId(userId), vote });

        await session.save();
        return this.getProposals(sessionId);
    }

    static async confirmDate(sessionId: string, proposalId: string) {
        const session = await this.load(sessionId);
        if (session.dateConfirmed) throw new SessionRuleError('La fecha ya fue confirmada');
        const proposal = session.dateProposals.find(p => p._id.toString() === proposalId);
        if (!proposal) throw new SessionRuleError('Proposal not found', 404);

        session.startDate = proposal.date;
        session.dateConfirmed = true;
        await session.save();
        return session;
    }

    static async reschedule(sessionId: string, date: Date) {
        const session = await this.load(sessionId);
        if (session.status !== 'planned' && session.status !== 'paused') {
            throw new SessionRuleError('Solo se puede reprogramar una sesión planificada o pausada');
        }
        session.startDate = date;
        await session.save();
        return session;
    }

    static async carryNotes(sessionId: string, dm: boolean, players: boolean) {
        const session = await this.load(sessionId);
        const previous = await Session.findOne({
            campaign: session.campaign,
            sessionNumber: { $lt: session.sessionNumber },
        }).sort({ sessionNumber: -1 });
        if (!previous) throw new SessionRuleError('No hay una sesión anterior', 404);

        const append = (current: string, extra: string) =>
            extra.trim() ? (current.trim() ? `${current}\n\n${extra}` : extra) : current;

        if (dm) session.notesDM = append(session.notesDM, previous.notesDM);
        if (players) session.notesPlayers = append(session.notesPlayers, previous.notesPlayers);
        await session.save();
        return session;
    }
}

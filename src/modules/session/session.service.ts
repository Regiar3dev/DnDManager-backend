import type { ISessionRepository } from './session.repository';
import type { ICampaignRepository } from '../campaign/campaign.repository';
import type { IUserRepository } from '../auth/user.repository';
import DateSuggestionPolicy from './dateSuggestionPolicy';
import type { CreateSessionData, ProposalsResult, Session, SessionStatus, SessionView, VoteValue } from './session.types';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors';

export class SessionService {
  constructor(
    private readonly sessions: ISessionRepository,
    private readonly campaigns: ICampaignRepository,
    private readonly users: IUserRepository
  ) {}

  // ----- Consulta -----
  createSession(campaignId: string, data: CreateSessionData) {
    return this.sessions.create(campaignId, data);
  }

  async getCampaignSessions(campaignId: string, userId: string) {
    const isDM = await this.isDM(campaignId, userId);
    const sessions = await this.sessions.findByCampaign(campaignId);
    return sessions.map((s) => this.viewFor(s, isDM));
  }

  async getSessionView(sessionId: string, userId: string): Promise<SessionView> {
    const session = await this.require(sessionId);
    return this.viewFor(session, await this.isDM(session.campaign, userId));
  }

  // ----- Ciclo de vida -----
  startSession(sessionId: string) {
    return this.transition(sessionId, ['planned'], (session) => {
      const now = new Date();
      const sameDay = session.startDate && this.isSameDay(new Date(session.startDate), now);
      return { status: 'ongoing' as SessionStatus, ...(sameDay ? {} : { startDate: now.toISOString() }) };
    });
  }

  pauseSession(sessionId: string) {
    return this.transition(sessionId, ['ongoing'], () => ({ status: 'paused' as SessionStatus }));
  }

  resumeSession(sessionId: string) {
    return this.transition(sessionId, ['paused'], () => ({ status: 'ongoing' as SessionStatus }));
  }

  endSession(sessionId: string) {
    return this.transition(sessionId, ['ongoing', 'paused'], () => ({ status: 'completed' as SessionStatus, endDate: new Date().toISOString() }));
  }

  async rescheduleSession(sessionId: string, date: Date) {
    const session = await this.require(sessionId);
    if (session.status !== 'planned' && session.status !== 'paused') {
      throw new ConflictError('Solo se puede reprogramar una sesión planificada o pausada');
    }
    return (await this.sessions.update(sessionId, { startDate: date.toISOString() }))!;
  }

  async joinSession(sessionId: string, userId: string) {
    await this.require(sessionId);
    return (await this.sessions.addParticipant(sessionId, userId))!;
  }

  async leaveSession(sessionId: string, userId: string) {
    await this.require(sessionId);
    return (await this.sessions.removeParticipant(sessionId, userId))!;
  }

  // ----- Notas -----
  async updateNotes(sessionId: string, note: string, forDM: boolean) {
    await this.require(sessionId);
    return (await this.sessions.update(sessionId, forDM ? { notesDM: note } : { notesPlayers: note }))!;
  }

  // Copia por agregado, sin vínculo posterior entre las sesiones.
  async transferNotes(sessionId: string, dm: boolean, players: boolean) {
    const session = await this.require(sessionId);
    const previous = await this.sessions.findPrevious(session.campaign, session.sessionNumber);
    if (!previous) throw new NotFoundError('No hay una sesión anterior');
    const append = (current: string, extra: string) => (extra.trim() ? (current.trim() ? `${current}\n\n${extra}` : extra) : current);
    return (await this.sessions.update(sessionId, {
      ...(dm ? { notesDM: append(session.notesDM, previous.notesDM) } : {}),
      ...(players ? { notesPlayers: append(session.notesPlayers, previous.notesPlayers) } : {}),
    }))!;
  }

  // ----- Planificación de fechas -----
  async addDateProposal(sessionId: string, date: Date) {
    const session = await this.require(sessionId);
    if (session.dateConfirmed) throw new ConflictError('La fecha ya fue confirmada');
    if (session.status === 'completed') throw new ConflictError('La sesión ya finalizó');
    await this.sessions.addProposal(sessionId, date);
    return this.getDateProposals(sessionId);
  }

  async removeDateProposal(sessionId: string, proposalId: string) {
    const session = await this.require(sessionId);
    if (session.dateConfirmed) throw new ConflictError('La fecha ya fue confirmada');
    if (!session.dateProposals.some((p) => p._id === proposalId)) throw new NotFoundError('La propuesta no existe');
    await this.sessions.deleteProposal(sessionId, proposalId);
    return this.getDateProposals(sessionId);
  }

  async voteDateProposal(sessionId: string, proposalId: string, userId: string, vote: VoteValue) {
    const session = await this.require(sessionId);
    if (session.dateConfirmed) throw new ConflictError('La votación está cerrada: la fecha ya fue confirmada');
    if (!session.dateProposals.some((p) => p._id === proposalId)) throw new NotFoundError('La propuesta no existe');
    await this.sessions.upsertVote(sessionId, proposalId, userId, vote);
    return this.getDateProposals(sessionId);
  }

  async getDateProposals(sessionId: string): Promise<ProposalsResult> {
    const session = await this.require(sessionId);
    const voterIds = [...new Set(session.dateProposals.flatMap((p) => p.votes.map((v) => v.user)))];
    const voters = voterIds.length ? await this.users.findByIds(voterIds) : [];
    const nameOf = (id: string) => voters.find((u) => u._id === id)?.displayName ?? '—';

    const proposals = session.dateProposals.map((p) => {
      const votes = p.votes.map((v) => ({ user: { _id: v.user, displayName: nameOf(v.user) }, vote: v.vote }));
      return { _id: p._id, date: p.date, votes, ...DateSuggestionPolicy.tally(votes) };
    });
    const suggestedId = session.dateConfirmed ? null : DateSuggestionPolicy.suggest(proposals.map((p) => ({ id: p._id, votes: p.votes })));
    return { confirmed: session.dateConfirmed, startDate: session.startDate ?? null, suggestedId, proposals };
  }

  async confirmDate(sessionId: string, proposalId: string) {
    const session = await this.require(sessionId);
    if (session.dateConfirmed) throw new ConflictError('La fecha ya fue confirmada');
    const proposal = session.dateProposals.find((p) => p._id === proposalId);
    if (!proposal) throw new NotFoundError('La propuesta no existe');
    return (await this.sessions.update(sessionId, { startDate: proposal.date, dateConfirmed: true }))!;
  }

  // ----- Internos -----
  private async transition(sessionId: string, allowed: SessionStatus[], change: (s: Session) => Partial<Session>) {
    const session = await this.require(sessionId);
    if (!allowed.includes(session.status)) {
      throw new ConflictError(`Transición no permitida desde el estado "${session.status}"`);
    }
    return (await this.sessions.update(sessionId, change(session)))!;
  }

  private async require(sessionId: string) {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new NotFoundError('La sesión no existe');
    return session;
  }

  private async isDM(campaignId: string, userId: string) {
    const campaign = await this.campaigns.findById(campaignId);
    if (!campaign) throw new NotFoundError('La campaña no existe');
    if (campaign.DM === userId) return true;
    if (campaign.players.includes(userId)) return false;
    throw new ForbiddenError('No sos miembro de esta campaña');
  }

  private viewFor(session: Session, isDM: boolean): SessionView {
    if (isDM) return session;
    const { notesDM: _private, ...publicView } = session;
    return publicView;
  }

  private isSameDay(a: Date, b: Date) {
    return a.toDateString() === b.toDateString();
  }
}

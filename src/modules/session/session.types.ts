export type SessionStatus = 'planned' | 'ongoing' | 'paused' | 'completed';
export type VoteValue = 'yes' | 'no' | 'maybe';

export interface DateVote {
  user: string;
  vote: VoteValue;
}

export interface DateProposal {
  _id: string;
  date: string;
  votes: DateVote[];
}

export interface Session {
  _id: string;
  campaign: string;
  sessionNumber: number;
  title: string;
  description: string;
  status: SessionStatus;
  coverPhoto: string;
  startDate?: string;
  endDate?: string;
  notesDM: string;
  notesPlayers: string;
  participants: string[];
  dateProposals: DateProposal[];
  dateConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SessionView = Omit<Session, 'notesDM'> & { notesDM?: string };

export interface CreateSessionData {
  title: string;
  description?: string;
  coverPhoto?: string;
  notesDM?: string;
  notesPlayers?: string;
  startDate?: string;
}

export interface ProposalsResult {
  confirmed: boolean;
  startDate: string | null;
  suggestedId: string | null;
  proposals: Array<{
    _id: string;
    date: string;
    votes: Array<{ user: { _id: string; displayName: string }; vote: VoteValue }>;
    yes: number;
    no: number;
    maybe: number;
  }>;
}

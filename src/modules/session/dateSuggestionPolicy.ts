export type Vote = 'yes' | 'no' | 'maybe';

export interface VotedProposal {
  id: string;
  votes: { vote: Vote }[];
}

export interface Tally {
  yes: number;
  no: number;
  maybe: number;
}

export default class DateSuggestionPolicy {
  static tally(votes: { vote: Vote }[]): Tally {
    return {
      yes: votes.filter(v => v.vote === 'yes').length,
      no: votes.filter(v => v.vote === 'no').length,
      maybe: votes.filter(v => v.vote === 'maybe').length,
    };
  }

  // Más votos "sí"; ante empate, menos votos "no"; si el empate persiste, no se sugiere ninguna.
  static suggest(proposals: VotedProposal[]): string | null {
    const withVotes = proposals
      .map(p => ({ id: p.id, ...this.tally(p.votes) }))
      .filter(p => p.yes > 0 || p.no > 0 || p.maybe > 0);
    if (withVotes.length === 0) return null;

    const sorted = [...withVotes].sort((a, b) => b.yes - a.yes || a.no - b.no);
    const best = sorted[0]!;
    const second = sorted[1];
    if (second && second.yes === best.yes && second.no === best.no) return null;
    return best.id;
  }
}

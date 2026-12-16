import { describe, expect, it } from 'vitest';
import DateSuggestionPolicy from './dateSuggestionPolicy';

const votes = (...v: Array<'yes' | 'no' | 'maybe'>) => v.map((vote) => ({ vote }));

describe('DateSuggestionPolicy.suggest', () => {
  it('sugiere la fecha con más votos "sí"', () => {
    expect(DateSuggestionPolicy.suggest([{ id: 'a', votes: votes('yes') }, { id: 'b', votes: votes('yes', 'yes') }])).toBe('b');
  });
  it('ante un empate de "sí" elige la de menos "no"', () => {
    expect(DateSuggestionPolicy.suggest([{ id: 'a', votes: votes('yes', 'no') }, { id: 'b', votes: votes('yes') }])).toBe('b');
  });
  it('si el empate persiste no sugiere ninguna', () => {
    expect(DateSuggestionPolicy.suggest([{ id: 'a', votes: votes('yes') }, { id: 'b', votes: votes('yes') }])).toBeNull();
  });
  it('sin votos no sugiere ninguna', () => {
    expect(DateSuggestionPolicy.suggest([{ id: 'a', votes: [] }])).toBeNull();
  });
});

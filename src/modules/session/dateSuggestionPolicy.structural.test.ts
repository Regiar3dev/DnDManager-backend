import { describe, expect, it } from 'vitest';
import DateSuggestionPolicy, { type Vote } from './dateSuggestionPolicy';

const p = (id: string, ...v: Vote[]) => ({ id, votes: v.map((vote) => ({ vote })) });

// Unidad: DateSuggestionPolicy.suggest. Criterio: cobertura de ramas (100 %).
// Decisiones: D1 (¿ninguna propuesta tiene votos?), D2 (¿hay segunda y empata en "sí" y en "no" con la primera?).
describe('DateSuggestionPolicy.suggest (testing estructural)', () => {
  it('TEST-DSP-01 normal: gana la propuesta con más votos "sí"', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes'), p('b', 'yes', 'yes')])).toBe('b');
  });
  it('TEST-DSP-02 normal: ante empate de "sí" gana la de menos "no"', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'no'), p('b', 'yes')])).toBe('b');
  });
  it('TEST-DSP-03 límite: una única propuesta con votos se sugiere (D2 falso por falta de segunda)', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'maybe')])).toBe('a');
  });
  it('TEST-DSP-04 límite: empate total en "sí" y "no" no sugiere ninguna (D2 verdadero)', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'no'), p('b', 'yes', 'no')])).toBeNull();
  });
  it('TEST-DSP-05 límite: igual cantidad de "sí" pero distinta de "no" no es empate (D2 falso por "no")', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'no'), p('b', 'yes', 'no', 'no')])).toBe('a');
  });
  it('TEST-DSP-06 límite: distinta cantidad de "sí" no es empate (D2 falso por "sí")', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'yes'), p('b', 'yes')])).toBe('a');
  });
  it('TEST-DSP-07 falla: lista vacía no sugiere ninguna (D1 verdadero)', () => {
    expect(DateSuggestionPolicy.suggest([])).toBeNull();
  });
  it('TEST-DSP-08 falla: propuestas sin ningún voto no sugieren ninguna', () => {
    expect(DateSuggestionPolicy.suggest([p('a'), p('b')])).toBeNull();
  });
  it('TEST-DSP-09 las propuestas sin votos se ignoran frente a las que sí los tienen', () => {
    expect(DateSuggestionPolicy.suggest([p('a'), p('b', 'no')])).toBe('b');
  });
});

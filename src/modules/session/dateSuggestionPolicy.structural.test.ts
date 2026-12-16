import { describe, expect, it } from 'vitest';
import DateSuggestionPolicy, { type Vote } from './dateSuggestionPolicy';

const p = (id: string, ...v: Vote[]) => ({ id, votes: v.map((vote) => ({ vote })) });

// Unidad: DateSuggestionPolicy.suggest. Criterio: cobertura de ramas (100 %).
// Decisiones: D1 (¿ninguna propuesta con votos?), D2 (¿existe la segunda?), D3 (¿empata en "sí"?), D4 (¿empata en "no"?).
describe('DateSuggestionPolicy.suggest (testing estructural)', () => {
  it('TEST-DSP-01 normal: gana la propuesta con más votos "sí"', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes'), p('b', 'yes', 'yes')])).toBe('b');
  });
  it('TEST-DSP-02 normal: ante empate de "sí" gana la de menos "no"', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'no'), p('b', 'yes')])).toBe('b');
  });
  it('TEST-DSP-03 límite: una única propuesta con votos se sugiere (D2 falso)', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'maybe')])).toBe('a');
  });
  it('TEST-DSP-04 límite: empate total en "sí" y "no" no sugiere ninguna (D2, D3 y D4 verdaderos)', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'no'), p('b', 'yes', 'no')])).toBeNull();
  });
  it('TEST-DSP-05 límite: igual cantidad de "sí" pero distinta de "no" no es empate (D4 falso)', () => {
    expect(DateSuggestionPolicy.suggest([p('a', 'yes', 'no'), p('b', 'yes', 'no', 'no')])).toBe('a');
  });
  it('TEST-DSP-06 límite: distinta cantidad de "sí" no es empate (D3 falso)', () => {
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

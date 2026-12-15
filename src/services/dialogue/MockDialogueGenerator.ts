import { DialogueFailureSwitch } from './DialogueFailureSwitch';
import { DialogueContext, DialogueServiceError, IDialogueGenerator, NpcParams } from './IDialogueGenerator';

const OPENINGS: Record<string, string[]> = {
  furioso: ['¡Basta de rodeos!', '¡No toleraré otra palabra más!'],
  asustado: ['P-por favor... no quiero problemas.', 'Shhh... ¿escucharon eso?'],
  amable: ['¡Bienvenidos, viajeros!', 'Qué alegría verlos por aquí.'],
  sospechoso: ['Hmm... ustedes no son de por aquí.', 'No hago preguntas, pero tampoco confío.'],
  triste: ['Ya nada es como antes...', 'Perdonen mi aspecto; han sido días difíciles.'],
  borracho: ['*hic* ¡Amigos míos!', 'Otra ronda, y les cuento un secreto.'],
};

const FLAVOR: Record<string, string> = {
  elfo: 'con un acento melodioso y pausado',
  enano: 'con voz grave y golpeando la mesa',
  humano: 'con tono directo y práctico',
  mediano: 'con una sonrisa traviesa',
  orco: 'con voz áspera y frases cortas',
  tiefling: 'con una media sonrisa enigmática',
};

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)]!;

export default class MockDialogueGenerator implements IDialogueGenerator {
  async generate(_context: DialogueContext, { race, npcClass, state, idea }: NpcParams): Promise<string> {
    if (DialogueFailureSwitch.get()) throw new DialogueServiceError();

    await new Promise(resolve => setTimeout(resolve, 1200));

    const opening = pick(OPENINGS[state.toLowerCase()] ?? ['Ejem... sí, díganme.']);
    const flavor = FLAVOR[race.toLowerCase()] ?? 'con calma';
    return `${opening} (${race.toLowerCase()} ${npcClass.toLowerCase()}, ${flavor}) ` +
      `"${idea.trim()}... y eso es todo lo que sé. Si quieren más, tendrán que ganárselo."`;
  }
}

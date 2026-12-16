import type { IDialogueGenerator } from './IDialogueGenerator';
import LlmDialogueGenerator from './LlmDialogueGenerator';
import MockDialogueGenerator from './MockDialogueGenerator';

export function createDialogueGenerator(): IDialogueGenerator {
  return process.env.DIALOGUE_PROVIDER === 'llm' ? new LlmDialogueGenerator() : new MockDialogueGenerator();
}

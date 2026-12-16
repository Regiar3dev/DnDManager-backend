import { ServiceUnavailableError } from '../../shared/errors';

export interface NpcParams {
  race: string;
  npcClass: string;
  state: string;
  idea: string;
}

export interface DialogueContext {
  campaignName: string;
  ruleSystem: string;
  sessionSummary: string;
}

// Interfaz: oculta el protocolo y la ubicación del servicio de diálogo (su secreto).
export interface IDialogueGenerator {
  generate(context: DialogueContext, params: NpcParams): Promise<string>;
}

export class DialogueServiceError extends ServiceUnavailableError {
  constructor(message = 'Servicio no disponible') {
    super(message);
  }
}

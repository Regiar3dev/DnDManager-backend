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

export interface IDialogueGenerator {
  generate(context: DialogueContext, params: NpcParams): Promise<string>;
}

export class DialogueServiceError extends Error {
  constructor(message = 'Servicio no disponible') {
    super(message);
  }
}

export interface NpcParams {
  race: string;
  npcClass: string;
  state: string;
  idea: string;
  campaignName?: string;
}

export interface IDialogueGenerator {
  generate(params: NpcParams): Promise<string>;
}

export class DialogueServiceError extends Error {
  constructor(message = 'Servicio no disponible') {
    super(message);
  }
}

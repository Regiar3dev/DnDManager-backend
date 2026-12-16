import axios from 'axios';
import { DialogueFailureSwitch } from './DialogueFailureSwitch';
import { DialogueContext, DialogueServiceError, IDialogueGenerator, NpcParams } from './IDialogueGenerator';

// Cliente para cualquier servicio compatible con la API de OpenAI
// (Groq con plan gratuito, OpenRouter con modelos ":free", Ollama local, etc.).
export default class LlmDialogueGenerator implements IDialogueGenerator {
  async generate({ campaignName, ruleSystem, sessionSummary }: DialogueContext, { race, npcClass, state, idea }: NpcParams): Promise<string> {
    if (DialogueFailureSwitch.get()) throw new DialogueServiceError();

    const url = process.env.LLM_API_URL;
    const model = process.env.LLM_MODEL;
    if (!url || !model) throw new DialogueServiceError();

    try {
      const res = await axios.post(
        `${url.replace(/\/$/, '')}/chat/completions`,
        {
          model,
          temperature: 0.8,
          max_tokens: 200,
          messages: [
            {
              role: 'system',
              content:
                'Eres un narrador de Dungeons & Dragons. Escribe en español, en primera persona, ' +
                'solo lo que dice el NPC (2 a 4 oraciones), sin explicaciones ni comillas.',
            },
            {
              role: 'user',
              content:
                `Campaña: ${campaignName} (sistema: ${ruleSystem}). Escena: ${sessionSummary}. ` +
                `NPC: ${race}, ${npcClass}, estado emocional: ${state}. Idea del diálogo: ${idea}.`,
            },
          ],
        },
        {
          headers: process.env.LLM_API_KEY ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` } : {},
          timeout: 20000,
        }
      );
      const text = res.data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new DialogueServiceError();
      return text;
    } catch (error) {
      if (error instanceof DialogueServiceError) throw error;
      console.error('Error en el servicio de IA:', (error as Error).message);
      throw new DialogueServiceError();
    }
  }
}

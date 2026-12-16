import joi from 'joi';

export const NpcDialogueSchema = joi.object({
  race: joi.string().trim().required(),
  npcClass: joi.string().trim().required(),
  state: joi.string().trim().required(),
  idea: joi.string().trim().required(),
}).unknown(false);

export const SaveDialogueSchema = NpcDialogueSchema.keys({ text: joi.string().trim().required() });

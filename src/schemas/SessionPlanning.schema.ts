import joi from 'joi';

export const ProposalSchema = joi.object({ date: joi.date().iso().required() }).unknown(false);
export const VoteSchema = joi.object({ vote: joi.string().valid('yes', 'no', 'maybe').required() }).unknown(false);
export const ConfirmDateSchema = joi.object({ proposalId: joi.string().hex().length(24).required() }).unknown(false);
export const RescheduleSchema = joi.object({ date: joi.date().iso().required() }).unknown(false);
export const CarryNotesSchema = joi.object({ dm: joi.boolean().required(), players: joi.boolean().required() }).unknown(false);

export const NpcDialogueSchema = joi.object({
  race: joi.string().trim().required(),
  npcClass: joi.string().trim().required(),
  state: joi.string().trim().required(),
  idea: joi.string().trim().required(),
}).unknown(false);

export const SaveDialogueSchema = NpcDialogueSchema.keys({ text: joi.string().trim().required() });

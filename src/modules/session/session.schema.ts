import joi from 'joi';

export const CreateSessionSchema = joi.object({
  title: joi.string().trim().required().messages({ 'any.required': 'El título es obligatorio', 'string.empty': 'El título es obligatorio' }),
  description: joi.string().allow('').optional(),
  coverPhoto: joi.string().uri().allow('').optional(),
  notesDM: joi.string().allow('').optional(),
  notesPlayers: joi.string().allow('').optional(),
  startDate: joi.date().optional(),
});

export const NoteSchema = joi.object({
  note: joi.string().allow('').required(),
  forDM: joi.boolean().required(),
}).unknown(false);

export const ProposalSchema = joi.object({ date: joi.date().iso().required() }).unknown(false);
export const VoteSchema = joi.object({ vote: joi.string().valid('yes', 'no', 'maybe').required() }).unknown(false);
export const ConfirmDateSchema = joi.object({ proposalId: joi.string().hex().length(24).required() }).unknown(false);
export const RescheduleSchema = joi.object({ date: joi.date().iso().required() }).unknown(false);
export const CarryNotesSchema = joi.object({ dm: joi.boolean().required(), players: joi.boolean().required() }).unknown(false);

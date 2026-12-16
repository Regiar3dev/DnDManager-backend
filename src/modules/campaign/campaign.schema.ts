import joi from 'joi';

export const CampaignCreateSchema = joi.object({
  name: joi.string().trim().min(1).max(100).required().messages({
    'string.empty': 'El nombre de la campaña es obligatorio',
    'any.required': 'El nombre de la campaña es obligatorio',
  }),
  description: joi.string().allow('').optional(),
  ruleSystemId: joi.string().hex().length(24).optional(),
});

export const CampaignUpdateSchema = joi.object({
  name: joi.string().trim().min(1).max(100).optional(),
  description: joi.string().allow('').optional(),
});

export const JoinCampaignSchema = joi.object({
  inviteCode: joi.string().trim().required().messages({ 'any.required': 'El código de invitación es obligatorio' }),
});

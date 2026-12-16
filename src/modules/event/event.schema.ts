import joi from 'joi';

export const RegisterEventSchema = joi.object({
  type: joi.string().valid('damage', 'healing', 'xp', 'loot', 'custom').required(),
  value: joi.when('type', {
    is: joi.valid('damage', 'healing', 'xp'),
    then: joi.number().integer().min(1).required().messages({ 'any.required': 'El valor es obligatorio', 'number.min': 'El valor debe ser mayor que 0' }),
    otherwise: joi.number().optional(),
  }),
  characterIds: joi.array().items(joi.string().hex().length(24)).optional(),
  allCharacters: joi.boolean().optional(),
  payload: joi.object().optional(),
}).or('characterIds', 'allCharacters').unknown(false);

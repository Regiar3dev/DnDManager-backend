import joi from 'joi';

export const OverrideSchema = joi.object({
  targetType: joi.string().valid('item', 'spell', 'weapon', 'category').required(),
  targetKey: joi.string().trim().required(),
  overrideType: joi.string().valid('ban', 'modify_stat').required(),
  newStats: joi.when('overrideType', {
    is: 'modify_stat',
    then: joi.object().pattern(joi.string(), joi.alternatives(joi.string(), joi.number(), joi.boolean())).min(1).required(),
    otherwise: joi.forbidden(),
  }),
}).unknown(false);

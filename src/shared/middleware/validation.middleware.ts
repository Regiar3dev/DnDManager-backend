import { NextFunction, Request, Response } from 'express';
import { Schema } from 'joi';

// Valida el cuerpo de la solicitud contra un esquema Joi.
export const validate = (schema: Schema) => (req: Request, res: Response, next: NextFunction) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ message: 'Validation Error', error: error.details.map((d) => d.message).join('; '), details: error.details.map((d) => d.message) });
  }
  next();
};

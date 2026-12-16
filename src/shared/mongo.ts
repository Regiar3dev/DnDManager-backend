import { Types } from 'mongoose';

// Convierte documentos de Mongoose (ObjectId, Date, Map) en objetos planos serializables.
export function plain<T>(doc: unknown): T {
  const source = doc && typeof (doc as { toJSON?: unknown }).toJSON === 'function'
    ? (doc as { toJSON: () => unknown }).toJSON()
    : doc;
  return JSON.parse(JSON.stringify(source)) as T;
}

export const isObjectId = (value: string) => Types.ObjectId.isValid(value);

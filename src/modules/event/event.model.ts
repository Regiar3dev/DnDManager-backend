import { Schema, model } from 'mongoose';

const sessionEventSchema = new Schema(
  {
    session: { type: Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    type: { type: String, enum: ['damage', 'healing', 'xp', 'loot', 'custom'], required: true },
    value: { type: Number, default: 0 },
    payload: { type: Schema.Types.Mixed, default: {} },
    characters: [{ type: Schema.Types.ObjectId, ref: 'Character' }],
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'session_events' }
);

export const SessionEventModel = model('SessionEvent', sessionEventSchema);

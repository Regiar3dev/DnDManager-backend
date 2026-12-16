import { Schema, model } from 'mongoose';

// Jerarquía de la bitácora: SessionLogEntry <|-- GeneralEntry / CombatEntry / ActionEntry
const baseSchema = new Schema(
  {
    session: { type: Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    message: { type: String, required: true },
    characters: [{ type: Schema.Types.ObjectId, ref: 'Character' }],
    metadata: { type: Schema.Types.Mixed },
  },
  { discriminatorKey: 'type', timestamps: { createdAt: true, updatedAt: false }, collection: 'session_log_entries' }
);

export const SessionLogEntryModel = model('SessionLogEntry', baseSchema);
export const GeneralEntryModel = SessionLogEntryModel.discriminator('general', new Schema({}));
export const CombatEntryModel = SessionLogEntryModel.discriminator('combat', new Schema({}));
export const ActionEntryModel = SessionLogEntryModel.discriminator(
  'action',
  new Schema({ sourceEvent: { type: Schema.Types.ObjectId, ref: 'SessionEvent' } })
);

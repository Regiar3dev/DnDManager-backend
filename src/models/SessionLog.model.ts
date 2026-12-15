import { Schema, model, Document, Types } from 'mongoose';

export interface ISessionLog extends Document {
  session: Types.ObjectId;
  type: 'npc_dialogue';
  race: string;
  npcClass: string;
  state: string;
  idea: string;
  text: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const sessionLogSchema = new Schema<ISessionLog>(
  {
    session: { type: Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    type: { type: String, enum: ['npc_dialogue'], default: 'npc_dialogue' },
    race: { type: String, required: true },
    npcClass: { type: String, required: true },
    state: { type: String, required: true },
    idea: { type: String, default: '' },
    text: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const SessionLog = model<ISessionLog>('SessionLog', sessionLogSchema);

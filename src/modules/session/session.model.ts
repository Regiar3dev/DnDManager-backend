import { Schema, model, Document, Types } from 'mongoose';

export interface ISession extends Document {
  campaign: Types.ObjectId;
  sessionNumber: number;
  title: string;
  description: string;
  status: 'planned' | 'ongoing' | 'paused' | 'completed';
  coverPhoto: string;
  startDate: Date;
  endDate: Date;
  notesDM: string;
  notesPlayers: string;
  participants: Types.ObjectId[];
  events: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    campaign: {
      type: Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
      index: true,
    },
    sessionNumber: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['planned', 'ongoing', 'paused', 'completed'],
      default: 'planned',
    },
    coverPhoto: {
      type: String,
      default: '',
    },
    notesDM: {
      type: String,
      default: '',
    },
    notesPlayers: {
      type: String,
      default: '',
    },
    participants: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    events: [{
      type: Schema.Types.ObjectId,
      ref: 'Event',
      default: [],
    }],
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Session = model<ISession>('Session', sessionSchema);

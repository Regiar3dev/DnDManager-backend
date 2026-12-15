import { Schema, model, Document, Types } from 'mongoose';

export type VoteValue = 'yes' | 'no' | 'maybe';

export interface IDateProposal {
  _id: Types.ObjectId;
  date: Date;
  votes: { user: Types.ObjectId; vote: VoteValue }[];
}

export interface ISession extends Document {
  campaign: Types.ObjectId; // Campaña a la que pertenece la sesión
  sessionNumber: number; // Número de la sesión dentro de la campaña
  title: string;
  description: string;
  status: 'planned' | 'ongoing' | 'paused' | 'completed';
  coverPhoto: string;
  startDate?: Date;
  endDate?: Date;
  dateProposals: IDateProposal[];
  dateConfirmed: boolean;
  notesDM: string;
  notesPlayers: string;
  participants: Types.ObjectId[]; // Usuarios que participaron en la sesión
  events: Types.ObjectId[]; // Eventos ocurridos durante la sesión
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
      required: false,
    },
    dateProposals: [{
      date: { type: Date, required: true },
      votes: [{
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        vote: { type: String, enum: ['yes', 'no', 'maybe'], required: true },
        _id: false,
      }],
    }],
    dateConfirmed: {
      type: Boolean,
      default: false,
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

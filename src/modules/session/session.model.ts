import { Schema, model } from 'mongoose';

const sessionSchema = new Schema(
  {
    campaign: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
    sessionNumber: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['planned', 'ongoing', 'paused', 'completed'], default: 'planned' },
    coverPhoto: { type: String, default: '' },
    notesDM: { type: String, default: '' },
    notesPlayers: { type: String, default: '' },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    startDate: { type: Date },
    endDate: { type: Date },
    dateProposals: [
      {
        date: { type: Date, required: true },
        votes: [
          {
            user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
            vote: { type: String, enum: ['yes', 'no', 'maybe'], required: true },
            _id: false,
          },
        ],
      },
    ],
    dateConfirmed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SessionModel = model('Session', sessionSchema);

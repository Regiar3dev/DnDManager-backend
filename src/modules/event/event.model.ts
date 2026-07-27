import { Schema, model, Document, Types } from 'mongoose';

export interface IEvent extends Document {
    session: Types.ObjectId;
    type: 'damage' | 'healing' | 'xp' | 'loot' | 'custom';
    character: Types.ObjectId[];
    value: number;
    payload: object;
    createdAt: Date;
}

const eventSchema = new Schema<IEvent>({
    session: {
        type: Schema.Types.ObjectId,
        ref: 'Session',
        required: true,
    },
    type: {
        type: String,
        enum: ['damage', 'healing', 'xp', 'loot', 'custom'],
        required: true,
    },
    character: [{
        type: Schema.Types.ObjectId,
        ref: 'Character',
        required: true,
    }],
    value: {
        type: Number,
    },
    payload: {
        type: Schema.Types.Mixed,
        default: {},
    },
}, {
    timestamps: { createdAt: true, updatedAt: false },
});

export const Event = model<IEvent>('Event', eventSchema);

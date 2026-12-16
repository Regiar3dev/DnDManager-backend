import { Schema, model } from 'mongoose';

const characterSchema = new Schema(
  {
    campaign: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    class: { type: String, required: true },
    race: { type: String, required: true },
    level: { type: Number, default: 1, min: 1, max: 20 },
    xp: { type: Number, default: 0 },
    stats: {
      hp: { type: Number, required: true },
      maxHp: { type: Number, required: true },
      ac: { type: Number },
      strength: { type: Number, required: true },
      dexterity: { type: Number, required: true },
      constitution: { type: Number, required: true },
      intelligence: { type: Number, required: true },
      wisdom: { type: Number, required: true },
      charisma: { type: Number, required: true },
    },
    armorClass: { type: Number, required: true },
    skills: { type: Map, of: Number, default: new Map() },
    equipment: [String],
    background: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const CharacterModel = model('Character', characterSchema);

import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { Campaign, Character, Session, User } from './models';
import DemoAuthService from './services/DemoAuth.service';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dndManager';
const PASSWORD = 'demo1234';

async function makeUser(email: string, displayName: string) {
  return User.create({
    firebaseId: `local:${email}`,
    email,
    displayName,
    passwordHash: DemoAuthService.hashPassword(PASSWORD),
  });
}

async function main() {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();

  const dm = await makeUser('dm@demo.com', 'Manuel (DM)');
  const ana = await makeUser('ana@demo.com', 'Ana');
  const luis = await makeUser('luis@demo.com', 'Luis');

  const campaign = await Campaign.create({
    name: 'La Maldición de Strahd',
    description: 'Una campaña gótica de terror en las tierras de Barovia.',
    DM: dm._id,
    players: [ana._id, luis._id],
    inviteCode: 'DEMO2026',
  });
  await User.findByIdAndUpdate(dm._id, { DMCampaigns: [campaign._id] });
  await User.updateMany({ _id: { $in: [ana._id, luis._id] } }, { playerCampaigns: [campaign._id] });

  const lyra = await Character.create({
    campaign: campaign._id, owner: ana._id, name: 'Lyra Brisaclara', race: 'elf', class: 'wizard',
    level: 5, xp: 6500, armorClass: 12,
    stats: { hp: 24, maxHp: 31, ac: 12, strength: 8, dexterity: 14, constitution: 12, intelligence: 18, wisdom: 13, charisma: 10 },
    skills: { arcana: 7, history: 7, investigation: 7, perception: 4 },
    equipment: ['quarterstaff', 'spellbook', 'component-pouch', 'dagger'],
    background: 'Estudiosa de la Academia de Magia de Luna Plateada, llegó a Barovia siguiendo un grimorio perdido.',
    notes: 'Teme a los muertos vivientes. Debe un favor a Ireena.',
  });
  const thorin = await Character.create({
    campaign: campaign._id, owner: luis._id, name: 'Thorin Yelmoférreo', race: 'dwarf', class: 'fighter',
    level: 5, xp: 6500, armorClass: 18,
    stats: { hp: 49, maxHp: 49, ac: 18, strength: 17, dexterity: 10, constitution: 16, intelligence: 10, wisdom: 12, charisma: 8 },
    skills: { athletics: 6, intimidation: 2, perception: 4, survival: 4 },
    equipment: ['chain-mail', 'shield', 'battleaxe', 'handaxe', 'explorers-pack'],
    background: 'Soldado de un clan enano exiliado; protege al grupo con su escudo.',
    notes: 'Desconfía de la magia.',
  });
  await Campaign.findByIdAndUpdate(campaign._id, { characters: [lyra._id, thorin._id] });

  const day = 24 * 60 * 60 * 1000;
  const at = (offsetDays: number, hour: number) => {
    const d = new Date(Date.now() + offsetDays * day);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const s1 = await Session.create({
    campaign: campaign._id, sessionNumber: 1, title: 'Llegada a Barovia', status: 'completed',
    description: 'El grupo cruza la niebla y llega a la aldea de Barovia.',
    startDate: at(-14, 20), endDate: at(-14, 23), dateConfirmed: true,
    notesDM: 'Ireena le pide ayuda al grupo.\nEl burgomaestre esconde un secreto.',
    notesPlayers: 'Hay que visitar al vidente Rahadin.',
    participants: [ana._id, luis._id],
  });

  const s2 = await Session.create({
    campaign: campaign._id, sessionNumber: 2, title: 'La Posada de la Sangre', status: 'ongoing',
    description: 'Noche tensa en la posada del pueblo.',
    startDate: new Date(), dateConfirmed: true,
    notesDM: 'El posadero conoce el paso secreto.',
    notesPlayers: '',
    participants: [ana._id, luis._id],
  });

  const s3 = await Session.create({
    campaign: campaign._id, sessionNumber: 3, title: 'El Castillo Ravenloft', status: 'planned',
    description: 'El grupo se acerca al castillo.',
    dateProposals: [
      { date: at(3, 20), votes: [{ user: ana._id, vote: 'yes' }, { user: luis._id, vote: 'yes' }] },
      { date: at(5, 19), votes: [{ user: ana._id, vote: 'maybe' }, { user: luis._id, vote: 'no' }] },
      { date: at(7, 21), votes: [{ user: ana._id, vote: 'yes' }] },
    ],
  });

  await Campaign.findByIdAndUpdate(campaign._id, { sessions: [s1._id, s2._id, s3._id] });

  console.log('Datos de demo creados.');
  console.log(`Usuarios (contraseña ${PASSWORD}): dm@demo.com, ana@demo.com, luis@demo.com`);
  console.log('Código de invitación: DEMO2026');
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });

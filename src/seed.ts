import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { UserModel } from './modules/auth/user.model';
import { hashPassword } from './modules/auth/demoAuth.service';
import { CampaignModel } from './modules/campaign/campaign.model';
import { CharacterModel } from './modules/character/character.model';
import { SessionModel } from './modules/session/session.model';
import { CampaignRuleSetModel } from './modules/ruleset/ruleset.model';
import { DEFAULT_RULE_SYSTEM } from './modules/ruleset/ruleset.service';
import { createContainer } from './container';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dndManager';
const PASSWORD = 'demo1234';

const makeUser = (email: string, displayName: string) =>
  UserModel.create({ firebaseId: `local:${email}`, email, displayName, passwordHash: hashPassword(PASSWORD) });

async function main() {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();

  const container = createContainer();
  await container.services.ruleSetService.ensureDefaultRuleSystems();
  const dnd5e = (await container.repositories.ruleSystems.findBySlug(DEFAULT_RULE_SYSTEM.slug))!;

  const dm = await makeUser('dm@demo.com', 'Manuel (DM)');
  const ana = await makeUser('ana@demo.com', 'Ana');
  const luis = await makeUser('luis@demo.com', 'Luis');

  const campaign = await CampaignModel.create({
    name: 'La Maldición de Strahd',
    description: 'Una campaña gótica de terror en las tierras de Barovia.',
    DM: dm._id,
    players: [ana._id, luis._id],
    inviteCode: 'DEMO2026',
  });

  // Sistema de reglas base y dos personalizaciones de ejemplo.
  await CampaignRuleSetModel.create({
    campaign: campaign._id,
    ruleSystem: dnd5e._id,
    overrides: [
      { targetType: 'weapon', targetKey: 'dagger', overrideType: 'modify_stat', newStats: { damage_dice: '1d6' } },
      { targetType: 'item', targetKey: 'poison-basic-vial', overrideType: 'ban' },
    ],
  });

  await CharacterModel.create({
    campaign: campaign._id, owner: ana._id, name: 'Lyra Brisaclara', race: 'elf', class: 'wizard',
    level: 5, xp: 6500, armorClass: 12,
    stats: { hp: 24, maxHp: 31, ac: 12, strength: 8, dexterity: 14, constitution: 12, intelligence: 18, wisdom: 13, charisma: 10 },
    skills: { arcana: 7, history: 7, investigation: 7, perception: 4 },
    equipment: ['quarterstaff', 'spellbook', 'component-pouch', 'dagger'],
    background: 'Estudiosa de la Academia de Magia de Luna Plateada, llegó a Barovia siguiendo un grimorio perdido.',
    notes: 'Teme a los muertos vivientes. Debe un favor a Ireena.',
  });
  await CharacterModel.create({
    campaign: campaign._id, owner: luis._id, name: 'Thorin Yelmoférreo', race: 'dwarf', class: 'fighter',
    level: 5, xp: 6500, armorClass: 18,
    stats: { hp: 49, maxHp: 49, ac: 18, strength: 17, dexterity: 10, constitution: 16, intelligence: 10, wisdom: 12, charisma: 8 },
    skills: { athletics: 6, intimidation: 2, perception: 4, survival: 4 },
    equipment: ['chain-mail', 'shield', 'battleaxe', 'handaxe', 'explorers-pack'],
    background: 'Soldado de un clan enano exiliado; protege al grupo con su escudo.',
    notes: 'Desconfía de la magia.',
  });

  const day = 24 * 60 * 60 * 1000;
  const at = (offsetDays: number, hour: number) => {
    const d = new Date(Date.now() + offsetDays * day);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  await SessionModel.create({
    campaign: campaign._id, sessionNumber: 1, title: 'Llegada a Barovia', status: 'completed',
    description: 'El grupo cruza la niebla y llega a la aldea de Barovia.',
    startDate: at(-14, 20), endDate: at(-14, 23), dateConfirmed: true,
    notesDM: 'Ireena le pide ayuda al grupo.\nEl burgomaestre esconde un secreto.',
    notesPlayers: 'Hay que visitar al vidente Rahadin.',
    participants: [ana._id, luis._id],
  });
  const ongoing = await SessionModel.create({
    campaign: campaign._id, sessionNumber: 2, title: 'La Posada de la Sangre', status: 'ongoing',
    description: 'Noche tensa en la posada del pueblo.',
    startDate: new Date(), dateConfirmed: true,
    notesDM: 'El posadero conoce el paso secreto.',
    participants: [ana._id, luis._id],
  });
  await SessionModel.create({
    campaign: campaign._id, sessionNumber: 3, title: 'El Castillo Ravenloft', status: 'planned',
    description: 'El grupo se acerca al castillo.',
    dateProposals: [
      { date: at(3, 20), votes: [{ user: ana._id, vote: 'yes' }, { user: luis._id, vote: 'yes' }] },
      { date: at(5, 19), votes: [{ user: ana._id, vote: 'maybe' }, { user: luis._id, vote: 'no' }] },
      { date: at(7, 21), votes: [{ user: ana._id, vote: 'yes' }] },
    ],
  });

  // Eventos de ejemplo registrados con el servicio real (aplican el efecto y dejan la entrada de bitácora).
  const characters = await container.repositories.characters.findByCampaign(String(campaign._id));
  const thorin = characters.find((c) => c.name.startsWith('Thorin'))!;
  const sessionId = String(ongoing._id);
  await container.services.eventService.registerEvent(sessionId, { type: 'damage', value: 8, characterIds: [thorin._id] });
  await container.services.eventService.registerEvent(sessionId, { type: 'xp', value: 100, allCharacters: true });
  await container.services.sessionLogService.addSessionLog(sessionId, 'general', 'El grupo llega a la posada bajo una tormenta.');

  console.log('Datos de demo creados.');
  console.log(`Usuarios (contraseña ${PASSWORD}): dm@demo.com, ana@demo.com, luis@demo.com`);
  console.log('Código de invitación: DEMO2026');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

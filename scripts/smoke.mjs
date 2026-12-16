// Prueba de humo de la API (requiere el backend y la base de datos de pruebas con el seed).
// Uso: API=http://localhost:3001 node scripts/smoke.mjs
import { io } from 'socket.io-client';

const API = process.env.API || 'http://localhost:3001';
let passed = 0;
const failures = [];

const call = async (token, method, path, body) => {
  const res = await fetch(`${API}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  return { status: res.status, data };
};
const check = (name, condition, extra = '') => {
  if (condition) passed++;
  else { failures.push(`${name} ${extra}`); console.log(`  ✗ ${name} ${extra}`); }
};
const expectStatus = (name, res, status) => check(name, res.status === status, `(esperado ${status}, fue ${res.status}: ${JSON.stringify(res.data)?.slice(0, 160)})`);
const login = async (email) => (await call(null, 'POST', '/auth/demo/login', { email, password: 'demo1234' })).data;
const section = (t) => console.log(`\n${t}`);

const dm = await login('dm@demo.com');
const ana = await login('ana@demo.com');
const luis = await login('luis@demo.com');
const T = { dm: dm.token, ana: ana.token, luis: luis.token };

const mine = (await call(T.dm, 'GET', '/campaigns/my')).data;
const strahd = mine.DMCampaigns[0];
const sessions = (await call(T.dm, 'GET', `/campaigns/${strahd._id}/sessions`)).data;
const ongoing = sessions.find((s) => s.status === 'ongoing');
const planned = sessions.find((s) => s.status === 'planned');
const chars = (await call(T.dm, 'GET', `/campaigns/${strahd._id}/characters`)).data;
const thorin = chars.find((c) => c.name.startsWith('Thorin'));
const lyra = chars.find((c) => c.name.startsWith('Lyra'));

section('CU-002 Administrar campañas');
let r = await call(T.ana, 'POST', '/campaigns', { name: 'Campaña de Ana', description: 'Prueba' });
expectStatus('crear campaña', r, 201);
const camp = r.data;
check('el código de invitación se genera', typeof camp.inviteCode === 'string' && camp.inviteCode.length === 8);
expectStatus('nombre vacío rechazado', await call(T.ana, 'POST', '/campaigns', { name: '' }), 400);
r = await call(T.ana, 'GET', `/campaigns/${camp._id}`);
check('detalle del DM con código y sistema de reglas', r.data.inviteCode === camp.inviteCode && r.data.ruleSystem?.name === 'D&D 5e' && r.data.role === 'DM');
expectStatus('código inexistente', await call(T.luis, 'POST', '/campaigns/join', { inviteCode: 'NOEXISTE' }), 404);
expectStatus('unirse con el código', await call(T.luis, 'POST', '/campaigns/join', { inviteCode: camp.inviteCode }), 200);
expectStatus('ya pertenece a la campaña', await call(T.luis, 'POST', '/campaigns/join', { inviteCode: camp.inviteCode }), 409);
r = await call(T.luis, 'GET', `/campaigns/${camp._id}`);
check('el Jugador no recibe el código', r.status === 200 && r.data.inviteCode === undefined && r.data.role === 'Player');
r = await call(T.ana, 'GET', `/campaigns/${camp._id}`);
check('el DM ve los perfiles de los jugadores', r.data.playerProfiles?.[0]?.displayName === 'Luis');
expectStatus('el Jugador no puede editar', await call(T.luis, 'PATCH', `/campaigns/${camp._id}`, { name: 'x' }), 403);
r = await call(T.ana, 'PATCH', `/campaigns/${camp._id}`, { name: 'Campaña editada', description: 'Nueva' });
check('el DM edita nombre y descripción', r.status === 200 && r.data.name === 'Campaña editada');
r = await call(T.ana, 'POST', `/campaigns/${camp._id}/invite-code/regenerate`);
const newCode = r.data.inviteCode;
check('regenerar el código', r.status === 200 && newCode !== camp.inviteCode);
expectStatus('el código anterior se rechaza', await call(T.ana, 'POST', '/campaigns/join', { inviteCode: camp.inviteCode }), 404);
r = await call(T.luis, 'GET', `/campaigns/${camp._id}`);
check('los jugadores unidos se conservan', r.status === 200);
expectStatus('el DM no puede removerse a sí mismo', await call(T.ana, 'DELETE', `/campaigns/${camp._id}/players/${ana.user._id}`), 409);
expectStatus('remover jugador', await call(T.ana, 'DELETE', `/campaigns/${camp._id}/players/${luis.user._id}`), 200);
expectStatus('el removido ya no accede', await call(T.luis, 'GET', `/campaigns/${camp._id}`), 403);
await call(T.luis, 'POST', '/campaigns/join', { inviteCode: newCode });
expectStatus('abandonar la campaña', await call(T.luis, 'POST', `/campaigns/${camp._id}/leave`), 200);

section('CU-006 RuleSets');
r = await call(T.dm, 'GET', '/rulesystems');
check('sistemas de reglas disponibles', r.data?.some?.((s) => s.name === 'D&D 5e'));
r = await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset?type=weapon&q=dagger`);
const catalogUp = r.status === 200 && r.data.catalogAvailable;
check('RuleSet efectivo responde', r.status === 200);
if (!catalogUp) {
  console.log('  (catálogo de D&D 5e no disponible: se omiten las pruebas que lo necesitan)');
} else {
  const dagger = r.data.entries.find((e) => e.key === 'dagger');
  check('el override de la campaña se marca en el catálogo', dagger?.modified === true);
  r = await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset/entries/weapon/dagger`);
  check('estadística modificada solo en esta campaña', r.data.stats?.damage_dice === '1d6' && r.data.modified === true);
  const other = (await call(T.ana, 'GET', `/campaigns/${camp._id}/ruleset/entries/weapon/dagger`)).data;
  check('otras campañas conservan el valor base', other.stats?.damage_dice === '1d4' && !other.modified, JSON.stringify(other.stats));
  r = await call(T.dm, 'POST', `/campaigns/${strahd._id}/ruleset/overrides`, { targetType: 'weapon', targetKey: 'longsword', overrideType: 'modify_stat', newStats: { damage_dice: '1d10' } });
  expectStatus('modificar estadística de un ítem', r, 201);
  const firstId = r.data._id;
  r = await call(T.dm, 'POST', `/campaigns/${strahd._id}/ruleset/overrides`, { targetType: 'weapon', targetKey: 'longsword', overrideType: 'modify_stat', newStats: { damage_dice: '1d12' } });
  r = await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset/overrides`);
  check('un único override por objetivo (reemplaza)', r.data.filter((o) => o.targetKey === 'longsword').length === 1);
  expectStatus('ítem inexistente en el catálogo', await call(T.dm, 'POST', `/campaigns/${strahd._id}/ruleset/overrides`, { targetType: 'item', targetKey: 'no-existe-123', overrideType: 'ban' }), 422);
  expectStatus('el Jugador no puede crear overrides', await call(T.luis, 'POST', `/campaigns/${strahd._id}/ruleset/overrides`, { targetType: 'item', targetKey: 'dagger', overrideType: 'ban' }), 403);
  r = await call(T.dm, 'POST', `/campaigns/${strahd._id}/ruleset/overrides`, { targetType: 'category', targetKey: 'armor', overrideType: 'ban' });
  expectStatus('banear una categoría', r, 201);
  const banId = r.data._id;
  r = await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset/entries/item/chain-mail`);
  check('un ítem de la categoría baneada figura no disponible', r.data.banned === true);
  r = await call(T.luis, 'POST', `/campaigns/${strahd._id}/characters`, { name: 'Bandido', class: 'rogue', race: 'human', level: 1, xp: 0, armorClass: 12, stats: { hp: 8, maxHp: 8, ac: 12, strength: 10, dexterity: 14, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 }, equipment: ['chain-mail'] });
  expectStatus('un personaje con ítem baneado se rechaza', r, 422);
  r = await call(T.luis, 'POST', `/campaigns/${strahd._id}/characters`, { name: 'Bandido', class: 'rogue', race: 'human', level: 1, xp: 0, armorClass: 12, stats: { hp: 8, maxHp: 8, ac: 12, strength: 10, dexterity: 14, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 }, equipment: ['dagger'] });
  expectStatus('un personaje con ítems permitidos se crea', r, 201);
  const bandit = r.data;
  r = await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset?type=item&q=chain`);
  check('el listado marca los ítems baneados por categoría', r.data.entries.find((e) => e.key === 'chain-mail')?.banned === true);
  expectStatus('quitar el override de categoría', await call(T.dm, 'DELETE', `/campaigns/${strahd._id}/ruleset/overrides/${banId}`), 200);
  r = await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset/entries/item/chain-mail`);
  check('vuelve a regir la regla base', !r.data.banned);
  await call(T.dm, 'DELETE', `/campaigns/${strahd._id}/ruleset/overrides/${firstId}`);
  await call(T.luis, 'DELETE', `/characters/${bandit._id}`);
}

section('CU-005 Eventos de sesión');
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'damage', value: 12, characterIds: [thorin._id] });
expectStatus('registrar daño', r, 201);
const hpBefore = thorin.stats.hp;
check('el daño reduce los puntos de vida', r.data.characters[0].stats.hp === hpBefore - 12, `(${hpBefore} → ${r.data.characters[0]?.stats.hp})`);
check('el evento deja una entrada de acción', r.data.log.type === 'action' && r.data.log.sourceEvent === r.data.event._id);
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'damage', value: 999, characterIds: [thorin._id] });
check('el daño no baja de 0', r.data.characters[0].stats.hp === 0);
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'healing', value: 999, characterIds: [thorin._id] });
check('la curación no supera el máximo', r.data.characters[0].stats.hp === thorin.stats.maxHp);
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'xp', value: 50, allCharacters: true });
check('experiencia a todo el grupo', r.status === 201 && r.data.characters.length === chars.length);
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'custom', allCharacters: true, payload: { description: 'Se oye un aullido en la noche' } });
check('evento personalizado sin cambios de estadísticas', r.status === 201 && r.data.log.message.includes('aullido'));
expectStatus('el evento personalizado necesita descripción', await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'custom', characterIds: [thorin._id] }), 400);
expectStatus('valor inválido', await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'damage', value: 0, characterIds: [thorin._id] }), 400);
expectStatus('la sesión debe estar en curso', await call(T.dm, 'POST', `/sessions/${planned._id}/events`, { type: 'damage', value: 5, characterIds: [thorin._id] }), 409);
expectStatus('el Jugador no registra eventos', await call(T.luis, 'POST', `/sessions/${ongoing._id}/events`, { type: 'damage', value: 5, characterIds: [thorin._id] }), 403);
if (catalogUp) {
  await call(T.dm, 'POST', `/campaigns/${strahd._id}/ruleset/overrides`, { targetType: 'item', targetKey: 'rope-hempen-50-feet', overrideType: 'ban' });
  const before = (await call(T.dm, 'GET', `/campaigns/${strahd._id}/characters`)).data.find((c) => c._id === lyra._id);
  r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'loot', characterIds: [lyra._id], payload: { items: ['rope-hempen-50-feet'] } });
  expectStatus('un botín con ítem baneado se rechaza', r, 422);
  const after = (await call(T.dm, 'GET', `/campaigns/${strahd._id}/characters`)).data.find((c) => c._id === lyra._id);
  check('el personaje no cambia si se rechaza el botín', JSON.stringify(before.equipment) === JSON.stringify(after.equipment));
  const overrides = (await call(T.dm, 'GET', `/campaigns/${strahd._id}/ruleset/overrides`)).data;
  await call(T.dm, 'DELETE', `/campaigns/${strahd._id}/ruleset/overrides/${overrides.find((o) => o.targetKey === 'rope-hempen-50-feet')._id}`);
  r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'loot', characterIds: [lyra._id], payload: { items: ['rope-hempen-50-feet'] } });
  check('el botín permitido se entrega', r.status === 201 && r.data.characters[0].equipment.includes('rope-hempen-50-feet'));
}
r = await call(T.luis, 'GET', `/sessions/${ongoing._id}/events`);
check('los Jugadores consultan el historial', r.status === 200 && r.data.length >= 5);
r = await call(T.luis, 'GET', `/sessions/${ongoing._id}/events?type=damage`);
check('filtro por tipo de evento', r.data.every((e) => e.type === 'damage') && r.data.length >= 2);
r = await call(T.luis, 'GET', `/sessions/${ongoing._id}/logs?type=action`);
check('la bitácora contiene las entradas de acción', r.status === 200 && r.data.length >= 5 && r.data.every((l) => l.type === 'action'));
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/logs`, { type: 'combat', message: 'Thorin carga contra el vampiro', characterIds: [thorin._id] });
expectStatus('entrada de combate manual', r, 201);
expectStatus('el Jugador no escribe en la bitácora', await call(T.luis, 'POST', `/sessions/${ongoing._id}/logs`, { type: 'general', message: 'x' }), 403);
r = await call(T.ana, 'GET', `/sessions/${ongoing._id}/logs`);
check('bitácora completa en orden cronológico', r.data.length >= 7 && r.data.every((l, i, a) => i === 0 || a[i - 1].createdAt <= l.createdAt));

section('Tiempo real (WebSocket)');
const connect = (token) => io(API, { auth: { token }, transports: ['websocket'], reconnection: false });
const waitFor = (socket, event, ms = 4000) => new Promise((resolve) => { const t = setTimeout(() => resolve(null), ms); socket.once(event, (d) => { clearTimeout(t); resolve(d); }); });
const emitJoin = (socket, sessionId) => new Promise((resolve) => socket.emit('session:join', sessionId, resolve));
const bad = connect('token-invalido');
const badErr = await new Promise((resolve) => { bad.on('connect_error', (e) => resolve(e.message)); setTimeout(() => resolve(null), 3000); });
check('el socket sin token válido se rechaza', badErr === 'No autenticado');
bad.close();
const sock = connect(T.luis);
await new Promise((resolve) => sock.on('connect', resolve));
const joined = await emitJoin(sock, ongoing._id);
check('un miembro se une a la sala de la sesión', joined.ok === true);
const stranger = connect((await call(null, 'POST', '/auth/demo/register', { email: `x${Date.now()}@demo.com`, password: 'demo1234', displayName: 'Extraño' })).data.token);
await new Promise((resolve) => stranger.on('connect', resolve));
check('un no miembro no puede unirse', (await emitJoin(stranger, ongoing._id)).ok === false);
const pending = waitFor(sock, 'session:event');
await call(T.dm, 'POST', `/sessions/${ongoing._id}/events`, { type: 'damage', value: 3, characterIds: [thorin._id] });
const pushed = await pending;
check('el Jugador recibe el evento sin recargar', pushed?.event?.type === 'damage' && pushed.characters[0]._id === thorin._id);
const strangerGot = await waitFor(stranger, 'session:event', 800);
check('quien no se unió no recibe el evento', strangerGot === null);
sock.close(); stranger.close();

section('CU-004 / CU-007 (regresión tras la reestructuración)');
r = await call(T.dm, 'POST', `/sessions/${planned._id}/proposals`, { date: new Date(Date.now() + 86400000 * 9).toISOString() });
expectStatus('proponer fecha', r, 201);
const proposals = (await call(T.luis, 'GET', `/sessions/${planned._id}/proposals`)).data;
const target = proposals.proposals[0];
expectStatus('votar una fecha', await call(T.luis, 'POST', `/sessions/${planned._id}/proposals/${target._id}/vote`, { vote: 'no' }), 200);
expectStatus('el DM no vota', await call(T.dm, 'POST', `/sessions/${planned._id}/proposals/${target._id}/vote`, { vote: 'yes' }), 403);
r = await call(T.dm, 'POST', `/sessions/${planned._id}/confirm-date`, { proposalId: target._id });
check('confirmar fecha', r.status === 200 && r.data.dateConfirmed === true);
expectStatus('votar con fecha confirmada', await call(T.luis, 'POST', `/sessions/${planned._id}/proposals/${target._id}/vote`, { vote: 'yes' }), 409);
check('el Jugador no ve las notas del DM', (await call(T.luis, 'GET', `/sessions/${ongoing._id}`)).data.notesDM === undefined);
r = await call(T.dm, 'POST', `/sessions/${ongoing._id}/npc-dialogue`, { race: 'Elfo', npcClass: 'Mago', state: 'Asustado', idea: 'Advierte del peligro' });
check('generar diálogo de NPC', r.status === 200 && r.data.text.length > 10);
await call(null, 'POST', '/demo/dialogue-failure', { enabled: true });
expectStatus('servicio de IA caído', await call(T.dm, 'POST', `/sessions/${ongoing._id}/npc-dialogue`, { race: 'Elfo', npcClass: 'Mago', state: 'Asustado', idea: 'x' }), 503);
await call(null, 'POST', '/demo/dialogue-failure', { enabled: false });
expectStatus('guardar el diálogo en la bitácora', await call(T.dm, 'POST', `/sessions/${ongoing._id}/npc-dialogues`, { race: 'Elfo', npcClass: 'Mago', state: 'Asustado', idea: 'x', text: 'Hola viajero' }), 201);
r = await call(T.dm, 'GET', `/sessions/${ongoing._id}/npc-dialogues`);
check('historial de diálogos guardados', r.data.length >= 1 && r.data[0].text === 'Hola viajero' && r.data[0].race === 'Elfo');
check('el diálogo guardado es una entrada general de la bitácora', (await call(T.dm, 'GET', `/sessions/${ongoing._id}/logs?type=general`)).data.some((l) => l.message === 'Hola viajero'));

section('CU-002 Eliminar campaña (cascada)');
const sTmp = (await call(T.ana, 'POST', `/campaigns/${camp._id}/sessions`, { title: 'Temporal' })).data;
expectStatus('el Jugador no elimina la campaña', await call(T.luis, 'DELETE', `/campaigns/${strahd._id}`), 403);
expectStatus('el DM elimina la campaña', await call(T.ana, 'DELETE', `/campaigns/${camp._id}`), 200);
expectStatus('la campaña ya no existe', await call(T.ana, 'GET', `/campaigns/${camp._id}`), 404);
expectStatus('sus sesiones tampoco', await call(T.ana, 'GET', `/sessions/${sTmp._id}`), 404);

console.log(`\n${passed} comprobaciones correctas, ${failures.length} fallidas`);
if (failures.length) { console.log(failures.map((f) => ` - ${f}`).join('\n')); process.exit(1); }

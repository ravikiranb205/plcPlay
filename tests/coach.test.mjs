import http from 'node:http';
import assert from 'node:assert/strict';
import {
  useStorage, usePoster, memoryStorage,
  workoutEvent, mealTotals, saveMeal, mealEvent, todayTotals,
  enqueue, flushQueue, getSyncStatus, setSyncKey, setSyncUrl, parseModelJson,
  testWorkoutEvent, isSameLocalDay
} from '../js/coach.js';

const store = memoryStorage();
useStorage(store);

const workout = {
  id: 'home_strength_30m',
  sessionPlace: 'home',
  stats: { minutes: '~28' },
  exercises: [
    { name: 'Push-Up', sets: [{ reps: '12' }, { reps: '10' }] },
    { name: 'Squat', sets: [{ reps: '15' }] }
  ]
};
const event = workoutEvent(workout, name => name === 'Push-Up' ? 0 : null);
assert.equal(event.type, 'home');
assert.equal(event.durationMin, 28);
assert.equal(event.exercises[0].sets, 2);
assert.equal(event.exercises[0].reps, '12, 10');
assert.equal(event.exercises[0].weight, 0);
assert.equal(event.exercises[1].weight, null);
assert.equal(workoutEvent({ id: 'outdoor_walk', noWeightLog: true }).type, 'outdoor');
assert.equal(workoutEvent({ id: 'gen_push' }).type, 'gym');

const totals = mealTotals([
  { name: 'Dal', calories: '180', protein_g: '10.2', carbs_g: '20', fat_g: '4' },
  { name: 'Roti', calories: 120, protein_g: 4, carbs_g: 20, fat_g: 2.25 }
]);
assert.deepEqual(totals, { calories: 300, protein_g: 14.2, carbs_g: 40, fat_g: 6.3 });

const meal = saveMeal([
  { name: 'Rice', portion: '1 cup', calories: 200, protein_g: 4, carbs_g: 45, fat_g: 0.5 },
  { name: '   ', calories: 99 }
], '2026-12-10T15:00:00');
assert.equal(meal.items.length, 1);
assert.equal(mealEvent(meal).totals.calories, 200);
assert.equal(todayTotals(new Date('2026-12-10T18:00:00')).calories, 200);
assert.equal(todayTotals(new Date('2026-12-11T01:00:00')).calories, 0);
assert.equal(isSameLocalDay('2026-12-10T23:30:00', new Date('2026-12-10T08:00:00')), true);

const parsed = parseModelJson('```json\n{"items":[{"name":"Dal tadka","portion":"1 katori","calories":190,"protein":9,"carbs":22,"fat":6}]}\n```');
assert.equal(parsed[0].name, 'Dal tadka');
assert.equal(parsed[0].protein_g, 9);

setSyncKey('test-key');
const received = [];
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    received.push({ auth: req.headers.authorization, type: req.headers['content-type'], body: JSON.parse(body) });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
setSyncUrl(`http://127.0.0.1:${port}/hook`);

let online = false;
usePoster(async (url, opts) => {
  if (!online) throw new TypeError('Failed to fetch');
  const res = await fetch(url, opts);
  return res;
});

enqueue(testWorkoutEvent('2026-12-10T12:00:00.000Z'));
const queued = await flushQueue();
assert.equal(queued.state, 'error');
assert.equal(getSyncStatus().pending, 1);
assert.equal(received.length, 0);

online = true;
const sent = await flushQueue();
assert.equal(sent.state, 'sent');
assert.equal(sent.pending, 0);
assert.equal(received.length, 1);
assert.equal(received[0].auth, 'Bearer test-key');
assert.equal(received[0].type, 'application/json');
assert.equal(received[0].body.test, true);
assert.equal(received[0].body.event, 'workout');

server.close();
console.log('coach tests passed');

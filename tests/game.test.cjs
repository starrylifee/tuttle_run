const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Only the pure game modules run here. Vite handles the UI, fonts and images.
require.extensions['.ts'] = function (mod, file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  mod._compile(outputText, file);
};

const { LEVELS, MAX_RECORDS, TREASURE_CATCH_RADIUS } = require('../src/data/gameData.ts');
const { planRoute, validDistance } = require('../src/utils/route.ts');
const { firstMove, missing, onward, goToStage, viewSolution, catchTreasure } = require('../src/utils/expedition.ts');
const { STORAGE_KEY, readSave, saveStoredGameData, loadStoredGameData } = require('../src/utils/storage.ts');
const { formatDuration } = require('../src/utils/time.ts');
const move = (rotation, distanceCm) => ({ rotation, distanceCm });
const solution = id => LEVELS[id - 1].solution.filter(c => c.type === 'move')
  .map(c => move(c.rotation, c.distanceCm));
const roundtrip = value => readSave(JSON.parse(JSON.stringify(value)));
const skip = s => onward(viewSolution(s), true);
const startAt = 1797000000000;
const empty = () => readSave(null);

function solve(save, duration = 12000) {
  const s = save.session;
  return catchTreasure({
    ...save,
    session: { ...s, moves: solution(s.level), startedAt: startAt, attempts: s.attempts + 1 },
  }, startAt + duration, 'round-' + duration);
}

test('All five example paths stop inside the catch circle without touching a building', () => {
  assert.equal(LEVELS.length, 5);
  for (const level of LEVELS) {
    const r = planRoute(level, solution(level.id));
    assert.equal(r.hit, null);
    assert.equal(r.caught, true);
    assert.equal(r.gapCm, 0);
    assert.equal(r.legs.length, level.solution.length - 1);
    assert.equal(level.solution.at(-1).type, 'catch');
    assert.equal(planRoute(level, [firstMove()]).caught, false);
  }
});

test('Turns use the most recent heading, including the downward start at the gate', () => {
  const r = planRoute(LEVELS[4], solution(5));
  assert.deepEqual(r.legs.map(l => l.end.angle), [180, 270, 180]);
  assert.deepEqual(r.legs.map(l => Math.round(l.end.x)), [480, 160, 160]);
  assert.deepEqual(r.legs.map(l => Math.round(l.end.y)), [200, 200, 370]);
  assert.deepEqual(planRoute(LEVELS[2], solution(3)).legs.map(l => l.end.angle), [180, 90, 180]);
});

test('Any correct path counts, not just a memorized solution', () => {
  const level = LEVELS[0];
  assert.ok(planRoute(level, [move('none', 5), move('right', 9)]).caught);
  const edge = { ...level, treasure: { x: 480 + TREASURE_CATCH_RADIUS, y: 150 } };
  assert.ok(planRoute(edge, [firstMove()]).caught);
  const outside = { ...edge, treasure: { x: edge.treasure.x + 1, y: 150 } };
  assert.equal(planRoute(outside, [firstMove()]).caught, false);
});

test('An incomplete or empty program cannot win, even after a correct first move', () => {
  for (const n of [0, 0.5, -1, 100, null, NaN, Infinity, '3']) {
    assert.equal(validDistance(n), false);
    assert.equal(planRoute(LEVELS[0], [...solution(1), move('none', n)]).caught, false);
  }
  for (const n of [1,2,99]) assert.equal(validDistance(n), true);
  assert.equal(planRoute(LEVELS[0], []).caught, false);
});

test('Rectangles, the oval field and the map edge stop the path at the first hit', () => {
  const hall = planRoute(LEVELS[0], [firstMove(), move('none',30), move('right',2)]);
  assert.equal(hall.legs.length, 2);
  assert.equal(hall.hit.obstacle.name, '강당');
  assert.equal(hall.end.y, 363);
  const field = planRoute(LEVELS[2], [move('none',10),move('right',17),move('left',10)]);
  assert.equal(field.hit.obstacle.name, '운동장');
  const edge = planRoute(LEVELS[3], [firstMove(), move('left',99)]);
  assert.equal(edge.hit.kind, 'boundary');
  assert.equal(edge.end.x, 584);
  assert.equal(edge.caught, false);
});

test('Looking, skipping or running a failed move cannot award a treasure', () => {
  const save = empty();
  save.session.startedAt = startAt;
  assert.equal(onward(save.session,true), save.session);
  assert.equal(catchTreasure(save,startAt+50,'no'), save);
  save.session.moves = solution(1);
  save.session = viewSolution(save.session);
  assert.deepEqual(save.session.moves, [firstMove()]);
  assert.equal(catchTreasure(save,startAt+50,'no'), save);
  assert.deepEqual(save.session.hints, [1]);
  assert.deepEqual(save.session.found, []);
  assert.equal(save.records.length,0);
});

test('Skipping stage two keeps a 4/5 run open until a real catch on two', () => {
  let save = solve(empty());
  save.session = skip(onward(save.session));
  assert.equal(save.session.level, 3);
  for (let i = 3; i <= 5; i++) {
    save = solve(roundtrip(save));
    if (i < 5) save.session = onward(save.session);
  }
  assert.equal(save.session.screen, 'review');
  assert.deepEqual(missing(save.session), [2]);
  assert.equal(save.records.length, 0);
  save = roundtrip(save);
  assert.equal(goToStage(save.session,4), save.session);
  save.session = goToStage(save.session,2);
  save = solve(save,38000);
  assert.deepEqual(save.session.skipped, []);
  assert.deepEqual(save.session.found, [1,2,3,4,5]);
  assert.equal(save.session.screen, 'finished');
  assert.equal(save.records[0].durationMs, 38000);
  assert.equal(save.session.attempts, 5);
  save = roundtrip(save);
  assert.equal(catchTreasure(save, startAt + 40000,'again'), save);
  assert.equal(save.records.length, 1);
  assert.equal(save.session.result.id, save.records[0].id);
});

test('Skipping the final stage preserves all prior progress', () => {
  let save = empty();
  for (let i=1; i<5; i++) {
    save = solve(save);
    save.session = onward(save.session);
  }
  save.session = skip(save.session);
  assert.equal(save.session.screen,'review');
  assert.deepEqual(save.session.found,[1,2,3,4]);
  save.session = goToStage(save.session,5);
  assert.equal(solve(save).session.screen,'finished');
});

test('Even a fully skipped run is recoverable in any order', () => {
  let save = empty();
  for (let i=1; i<=5; i++) save.session = skip(save.session);
  assert.deepEqual(save.session.skipped,[1,2,3,4,5]);
  assert.equal(save.session.screen,'review');
  assert.equal(save.records.length,0);
  for (const i of [4,2,5,1,3]) {
    save.session = goToStage(roundtrip(save).session,i);
    save = solve(save);
  }
  assert.equal(save.session.screen,'finished');
  assert.equal(save.records.length,1);
});

test('Keep the eight fastest results and still show the current finish', () => {
  let records = [];
  for (const duration of [3000,7000,8000,12000,5000,6000,4000,1000,2000,9000]) {
    let data = { ...empty(), records };
    for (let i=1;i<=5;i++) {
      data = solve(data, duration);
      if (i<5) data.session = onward(data.session);
    }
    assert.equal(roundtrip(data).session.result.durationMs,duration);
    records = data.records;
  }
  assert.equal(records.length,MAX_RECORDS);
  assert.deepEqual(records.map(r=>r.durationMs),[1000,2000,3000,4000,5000,6000,7000,8000]);
  assert.equal(formatDuration(125700),'02:05');
});

test('Import v1 moves and records without inventing earlier catches or rewriting v1', () => {
  const record = {id:'old',completedAt:new Date(startAt).toISOString(),durationMs:31000};
  const v1 = JSON.stringify({
    session:{level:3,runStartedAt:startAt,commands:[{type:'move',rotation:'right',distance:70},{type:'catch'}]},
    records:[record],
  });
  const key = 'turtle-school-treasure-run:v1';
  const store = new Map([[key,v1]]);
  global.window = {localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
  try {
    const data = loadStoredGameData();
    assert.deepEqual(data.session.moves,[move('right',7)]);
    assert.deepEqual(data.session.skipped,[1,2]);
    assert.deepEqual(data.session.found,[]);
    assert.equal(data.session.startedAt,startAt);
    assert.deepEqual(data.legacyRecords,[record]);
    assert.deepEqual(data.records,[]);
    assert.equal(saveStoredGameData(data),true);
    assert.ok(store.has(STORAGE_KEY));
    assert.equal(store.get(key),v1);
    assert.deepEqual(loadStoredGameData(),data);
  } finally { delete global.window; }
});

test('Invalid saves and blocked local storage fall back to a playable session', () => {
  const data = readSave({session:{level:500,found:[2,2,-1,9],skipped:[2,3,5],moves:[null,{distanceCm:300}]},records:[null,{}]});
  assert.deepEqual(data.session.found,[2]);
  assert.deepEqual(data.session.skipped,[3,5]);
  assert.equal(data.session.level,1);
  assert.equal(data.session.moves[0].distanceCm,null);
  assert.deepEqual(data.records,[]);
  global.window = {localStorage:{getItem:()=>'{',setItem:()=>{throw Error('quota')}}};
  try {
    assert.deepEqual(loadStoredGameData(),empty());
    assert.equal(saveStoredGameData(empty()),false);
  } finally { delete global.window; }
});

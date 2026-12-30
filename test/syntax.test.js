'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {compile, run} = require('../engine.js');

async function trace(src) {
  const lines = [], waits = [];
  await run(src, {wait:ms=>waits.push(ms), out:s=>lines.push(s)});
  return {lines, waits};
}

test('the two spellings have the same output and costs, including stretched words', async () => {
  const a = await trace('пусть n будет 1\nповтори n + 1 как i\n  потооом i!\nдо завтра');
  const b = await trace('let n be 1\nrepeat n + 1 as i\n  laaater i!\ndone');
  assert.deepEqual(a, b);
  assert.deepEqual(a, {lines:['1','2'], waits:[63000,63000,252000,252000]});
});

test('each loop owns its counter and restores shadowed names', async () => {
  const a = await trace([
    'день = 7', 'повтори 2 как день', 'repeat 2 as день', 'say день', 'done',
    'потом день', 'до завтра', 'повтори 0 как день', 'потом 0', '...', 'срочно день'
  ].join('\n'));
  assert.deepEqual(a.lines, ['1','2','1','1','2','2','7']);
  await assert.rejects(trace('repeat 1 as x\nlater x\ndone\nlater x'), /Line 4/);
});

test('old variable names and keywords inside strings remain literal', async () => {
  const a = await trace('пусть = 3\nlet = пусть + 1\nlater = let\nпотом later\nrepeat len(" as i")\n  later "до завтра"\ndone');
  assert.deepEqual(a.lines, ['4', ...Array(5).fill('до завтра')]);
});

test('malformed bindings, counters and endings fail before waiting', async () => {
  for (const s of ['пусть 7 будет 3','let n be','пусть x 4','repeat 2 as 7\ndone',
    'повтори 2 как\nдо завтра','до завтра','done', 'let x be 1...']) {
    assert.throws(()=>compile('say 0\n'+s), /Line 2/);
  }
  await assert.rejects(trace('повтори 1.5 как i\nдо завтра'), /Line 1/);
});

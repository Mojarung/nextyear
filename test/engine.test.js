'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {spawnSync} = require('node:child_process');
const {run, compile} = require('../engine.js');

const file = name => readFileSync(join(__dirname, '..', name + '.nextyear'), 'utf8');

async function trace(src, fast = false) {
  const events = [];
  await run(src, {
    fast,
    out: s => events.push(s),
    wait: ms => events.push(ms),
    january: y => events.push('Jan+' + y)
  });
  return events;
}

test('every extra letter and impatient bang costs a second', async () => {
  assert.deepEqual(await trace('срооочно "!"!!\nsaaaay "ok"', true), [10000,'!',8000,'ok']);
  assert.deepEqual(await trace(file('examples/rehearsal')), [12000,'Сыр!']);
  assert.deepEqual(await trace(file('program')), [1000,'3...',1000,'2...',1000,'1...',3000,'Happy New Year!']);
});

test('nextyear suspends before output, --fast misses a whole year', async () => {
  assert.deepEqual(await trace(file('examples/family')), ['Jan+1','Сыр!']);
  assert.deepEqual(await trace(file('examples/race')), ['Jan+1','Hello, world!']);
  assert.deepEqual(await trace('куранты "2028?"!', true), ['Jan+2',2000,'2028?']);
});

test('the real scheduler crosses midnight once, also in a leap year', async t => {
  const now = new Date(2028,11,31,23,59,48).getTime();
  t.mock.timers.enable({apis:['Date','setTimeout'], now});
  const a = [];
  const task = run(file('examples/family'), {out:s => a.push(s)});
  t.mock.timers.tick(11999);
  await Promise.resolve();
  assert.deepEqual(a, []);
  t.mock.timers.tick(1);
  await task;
  assert.deepEqual(a, ['Сыр!']);
});

test('a year-long wait stays pending and can be interrupted', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:new Date(2028,0,1).getTime()});
  const c = new AbortController();
  const task = run('nextyear 42', {signal:c.signal, out:assert.fail});
  t.mock.timers.tick(65000);
  await Promise.resolve();
  c.abort();
  await assert.rejects(task, {name:'AbortError'});
});

test('loops, assignment and nested conditions use a fresh environment', async () => {
  const a = await trace(file('examples/countdown'));
  assert.deepEqual(a.filter(v => typeof v === 'string'), ['3','2','1','С Новым годом!']);
  assert.deepEqual((await trace(file('examples/fizzbuzz'))).filter(v => typeof v === 'string'),
    ['1','2','Fizz','4','Buzz','Fizz','7','8','Fizz','Buzz','11','Fizz','13','14','FizzBuzz']);
  await assert.rejects(trace('say i'), /Line 1/);
});

test('math, escaped strings, Unicode and punctuation', async () => {
  assert.deepEqual(await trace('год = 2026\r\nsay "NY " + (год + 1)\r\nsay -2 + 3 * 4 / 2'),
    [1000,1000,'NY 2027',1000,'4']);
  assert.deepEqual(await trace('say "a\\"#!"'), [1000,'a"#!']);
});

test('syntax errors reject the entire program, arbitrary JS is never evaluated', async () => {
  for (const s of ['say process.exit()', 'say "hi" +', '...', 'if 1', 'say (1','say "oops','say 1 1']) {
    assert.throws(() => compile('# hi\n'+s), /Line 2/);
  }
  await assert.rejects(run('say 1\nsay ???', {wait:assert.fail, out:assert.fail}), /Line 2/);
  await assert.rejects(trace('say 7 / 0'), /zero/);
  await assert.rejects(trace('again -1\n...'), /integer/);
});

test('CLI validates without executing and reports errors to stderr', () => {
  const cli = input => spawnSync(process.execPath, [join(__dirname, '..', 'cli.js'), '--check','-'],
    {input, encoding:'utf8', timeout:3000});
  assert.equal(cli('nextyear "Happy New Year!"').status, 0);
  const bad = cli('print 1');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Line 1/);
});

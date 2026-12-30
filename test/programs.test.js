'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {readFileSync} = require('node:fs');
const {compile,run} = require('../engine');

async function trace(src, ...answers) {
  const lines = [], waits = [];
  const steps = await run(src, {input:()=>answers.shift(), out:x=>lines.push(x),
    wait:ms=>{if (waits.length > 2000) throw Error('Runaway program'); waits.push(ms);}});
  assert.equal(steps, waits.length);
  return {lines, waits};
}

test('numbers, precedence, powers, rounding and logical short-circuiting',async()=>{
  const {lines} = await trace([
    'x = 2 ** 3 ** 2','x /= 4','x %= 5','x *= 3','x -= 1','потом x',
    'later -2 ** 2 + 2 ** -1','потом округлить(корень(2), 3)',
    'later abs(-3) + ceil(0.1) + floor(-0.2)','later 0 and 1/0','потом 1 или пусто',
    'потом не (1 > 0) или 3 > 2 и 7 != 7','later not 2 < 1',
    'и = 5','потом и + 1','later min(4, 7) + max([1, 2])'
  ].join('\n'));
  assert.deepEqual(lines,['8','-3.5','1.414','3','0','1','0','1','6','6']);
});

test('lists and dictionaries have value semantics, nested updates and safe keys',async()=>{
  const {lines} = await trace([
    'a = [{"x": [2,3]}, 9]', 'b = a', 'a[0]["x"][-1] += 4', 'a[1] = "🐌"',
    'later a', 'later b[0]["x"]', 'd = {"__proto__": 5, "constructor": 8}',
    'd["toString"] = 2', 'later sum(values(d))', 'later get(d,"missing",42)',
    'later {"а":1,"б":2} == {"б":2,"а":1}', 'later [] + [1] + [2, 3]',
    'later [] == [1]', 'later at([4], 0)'
  ].join('\n'));
  assert.deepEqual(lines,['[{"x":[2,7]},"🐌"]','[2,3]','15','42','1','[1,2,3]','0','4']);
  assert.equal({}.x,undefined);
});

test('aggregation, immutable edits, slices, ranges and numeric ordering',async()=>{
  const {lines} = await trace([
    'a = range(10, -1, -3)', 'b = sort(append(a,2))', 'later a','later b',
    'later slice(b, 1, -1)', 'later remove(b, -1)', 'later avg(b)',
    'later min(b) + max(b)', 'later reverse(range(3))', 'later count([2,1,2], 2)',
    'later contains(b, 5)', 'later find(b, 7)', 'later sum([])', 'later range(3, 1)'
  ].join('\n'));
  assert.deepEqual(lines,['[10,7,4,1]','[1,2,4,7,10]','[2,4,7]','[1,2,4,7]','4.8','11','[2,1,0]','2','0','3','0','[]']);
});

test('Unicode strings use code points for indexing, searching, splitting and iteration',async()=>{
  const {lines} = await trace([
    's = trim(" 🐌аб🐌 ")', 'потом срез(s, 0, 2)', 'later find(s, "б")', 'later s[-1]',
    'later split("🐌x", "")', 'later upper(replace(s, "🐌", "$&"))', 'later count(s, "🐌")',
    'потом "ха" * 3', 'later reverse("🐌ab")', 'for c in "🐌x"', 'later c','done'
  ].join('\n'));
  assert.deepEqual(lines,['🐌а','2','🐌','["🐌","x"]','$&АБ$&','2','хахаха','ba🐌','🐌','x']);
});

test('loop control, snapshot iteration and nested counters keep the correct scope',async()=>{
  const {lines,waits} = await trace([
    'x = 12','a = [1,2,3,4]','for x in a','a = []','if x == 2','continue','done',
    'if x > 3','break','done','later x','done','later x',
    'n = 0','while 1','n += 1','если n < 3','дальше','до завтра','прерви','done','later n'
  ].join('\n'));
  assert.deepEqual(lines,['1','3','12','3']);
  assert.ok(waits.every(x=>x===63000));
});

test('functions support forward calls, recursion, local bindings and early return',async()=>{
  const {lines,waits}=await trace([
    'n = 9','later fact(4)','later n','function fact(n)','if n <= 1','return 1','done',
    'return n * fact(n - 1)','done','функция ответ()','верни 42','до завтра','потом ответ()'
  ].join('\n'));
  assert.deepEqual(lines,['24','9','42']);
  assert.deepEqual(waits,Array(13).fill(63000));
});

test('invalid programs fail during parsing or on the offending runtime line',async()=>{
  for (const bad of ['later [1,]','say [1][]','later {"x":1,"x":2}', 'x[1] == 2',
    'function f(a,a)\ndone','later foo(1)\nfunction foo()\nreturn 1\ndone',
    'return 1','continue','break','for 1 in x\ndone','later len()','later x.__proto__',
    'function f()\nbreak\ndone','x[0] = process.exit()']) {
    assert.throws(()=>compile(bad),/Line/,bad);
  }
  for(const bad of ['later [1][2]','later {}["z"]','later 1["constructor"]','later [1]["length"]',
    'x = "a"\nx[0] = 2','later range(3, 7, 0)','later range(10001)','later sort([2,"1"])',
    'later avg([])','later 1 / 0','later sqrt(-1)','later 10 ** 999','later "ab" * 50000',
    'later join(range(10000), "abcdefgh")','later sum(["9"])','for x in 3\ndone',
    'later replace("a" * 10000, "a", "x" * 10000)']) {
    await assert.rejects(trace(bad),/Line [12]/,bad);
  }
  await assert.rejects(trace('later f()\nfunction f()\nreturn 1 / 0\ndone'),/^Error: Line 3 .*zero/);
  await assert.rejects(trace('function f()\nreturn f()\ndone\nlater f()'),/depth/);
});

test('shipped programs solve real tasks with the standard step cost',async()=>{
  for(const [file,expected] of [
    ['budget',['Потрачено 1750','Осталось 1250','В среднем 437.5']],
    ['cart',['Total 57']],['words',['да × 2','нет × 1']],['primes',['2, 3, 5, 7, 11, 13, 17, 19']]
  ]){
    const src = readFileSync(join(__dirname,'../examples/'+file+'.nextyear'),'utf8');
    const {lines,waits} = await trace(src,' Да  нет ДА ');
    assert.deepEqual(lines, expected, file);
    assert.ok(waits.every(x=>x===63000),file);
  }
});

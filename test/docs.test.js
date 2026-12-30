'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {run} = require('../engine.js');

const read = f => readFileSync(join(__dirname, '..', f), 'utf8').replaceAll('\r', '').trim();

async function example(src) {
  const input = ['1071', '462'], output = [], waits = [];
  await run(src, {
    input:()=>input.shift(), out:x=>output.push(x),
    wait:ms=>{
      if (waits.length > 100) throw Error('Example did not finish');
      waits.push(ms);
    }
  });
  return {output, waits};
}

for (const lang of ['', '.en']) {
  test('README'+lang+' examples produce the advertised output and timings', async () => {
    const doc = read('README'+lang+'.md');
    const [hello, expenses, todo] = programs(doc);
    assert.deepEqual(await example(hello), {output:[lang ? 'On my way' : 'Я уже выхожу'], waits:[63000]});
    assert.deepEqual(await example(expenses), {output:[lang ? 'Total 1750' : 'Итого 1750'], waits:Array(3).fill(63000)});
    assert.equal(todo, read('examples/tomorrow'+lang+'.nextyear'));
    const lines = doc.match(/```text\n([\s\S]*?)\n```/)[1].split('\n');
    assert.deepEqual(await example(todo), {output:lines, waits:Array(5).fill(63000)});
  });

  test('language'+lang+' guide demonstrates arithmetic, input and per-character delays', async () => {
    const [tea, gcd, slow, cart, factorial] = programs(read('docs/language'+lang+'.md'));
    assert.deepEqual((await example(tea)).output.map(x=>x.match(/\d+/)[0]), ['2','3']);
    assert.deepEqual((await example(cart)).output, ['410']);
    assert.deepEqual((await example(factorial)).output, ['120']);
    assert.deepEqual((await example(gcd)).output, ['21']);
    assert.deepEqual((await example(slow)).waits, [63000,315000,63000,2_000_000_000_000]);
  });
}

function programs(doc) {
  return Array.from(doc.matchAll(/```nextyear\n([\s\S]*?)\n```/g), m=>m[1]);
}

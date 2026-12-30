'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {readFileSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const {run,compile}=require('../engine.js');

test('talk to a program, take a branch, repeat until done', async()=>{
  const answers=['5','2'], out=[];
  await run('спроси а\nask b\nа = число(а)\nb = number(b)\nпока а > 0\nесли а == 3\nсрочно "три"\nиначе\nsay а\n...\nа = а - b\n...', {
    wait:()=>{},input:()=>answers.shift(),out:x=>out.push(x)
  });
  assert.deepEqual(out,['5','три','1']);
});
test('input errors, false branches and invalid syntax are explicit', async()=>{
  for(const s of ['иначе','if 1\nelse\nelse\n...', 'again 1\nelse\n...', 'ask a+1','ask 5','say bad(1)','x = 0...','say len(1,2)'])assert.throws(()=>compile(s),/Line/);
  const a=[];
  await run('if 0\nsay foo\nelse\nsay "ok"\n...', {wait:()=>{},out:x=>a.push(x)});
  assert.deepEqual(a,['ok']);
  await assert.rejects(run('say number("")',{wait:()=>{}}),/Line 1/);
  await assert.rejects(run('say at("a",2)',{wait:()=>{}}),/Line 1/);
});
test('a loop with no statements still yields and can be stopped',async()=>{
  const c=new AbortController();
  let i=0;
  await assert.rejects(run('while 1\n...', {signal:c.signal,wait:()=>{if(++i===3)c.abort()}}),{name:'AbortError'});
  assert.equal(i,3);
});
test('ellipsis prints a code point then waits over 60 years by default',async()=>{
  const s=readFileSync(join(__dirname,'../examples/family.nextyear'),'utf8'),a=[];
  const c=new AbortController();
  await assert.rejects(run(s,{signal:c.signal,partial:x=>a.push(x),out:assert.fail,wait:ms=>{
    a.push(ms);if(ms>63000)c.abort();
  }}),{name:'AbortError'});
  assert.deepEqual(a,[63000,'С',2000000000000]);
});
test('unicode strings are split on code points',async()=>{
  const a=[];
  await run('say длина("☕🎄")\nsay символ("а🎄",1)...\nsay "🎄!"...\nsay floor(7/2)',{
    wait:ms=>a.push(ms),out:x=>a.push(x),partial:x=>a.push(x)
  });
  assert.deepEqual(a,[63000,'2',63000,'🎄',63000,'🎄',2e12,'!',63000,'3']);
});
test('the first line cannot finish before 63 seconds under the real scheduler', async t=>{
  const a=[];
  t.mock.timers.enable({apis:['Date','setTimeout'], now:1700000000000});
  const done=run('say 42',{out:x=>a.push(x)});
  t.mock.timers.tick(60000);
  await Promise.resolve();
  t.mock.timers.tick(2999);
  await Promise.resolve();
  assert.deepEqual(a,[]);
  t.mock.timers.tick(1);
  await done;
  assert.deepEqual(a,['42']);
});
test('terminal ETA crosses midnight, updates, stops and never pollutes a pipe',t=>{
  const bytes=[];
  const now=new Date(2026,3,7,23,59,48).getTime();
  t.mock.timers.enable({apis:['Date','setInterval'],now});
  const tty={isTTY:true,columns:90,write:s=>bytes.push(s)};
  const bar=require('../progress')(tty,true);
  bar.start(2,63000,0);
  assert.match(bytes[0],/Строка 2.*01:03.*08.04.2026 00:00:51/);
  t.mock.timers.tick(1200);
  assert.match(bytes.at(-1),/01:02/);
  bar.stop();
  const n=bytes.length;
  t.mock.timers.tick(500);
  assert.equal(bytes.length,n);
  tty.isTTY=false;
  bar.start(1,2e12,0,true);
  assert.equal(bytes.length,n);
});
test('calculator handles zero and EOF without skipping input',async()=>{
  const src=readFileSync(join(__dirname,'../examples/calculator.nextyear'),'utf8');
  const a=[],numbers=['12','0'];
  await run(src,{wait:()=>{},input:()=>numbers.shift(),out:x=>a.push(x)});
  assert.match(a.at(-1),/ноль/);
  await assert.rejects(run(src,{wait:()=>{},input:()=>undefined}),/End of input/);
});
test('CLI rejects arbitrary execution switches',()=>{
  const r=spawnSync(process.execPath,[join(__dirname,'../cli.js'),'--turbo','-'],{input:'say 42',timeout:3000});
  assert.equal(r.status,1);
});
test('race programs produce the documented answers with real instruction costs',async()=>{
  for(const [name,value] of [['gcd','21'],['factorial','720'],['fibonacci','21']]){
    const src=readFileSync(join(__dirname,'../benchmarks/'+name+'.nextyear'),'utf8');
    const data=require('../benchmarks/results.json').cases.find(c=>c.name===name);
    let elapsed=0;
    const lines=[];
    await run(src,{out:x=>lines.push(x),wait:ms=>elapsed+=ms});
    assert.deepEqual(lines,[value]);
    assert.equal(data.answer,value);
    assert.equal(data.scheduledMs,elapsed);
    assert.equal(data.steps*63000,elapsed);
    assert.equal(data.median.NextYear,undefined);
  }
});

'use strict';
const fs = require('node:fs');
const {join,resolve} = require('node:path');
const {spawnSync} = require('node:child_process');
const {strict:assert} = require('node:assert');
const {run} = require('../engine.js');
const root=resolve(__dirname,'..'),bin=join(root,'dist','tasks'+(process.platform==='win32'?'.exe':''));
fs.mkdirSync(join(root,'dist'),{recursive:true});

function exec(tool,...args){
  const r=spawnSync(tool,args,{cwd:__dirname,encoding:'utf8',timeout:90000,windowsHide:true});
  if(r.error)throw r.error;
  if(r.status!==0)throw Error(r.stderr || tool+' failed');
  return r.stdout.trim();
}
const uv=['uv','run','--offline','--no-project','python','-I'];
async function bench(){
  const data={platform:process.platform+' '+process.arch,node:process.version,rust:exec('rustc','-V'),
    python:exec(...uv,'-V'),uv:exec('uv','-V'),cases:[]};
  exec('rustc','-O','tasks.rs','-o',bin);
  for(const [name,answer] of [['gcd','21'],['factorial','720'],['fibonacci','21']]){
    const src=fs.readFileSync(join(__dirname,name+'.nextyear'),'utf8');
    let delay=0,expected=[];
    // Interpret the same code and total the delays. Never label that sum as wall time.
    const steps=await run(src,{out:x=>expected.push(x),wait:x=>delay+=x});
    assert.deepEqual(expected,[answer]);
    const cmd={Rust:[bin,name],Python:[...uv,'tasks.py',name],
      JavaScript:[process.execPath,'tasks.js',name]};
    const samples={Rust:[],Python:[],JavaScript:[]};
    for(let i=0;i<3;i++)for(const [lang,argv] of Object.entries(cmd)){
      const t=performance.now();
      const value=exec(...argv);
      const ms=performance.now()-t;
      assert.equal(value,answer,lang+' '+name);
      samples[lang].push(+ms.toFixed(2));
      console.log(name,i+1,lang,value,ms.toFixed(2)+' ms');
    }
    data.cases.push({name,answer,steps,scheduledMs:delay,samples});
  }
  for(const d of data.cases){
    d.median=Object.fromEntries(Object.entries(d.samples).map(([k,a])=>[k,[...a].sort((a,b)=>a-b)[1]]));
  }
  fs.writeFileSync(join(root,'dist','results.json'),JSON.stringify(data,null,2)+'\n');
}
bench().catch(err=>{console.error(err);process.exitCode=1});

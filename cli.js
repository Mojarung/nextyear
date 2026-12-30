#!/usr/bin/env node
'use strict';

const {readFileSync}=require('node:fs');
const {createInterface}=require('node:readline');
const {run,compile}=require('./engine.js');
const progress=require('./progress.js');
const {version}=require('./package.json');
const help=[
  'NextYear '+version+' | Mojarung',
  '  nextyear FILE.nextyear    63 seconds per step',
  '  nextyear -                read UTF-8 code from stdin',
  '  nextyear --check FILE     check syntax without running',
  '  Ctrl+C                    cancel a running program'
].join('\n');

async function main(args){
  if(!args.length || args.includes('--help') || args.includes('-h'))return console.log(help);
  if(args.length===1 && args[0]==='--version')return console.log(version);
  const check=args[0]==='--check';
  const file=args[check?1:0];
  if(!file || file.startsWith('--') || args.length!==(check?2:1))throw Error(help);
  const stdin=file==='-';
  const src=readFileSync(stdin?0:file,'utf8');
  if(check){
    compile(src);
    return console.log('Syntax OK');
  }
  const ru=/[а-яё]/iu.test(src) || /^ru/i.test(Intl.DateTimeFormat().resolvedOptions().locale);
  const bar=progress(process.stderr,ru);
  const ctrl=new AbortController();
  const interrupt=()=>ctrl.abort();
  let rl,lines;
  async function input(name){
    bar.stop();
    if(stdin)throw Error('Use a program file for interactive input.');
    if(!rl){
      rl=createInterface({input:process.stdin,crlfDelay:Infinity});
      lines=rl[Symbol.asyncIterator]();
      ctrl.signal.addEventListener('abort',()=>rl.close(),{once:true});
    }
    if(process.stdin.isTTY)process.stderr.write(name+'> ');
    return (await lines.next()).value;
  }
  process.on('SIGINT',interrupt);
  try{
    await run(src,{
      signal:ctrl.signal,input,step:bar.start,
      partial(s){bar.stop();process.stdout.write(s)},
      out(s){bar.stop();console.log(s)}
    });
  }catch(e){
    if(!ctrl.signal.aborted)throw e;
    process.exitCode=130;
  }finally{
    process.off('SIGINT',interrupt);
    bar.stop();
    rl?.close();
    if(rl)process.stdin.pause();
  }
}
main(process.argv.slice(2)).catch(e=>{
  console.error('NextYear — '+e.message);
  process.exitCode=1;
});

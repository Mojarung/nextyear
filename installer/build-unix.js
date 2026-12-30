'use strict';

// Build from the official Node.js distributions already downloaded into argv[2].
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {version} = require('../package.json');
const archive = path.resolve(process.argv[2] || 'dist');
const sha = data=>createHash('sha256').update(data).digest('hex');
const nodes = {
  "darwin-arm64": "61736b6519adcc3142aba5a7cffe0763cd750f96b58a27ea4c95f109d9fe6515",
  "darwin-x64": "e03baed9ebdf74d98987bff133984d3546458ace517fe6669c6e995ff0c61a32",
  "linux-arm64": "445cbe20f8dd106dabd470c81bcb0f7758684dac81dc2b68dffcb8af6de927b5",
  "linux-x64": "1866b4e5a0116e006cdffd40c32980429760613406df18fa5e8900efd0a662cd"
};
process.chdir(path.join(__dirname,'..'));
execFileSync(process.execPath,['bundle.js']);
const template = fs.readFileSync('installer/setup.sh.in','utf8').replaceAll('\r\n','\n').trimEnd()+'\n';
for(const [target,hash] of Object.entries(nodes)){
  const [os,arch]=target.split('-'), system=os==='darwin'?'macos':os;
  const prefix='node-v26.15.1-'+target;
  const file=path.join(archive,prefix+'.tar.gz');
  if (sha(fs.readFileSync(file))!==hash) throw Error('Bad Node.js archive: '+file);
  const tmp=fs.mkdtempSync(path.resolve('dist/unix-'));
  try {
    const dir=path.join(tmp,'app'), runtime=path.join(dir,'runtime');
    fs.mkdirSync(runtime,{recursive:true});
    fs.mkdirSync(path.join(dir,'examples'));
    for (const f of ['cli.js','progress.js','engine.js','values.js','LICENSE','package.json','program.nextyear','dist/NextYear.html'])
      fs.copyFileSync(f,path.join(dir,path.basename(f)));
    for (const f of fs.readdirSync('examples').filter(x=>x.endsWith('.nextyear')))
      fs.copyFileSync('examples/'+f,path.join(dir,'examples',f));
    execFileSync('tar',['-xzf',file,'-C',tmp,prefix+'/bin/node',prefix+'/LICENSE']);
    fs.copyFileSync(path.join(tmp,prefix,'bin/node'),path.join(runtime,'node'));
    fs.copyFileSync(path.join(tmp,prefix,'LICENSE'),path.join(runtime,'LICENSE'));
    fs.writeFileSync(path.join(dir,'nextyear'),'#!/bin/sh\nroot="$HOME/.local/share/nextyear/'+version+'/app"\nexec "$root/runtime/node" "$root/cli.js" "$@"\n');
    const tgz=path.join(tmp,'code.tgz');
    execFileSync('tar',['-czf',tgz,'-C',dir,'.']);
    const data=fs.readFileSync(tgz);
    const script=template.replaceAll('@VERSION@',version).replaceAll('@SYSTEM@',system)
      .replaceAll('@ARCH@',arch).replace('@START@',String(template.split('\n').length)).replace('@SHA@',sha(data));
    const out='dist/NextYear-'+system+'-'+arch+'.sh';
    fs.writeFileSync(out,script);
    fs.appendFileSync(out,data);
    console.log(out,fs.statSync(out).size);
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}

'use strict';

const commands = new Map([
  ['функция','fn'], ['function','fn'], ['верни','return'], ['return','return'],
  ['для','for'], ['for','for'], ['прерви','break'], ['break','break'],
  ['дальше','continue'], ['continue','continue'],
  ['пусть', 'bind'], ['let', 'bind'],
  ['повтори', 'repeat'], ['repeat', 'repeat'],
  ['потом', 'print'], ['later', 'print'],
  ['say', 'print'], ['срочно', 'print'],
  ['nextyear', 'newyear'], ['куранты', 'newyear'],
  ['again', 'repeat'], ['ещё', 'repeat'], ['еще', 'repeat'],
  ['if', 'if'], ['если', 'if'],
  ['ask','ask'], ['спроси','ask'], ['while','while'], ['пока','while'],
  ['else','else'], ['иначе','else']
]);


const values = typeof module !== 'undefined' ? require('./values.js') : NextYearValues;
const rank = new Map([
  ['||',1],['or',1],['или',1],['&&',2],['and',2],['и',2],
  ['==',3],['!=',3],['<',3],['>',3],['<=',3],['>=',3],
  ['+',4],['-',4],['*',5],['/',5],['%',5],['**',7]
]);
function read(env,id) {
  if (env.has(id)) return env.get(id);
  if (id==='true' || id==='истина') return 1;
  if (id==='false' || id==='ложь') return 0;
  throw Error('Still waiting for ' + id + ' to be defined.');
}
async function evaluate(args,ctx) {
  const out=[];
  for (const arg of args) out.push(await arg(ctx));
  return out;
}

// Expressions compile once. Calls run left to right, including any waits inside a function.
function expression(s,calls,line,target) {
  const re = /\s*(?:(\d+(?:\.\d+)?)|("(?:[^"\\]|\\.)*")|([\p{L}_][\p{L}_\d]*)|(\*\*|&&|\|\||==|!=|<=|>=|[-+*/%]=|[-+*/%()<>,\[\]{}:=!]))/uy;
  const t = [];
  while (re.lastIndex < s.length) {
    const m = re.exec(s);
    if (!m) throw Error('Bad expression. Check quotes and operators.');
    if (t.length >= 256) throw Error('Expression too long.');
    t.push(m.slice(1));
  }
  let i=0;
  const peek = () => t[i]?.[3] ?? t[i]?.[2];
  function take(k) {
    if (peek()!==k) throw Error('Expected '+k+'.');
    i++;
  }
  function args(end,keys) {
    const args=[];
    if (peek()!==end) for (;;) {
      if (keys) {
        const str=t[i++]?.[1];
        if (!str) throw Error('Expected a quoted key.');
        const key=JSON.parse(str);
        if (keys.includes(key)) throw Error('Duplicate key.');
        keys.push(key);
        take(':');
      }
      args.push(parse());
      if (peek()!==',') break;
      i++;
    }
    take(end);
    return args;
  }
  function subscript() {
    take('[');
    const index=parse();
    take(']');
    return index;
  }
  function parse(min=1) {
    const [n,str,id,op]=t[i++]||[];
    let left;
    if (n || str) {
      const v = str ? JSON.parse(str) : values.check(Number(n));
      left = () => v;
    } else if (op==='[' || op==='{') {
      const keys=op==='{' ? [] : null;
      const parts=args(keys?'}':']',keys);
      left=async ctx=>{
        const vals=await evaluate(parts,ctx);
        return values.check(keys ? Object.fromEntries(keys.map((k,j)=>[k,vals[j]])) : vals);
      };
    } else if (id && peek()==='(' && id!=='not' && id!=='не') {
      i++;
      const parts=args(')'), builtin=values.functions.get(id);
      if (builtin) {
        if (parts.length<builtin.min || parts.length>builtin.max) throw Error('Wrong arguments: '+id);
      } else calls.push({id,line,arity:parts.length});
      left=async ctx=>{
        const vals=await evaluate(parts,ctx);
        return builtin ? values.check(builtin.fn(...vals)) : ctx.invoke(id,vals);
      };
    } else if (op==='!' || ((id==='не'||id==='not') && i<t.length && ![')',']','}',','].includes(peek()))) {
      const arg=parse(op==='!'?6:3);
      left=async ctx=>Number(!await arg(ctx));
    } else if (id) {
      left=ctx=>read(ctx.vars,id);
    } else if (op==='(') {
      left=parse();
      take(')');
    } else if (op==='-' || op==='+') {
      const arg=parse(6);
      left=async ctx=>values.binary(op,0,await arg(ctx));
    } else throw Error('Expected a value.');
    while (peek()==='[') {
      const a=left, idx=subscript();
      left=async ctx=>values.get(await a(ctx),await idx(ctx));
    }
    while (rank.get(peek())>=min) {
      const k=peek(), p=rank.get(k);
      i++;
      const a=left,b=parse(k==='**'?p:p+1);
      if (p===1) left=async ctx=>Number(Boolean(await a(ctx) || await b(ctx)));
      else if (p===2) left=async ctx=>Number(Boolean(await a(ctx) && await b(ctx)));
      else left=async ctx=>values.binary(k,await a(ctx),await b(ctx));
    }
    return left;
  }
  const indices=[];
  let op;
  if (target) {
    while (peek()==='[') indices.push(subscript());
    op=peek();
    if (!['=','+=','-=','*=','/=','%='].includes(op)) throw Error('Expected assignment.');
    i++;
  }
  const f=parse();
  if (i!==t.length) throw Error('Unexpected text after expression.');
  if (!target || (!indices.length && op==='=')) return f;
  return async ctx=>values.update(read(ctx.vars,target),await evaluate(indices,ctx),op,await f(ctx));
}

function compile(src) {
  if (src.length > 65536) throw Error('Source exceeds 65536 characters.');
  const root = {body: []}, stack = [root];
  const calls=[], defs=new Map();
  const lines = src.split(/\r\n?|\n/);
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i].trim();
    if (!s || s.startsWith('#')) continue;
    if (/^(?:\.\.\.|до\s+завтра|done)$/iu.test(s)) {
      if (stack.length === 1) throw Error('Line ' + (i + 1) + ' — unexpected ' + s);
      stack.pop();
      continue;
    }
    try {
      if (/^(else|иначе)$/iu.test(s)) {
        const n=stack.at(-1);
        if(n.op!=='if' || n.other) throw Error('Unexpected else.');
        n.other=[];
        stack[stack.length-1]={body:n.other, line:n.line};
        continue;
      }
      const letters=s.endsWith('...');
      let end = letters ? s.slice(0,-3) : s;
      while (end.endsWith('!')) end = end.slice(0, -1);
      const row = end.trimEnd();
      const m = /^([\p{L}_][\p{L}_\d]*)(.*)$/u.exec(row);
      if (!m) throw Error('Expected a command or assignment.');
      const id = m[1], rest = m[2].trimStart();
      const set = /^(?:[-+*/%]=|=(?!=))/.test(rest) || m[2].startsWith('[');
      const word = id.toLowerCase().replace(/(.)\1+/gu, '$1');
      const op = set ? 'set' : commands.get(word);
      const jump = op==='break' || op==='continue';
      if (jump && (rest || !stack.some(b=>['repeat','while','for'].includes(b.op)))) throw Error('Expected a loop.');
      if (op==='return' && !stack.some(b=>b.op==='fn')) throw Error('Return outside a function.');
      if (!op || (!jump && !set && !/^\s/u.test(m[2]))) throw Error('Unknown command or missing space after ' + id + '.');
      if (op==='else' || (letters && op!=='print')) throw Error('Unexpected suffix or branch.');
      const cost = 1 + (set ? 0 : id.length - word.length) + s.length - end.length - (letters ? 3 : 0);
      if (op==='ask' && !/^[\p{L}_][\p{L}_\d]*$/u.test(rest)) throw Error('Expected a variable.');
      const n = {op, id:op==='ask'?rest:id, cost, letters, line:i+1};
      let expr = rest;
      if (op==='fn') {
        const f=/^([\p{L}_][\p{L}_\d]*)\s*\(([^()]*)\)$/u.exec(rest);
        if (!f || stack.length!==1) throw Error('Expected a top-level function name(parameters).');
        n.id=f[1];
        n.params=f[2].trim() ? f[2].split(',').map(p=>p.trim()) : [];
        if (defs.has(n.id) || values.functions.has(n.id) || ['not','не'].includes(n.id))
          throw Error('Function name already in use: '+n.id);
        if (new Set(n.params).size!==n.params.length || n.params.some(p=>!/^[\p{L}_][\p{L}_\d]*$/u.test(p)))
          throw Error('Invalid or duplicate parameter.');
        defs.set(n.id,n);
      }
      if (op==='for') {
        const f=/^([\p{L}_][\p{L}_\d]*)\s+(?:из|in)\s+(.+)$/iu.exec(rest);
        if (!f) throw Error('Expected «для x из списка» or «for x in items».');
        n.index=f[1];
        expr=f[2];
      }
      if (op === 'bind') {
        const a = /^([\p{L}_][\p{L}_\d]*)\s+(?:будет|be)\s+(.+)$/iu.exec(rest);
        if (!a) throw Error('Expected «пусть имя будет значение» or «let name be value».');
        n.op = 'set';
        n.id = a[1];
        expr = a[2];
      }
      if (op === 'repeat') {
        const a = /^(.*\S)\s+(?:как|as)\s+([\p{L}_][\p{L}_\d]*)$/iu.exec(rest);
        if (a) {
          expr = a[1];
          n.index = a[2];
        }
      }
      if (op!=='ask' && op!=='fn' && !jump) n.val=expression(expr,calls,n.line,set?id:null);
      stack.at(-1).body.push(n);
      if (['if','repeat','while','for','fn'].includes(op)) {
        if (stack.length > 32) throw Error('Too many nested blocks.');
        n.body = [];
        stack.push(n);
      }
    } catch (e) {
      throw Error('Line ' + (i + 1) + ' — ' + e.message);
    }
  }
  if (stack.length > 1) throw Error('Line ' + stack.at(-1).line + ' — close the block with «до завтра», done or ...');
  for (const {id,line,arity} of calls) {
    if (defs.get(id)?.params.length!==arity)
      throw Error('Line '+line+' — unknown function or wrong arguments: '+id);
  }
  return root.body;
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', stop);
      resolve();
    }, ms);
    function stop() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal?.addEventListener('abort', stop, {once:true});
  });
}

// A single setTimeout cannot reliably hold a year's worth of milliseconds.
async function midnight(years, signal) {
  const date = new Date();
  const start = new Date(date.getFullYear() + years, 0, 1).getTime();
  for (;;) {
    signal?.throwIfAborted();
    const ms = start - Date.now();
    if (ms <= 0) return;
    await sleep(Math.min(ms, 60000), signal);
  }
}

// Long waits cannot fit into one setTimeout on Node or in a browser.
async function pause(ms,signal) {
  while (ms > 0) {
    signal?.throwIfAborted();
    const chunk=Math.min(ms,60000);
    await sleep(chunk,signal);
    ms-=chunk;
  }
}

async function run(src, {out = console.log, wait = pause, signal, step,
  january = midnight, partial, input} = {}) {
  const program = compile(src), globals = new Map();
  const defs = new Map(program.filter(n=>n.op==='fn').map(n=>[n.id,n]));
  let count=0, depth=0;
  async function invoke(id,args) {
    if (depth>=64) throw Error('Maximum call depth is 64.');
    const fn=defs.get(id), vars=new Map(globals);
    fn.params.forEach((name,i)=>vars.set(name,args[i]));
    depth++;
    try {
      const result=await block(fn.body,{vars,invoke});
      if (!result) throw Error('Function '+id+' finished without returning a value.');
      return result.value;
    } finally { depth--; }
  }
  async function block(body,ctx) {
    const env=ctx.vars;
    for (const n of body) do {
      if (n.op==='fn') break;
      signal?.throwIfAborted();
      const years = Number(n.op==='newyear');
      const ms = (n.cost - years) * 63000;
      step?.(n.line, ms, years, false, n.op==='ask');
      signal?.throwIfAborted();
      if (years) await january(years, signal);
      if (ms) await wait(ms, signal);
      signal?.throwIfAborted();
      count++;
      if (n.op==='break' || n.op==='continue') return n;
      let v;
      try {
        if (n.op==='ask') {
          if (!input) throw Error('Input is unavailable.');
          v=await input(n.id,signal);
          if (typeof v!=='string') throw Error('End of input.');
          if (v.length>65536) throw Error('Input too long.');
        } else v=await n.val(ctx);
        signal?.throwIfAborted();
        if (n.op==='repeat' && (!Number.isSafeInteger(v) || v<0 || v>10000))
          throw Error('Repeat count must be an integer from 0 to 10000.');
        if (n.op==='for') v=values.items(v);
      } catch (e) {
        signal?.throwIfAborted();
        if (/^Line \d+ —/.test(e.message)) throw e;
        throw Error('Line '+n.line+' — '+e.message);
      }
      if (n.op==='return') return {op:'return',value:v};
      if (n.op==='set' || n.op==='ask') env.set(n.id, v);
      if (n.letters) {
        const chars=Array.from(values.text(v));
        const gap=2_000_000_000_000;
        for(let i=0;i<chars.length-1;i++){
          partial?.(chars[i]);
          step?.(n.line,gap,0,true);
          await wait(gap,signal);
          signal?.throwIfAborted();
        }
        out(partial ? chars.at(-1)??'' : values.text(v));
      } else if (n.op==='print'||n.op==='newyear') out(values.text(v));
      if (n.op==='if') {
        const jump=await block(v?n.body:n.other||[],ctx);
        if (jump) return jump;
      }
      if (n.op==='while') {
        if (!v) break;
        const jump=await block(n.body,ctx);
        if (jump?.op==='break') break;
        if (jump?.op==='return') return jump;
      }
      if ((n.op==='repeat'||n.op==='for') && n.body.length) {
        const key=n.index, prev=env.get(key), each=n.op==='for';
        const length=each?v.length:v;
        try {
          for (let i=0;i<length;i++) {
            if (key) env.set(key,each?v[i]:i+1);
            const jump=await block(n.body,ctx);
            if (jump?.op==='break') break;
            if (jump?.op==='return') return jump;
          }
        } finally {
          if (key) {
            if (prev===undefined) env.delete(key);
            else env.set(key,prev);
          }
        }
      }
    } while (n.op==='while');
  }
  await block(program,{vars:globals,invoke});
  return count;
}

if (typeof module !== 'undefined') module.exports = {run, compile};

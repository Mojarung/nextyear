'use strict';

const commands = new Map([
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

function builtin(name, args) {
  function number(s) {
    if (!String(s).trim() || !Number.isFinite(Number(s))) throw Error('Expected a number.');
    return Number(s);
  }
  function at(s,i) {
    const a=Array.from(String(s));
    if (!Number.isInteger(i) || i<0 || i>=a.length) throw Error('Index out of bounds.');
    return a[i];
  }
  const f = new Map([
    ['number', number], ['число', number], ['text', String], ['текст', String],
    ['len', s=>Array.from(String(s)).length], ['длина', s=>Array.from(String(s)).length],
    ['floor', x=>Math.floor(number(x))], ['целое', x=>Math.floor(number(x))],
    ['at', at], ['символ', at]
  ]).get(name);
  if (!f || args.length!==f.length) throw Error('Unknown function or wrong arguments: '+name);
  return env=>f(...args.map(arg=>arg(env)));
}

// Parse once, even if a loop is going to take all winter.
function expression(s) {
  const re = /\s*(?:(\d+(?:\.\d+)?)|("(?:[^"\\]|\\.)*")|([\p{L}_][\p{L}_\d]*)|(==|!=|<=|>=|[-+*/%()<>,]))/uy;
  const t = [];
  while (re.lastIndex < s.length) {
    const m = re.exec(s);
    if (!m) throw Error('Bad expression. Check quotes and operators.');
    if (t.length >= 256) throw Error('Expression too long.');
    t.push(m.slice(1));
  }
  const rank = new Map([['==',1],['!=',1],['<',1],['>',1],['<=',1],['>=',1],
    ['+',2],['-',2],['*',3],['/',3],['%',3]]);
  let i = 0;
  function parse(min = 1) {
    const [n, str, id, op] = t[i++] || [];
    let left;
    if (n || str) {
      const v = str ? JSON.parse(str) : Number(n);
      if (n && !Number.isFinite(v)) throw Error('Number too large.');
      left = () => v;
    } else if (id && t[i]?.[3] === '(') {
      i++;
      const args=[parse()];
      while (t[i]?.[3]===',') { i++; args.push(parse()); }
      if (t[i++]?.[3]!==')') throw Error('Missing ).');
      left=builtin(id,args);
    } else if (id) {
      left = env => {
        if (!env.has(id)) throw Error('Still waiting for ' + id + ' to be defined.');
        return env.get(id);
      };
    } else if (op === '(') {
      left = parse();
      if (t[i++]?.[3] !== ')') throw Error('Missing ).');
    } else if (op === '-') {
      const a = parse(4);
      left = env => binary('-', 0, a(env));
    } else throw Error('Expected a value.');
    while (rank.get(t[i]?.[3]) >= min) {
      const k = t[i++][3], a = left, b = parse(rank.get(k) + 1);
      left = env => binary(k, a(env), b(env));
    }
    return left;
  }
  const f = parse();
  if (i !== t.length) throw Error('Unexpected text after expression.');
  return f;
}

function binary(k, a, b) {
  if (k === '==') return Number(a === b);
  if (k === '!=') return Number(a !== b);
  if (k === '+' && (typeof a === 'string' || typeof b === 'string')) {
    if (String(a).length + String(b).length > 65536) throw Error('String too long.');
    return a + b;
  }
  if (typeof a !== 'number' || typeof b !== 'number') throw Error('Expected numbers.');
  if ((k === '/' || k === '%') && !b) throw Error('Even eternity cannot divide by zero.');
  let x;
  switch (k) {
    case '<': return Number(a < b);
    case '>': return Number(a > b);
    case '<=': return Number(a <= b);
    case '>=': return Number(a >= b);
    case '+': x = a + b; break;
    case '-': x = a - b; break;
    case '*': x = a * b; break;
    case '/': x = a / b; break;
    case '%': x = a % b; break;
  }
  if (!Number.isFinite(x)) throw Error('Number too large.');
  return x;
}

function compile(src) {
  if (src.length > 65536) throw Error('Source exceeds 65536 characters.');
  const root = {body: []}, stack = [root];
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
      const set = rest.startsWith('=') && !rest.startsWith('==');
      const word = id.toLowerCase().replace(/(.)\1+/gu, '$1');
      const op = set ? 'set' : commands.get(word);
      if (!op || (!set && !/^\s/u.test(m[2]))) throw Error('Unknown command or missing space after ' + id + '.');
      if (op==='else' || (letters && op!=='print')) throw Error('Unexpected suffix or branch.');
      const cost = 1 + (set ? 0 : id.length - word.length) + s.length - end.length - (letters ? 3 : 0);
      if (op==='ask' && !/^[\p{L}_][\p{L}_\d]*$/u.test(rest)) throw Error('Expected a variable.');
      const n = {op, id:op==='ask'?rest:id, cost, letters, line:i+1};
      let expr = set ? rest.slice(1).trim() : rest;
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
      n.val = op==='ask' ? null : expression(expr);
      stack.at(-1).body.push(n);
      if (op === 'if' || op === 'repeat' || op === 'while') {
        if (stack.length > 32) throw Error('Too many nested blocks.');
        n.body = [];
        stack.push(n);
      }
    } catch (e) {
      throw Error('Line ' + (i + 1) + ' — ' + e.message);
    }
  }
  if (stack.length > 1) throw Error('Line ' + stack.at(-1).line + ' — close the block with «до завтра», done or ...');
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
  const env = new Map();
  let count = 0;
  async function block(body) {
    for (const n of body) do {
      signal?.throwIfAborted();
      const years = Number(n.op==='newyear');
      const ms = (n.cost - years) * 63000;
      step?.(n.line, ms, years, false, n.op==='ask');
      signal?.throwIfAborted();
      if (years) await january(years, signal);
      if (ms) await wait(ms, signal);
      signal?.throwIfAborted();
      count++;
      let v;
      try {
        if(n.op==='ask'){
          if(!input) throw Error('Input is unavailable.');
          v=await input(n.id,signal);
          signal?.throwIfAborted();
          if(typeof v!=='string') throw Error('End of input.');
          if(v.length>65536)throw Error('Input too long.');
        }else v = n.val(env);
        if (n.op === 'repeat' && (!Number.isSafeInteger(v) || v < 0 || v > 10000))
          throw Error('Repeat count must be an integer from 0 to 10000.');
      } catch (e) {
        signal?.throwIfAborted();
        throw Error('Line ' + n.line + ' — ' + e.message);
      }
      if (n.op==='set' || n.op==='ask') env.set(n.id, v);
      if (n.letters) {
        const chars=Array.from(String(v));
        const gap=2_000_000_000_000;
        for(let i=0;i<chars.length-1;i++){
          partial?.(chars[i]);
          step?.(n.line,gap,0,true);
          await wait(gap,signal);
          signal?.throwIfAborted();
        }
        out(partial ? chars.at(-1)??'' : String(v));
      }else if (n.op==='print'||n.op==='newyear') out(String(v));
      if (n.op==='if') await block(v?n.body:n.other||[]);
      if (n.op==='while') {
        if(!v) break;
        await block(n.body);
      }
      if (n.op === 'repeat' && n.body.length) {
        const key = n.index, prev = env.get(key);
        for (let i = 1; i <= v; i++) {
          if (key) env.set(key, i);
          await block(n.body);
        }
        if (key) {
          if (prev === undefined) env.delete(key);
          else env.set(key, prev);
        }
      }
    } while (n.op==='while');
  }
  await block(compile(src));
  return count;
}

if (typeof module !== 'undefined') module.exports = {run, compile};

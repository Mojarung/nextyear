'use strict';

const commands = new Map([
  ['say', 'print'], ['срочно', 'print'],
  ['nextyear', 'newyear'], ['куранты', 'newyear'],
  ['again', 'repeat'], ['ещё', 'repeat'], ['еще', 'repeat'],
  ['if', 'if'], ['если', 'if']
]);

// Parse once, even if a loop is going to take all winter.
function expression(s) {
  const re = /\s*(?:(\d+(?:\.\d+)?)|("(?:[^"\\]|\\.)*")|([\p{L}_][\p{L}_\d]*)|(==|!=|<=|>=|[-+*/%()<>]))/uy;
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
    if (s === '...') {
      if (stack.length === 1) throw Error('Line ' + (i + 1) + ' — unexpected ...');
      stack.pop();
      continue;
    }
    try {
      let end = s;
      while (end.endsWith('!')) end = end.slice(0, -1);
      const row = end.trimEnd();
      const m = /^([\p{L}_][\p{L}_\d]*)(.*)$/u.exec(row);
      if (!m) throw Error('Expected a command or assignment.');
      const id = m[1], rest = m[2].trimStart();
      const set = rest.startsWith('=') && !rest.startsWith('==');
      const word = id.toLowerCase().replace(/(.)\1+/gu, '$1');
      const op = set ? 'set' : commands.get(word);
      if (!op || (!set && !/^\s/u.test(m[2]))) throw Error('Unknown command or missing space after ' + id + '.');
      const cost = 1 + (set ? 0 : id.length - word.length) + s.length - end.length;
      const val = expression(set ? rest.slice(1).trim() : rest);
      const n = {op, id, val, cost, line:i+1};
      stack.at(-1).body.push(n);
      if (op === 'if' || op === 'repeat') {
        if (stack.length > 32) throw Error('Too many nested blocks.');
        n.body = [];
        stack.push(n);
      }
    } catch (e) {
      throw Error('Line ' + (i + 1) + ' — ' + e.message);
    }
  }
  if (stack.length > 1) throw Error('Line ' + stack.at(-1).line + ' — close the block with ...');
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

async function run(src, {out = console.log, fast = false, wait = sleep, signal, step, january = midnight} = {}) {
  const env = new Map();
  let count = 0;
  async function block(body) {
    for (const n of body) {
      signal?.throwIfAborted();
      const years = n.op === 'newyear' ? (fast ? 2 : 1) : 0;
      const ms = (n.cost - Number(years > 0)) * (fast ? 2000 : 1000);
      step?.(n.line, ms, years);
      signal?.throwIfAborted();
      if (years) await january(years, signal);
      if (ms) await wait(ms, signal);
      signal?.throwIfAborted();
      count++;
      let v;
      try {
        v = n.val(env);
        if (n.op === 'repeat' && (!Number.isSafeInteger(v) || v < 0 || v > 10000))
          throw Error('Repeat count must be an integer from 0 to 10000.');
      } catch (e) {
        throw Error('Line ' + n.line + ' — ' + e.message);
      }
      if (n.op === 'set') env.set(n.id, v);
      if (n.op === 'print' || n.op === 'newyear') out(String(v));
      if (n.op === 'if' && v) await block(n.body);
      if (n.op === 'repeat' && n.body.length)
        for (let i = 0; i < v; i++) await block(n.body);
    }
  }
  await block(compile(src));
  return count;
}

if (typeof module !== 'undefined') module.exports = {run, compile};

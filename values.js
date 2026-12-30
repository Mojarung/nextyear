'use strict';

// The CLI and the offline editor share the same closed set of operations.
// Lists and records are values. Only copy the path changed by an assignment.
const NextYearValues = (() => {
  const list = Array.isArray;
  const dict = x => typeof x === 'object' && !list(x);
  const text = x => typeof x === 'object' ? JSON.stringify(x) : String(x);
  const limits = new WeakMap();
  function check(x) {
    if (typeof x === 'number' && !Number.isFinite(x)) throw Error('Number too large or undefined.');
    if (typeof x === 'string' && x.length > 65536) throw Error('String too long.');
    if (typeof x !== 'object' || limits.has(x)) return x;
    const a = list(x), keys = Object.keys(x);
    if (keys.length > 10000) throw Error('Collection exceeds 10000 entries.');
    let size = 2, depth = 1;
    for (const k of keys) {
      const v = x[k], child = limits.get(v);
      size += (child ? child.size : JSON.stringify(v).length) + 1;
      if (!a) size += JSON.stringify(k).length + 1;
      if (child) depth = Math.max(depth, 1 + child.depth);
      if (size > 65536 || depth > 32) throw Error('Collection too large or too deeply nested.');
    }
    limits.set(x, {size, depth});
    return x;
  }
  function num(x) {
    if (typeof x !== 'number') throw Error('Expected numbers.');
    return x;
  }
  function integer(x) {
    if (!Number.isSafeInteger(x)) throw Error('Expected an integer.');
    return x;
  }
  function string(x) {
    if (typeof x !== 'string') throw Error('Expected text.');
    return x;
  }
  function array(x) {
    if (!list(x)) throw Error('Expected a list.');
    return x;
  }
  function record(x) {
    if (!dict(x)) throw Error('Expected a dictionary.');
    return x;
  }
  const seq = x => list(x) ? x : Array.from(string(x));
  const items = x => dict(x) ? Object.keys(x) : seq(x);
  function index(x,k) {
    if (dict(x)) return string(k);
    let i = integer(k);
    if (i < 0) i += x.length;
    if (i < 0 || i >= x.length) throw Error('Index out of bounds.');
    return i;
  }
  function get(x,k) {
    const a = dict(x) ? x : seq(x);
    const i = index(a,k);
    if (!Object.hasOwn(a,i)) throw Error('Unknown key: '+i);
    return a[i];
  }
  function update(x,keys,op,v,i=0) {
    if (i === keys.length) return op === '=' ? v : binary(op[0],x,v);
    const a = dict(x) ? {...x} : array(x).slice();
    const k = index(a,keys[i]);
    if (!Object.hasOwn(a,k) && (op !== '=' || i+1 !== keys.length)) throw Error('Unknown key: '+k);
    const next = update(Object.hasOwn(a,k) ? a[k] : undefined, keys,op,v,i+1);
    Object.defineProperty(a,k,{value:next,enumerable:true,writable:true,configurable:true});
    return check(a);
  }
  function equal(a,b) {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || list(a) !== list(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k) && equal(a[k],b[k]));
  }
  function binary(k,a,b) {
    if (k === '==' || k === '!=') return Number(equal(a,b) === (k === '=='));
    if (k === '+' && list(a) && list(b)) return check(a.concat(b));
    if (k === '+' && (typeof a === 'string' || typeof b === 'string')) return check(text(a)+text(b));
    if (k === '*' && typeof a === 'string') {
      if (integer(b)<0 || a.length*b>65536) throw Error('Invalid string length.');
      return a ? a.repeat(b) : '';
    }
    num(a); num(b);
    if ((k === '/' || k === '%') && !b) throw Error('Even eternity cannot divide by zero.');
    switch (k) {
      case '<': return Number(a < b);
      case '>': return Number(a > b);
      case '<=': return Number(a <= b);
      case '>=': return Number(a >= b);
      case '+': return check(a+b);
      case '-': return check(a-b);
      case '*': return check(a*b);
      case '/': return check(a/b);
      case '%': return check(a%b);
      case '**': return check(a**b);
    }
    throw Error('Unknown operator.');
  }

  function range(a,b,step=1) {
    if (b===undefined) { b=a; a=0; }
    integer(a); integer(b); integer(step);
    if (!step) throw Error('Range step cannot be zero.');
    const n=Math.max(0,Math.ceil((b-a)/step));
    if (n>10000) throw Error('Range exceeds 10000 entries.');
    return Array.from({length:n},(_,i)=>a+i*step);
  }
  function split(x,d) {
    string(x); string(d);
    return d ? x.split(d,10001) : Array.from(x);
  }
  function join(a,d) {
    array(a); string(d);
    if ((a.length-1)*d.length>65536) throw Error('String too long.');
    return a.map(text).join(d);
  }
  function find(x,sub) {
    if (list(x)) return x.findIndex(v=>equal(v,sub));
    const i = string(x).indexOf(string(sub));
    return i<0 ? -1 : Array.from(x.slice(0,i)).length;
  }
  function sum(a) { return array(a).reduce((s,x)=>check(s+num(x)),0); }
  function numbers(args) {
    const a = args.length===1 && list(args[0]) ? args[0] : args;
    if (!a.length) throw Error('Expected at least one number.');
    return a.map(num);
  }
  const functions = new Map();
  function add(names,fn,min=fn.length,max=min) {
    for (const name of names.split(' ')) functions.set(name,{fn,min,max});
  }
  add('number число',x=>{
    if (typeof x==='object' || !String(x).trim() || !Number.isFinite(Number(x))) throw Error('Expected a number.');
    return Number(x);
  });
  add('text текст',text);
  add('floor целое',x=>Math.floor(functions.get('number').fn(x)));
  add('ceil вверх',x=>Math.ceil(num(x)));
  add('round округлить',(x,n=0)=>{
    if (integer(n)<0 || n>15) throw Error('Expected 0 to 15 decimal places.');
    return Number(num(x).toFixed(n));
  },1,2);
  add('sqrt корень',x=>Math.sqrt(num(x)));
  add('abs модуль',x=>Math.abs(num(x)));
  add('min минимум',(...args)=>Math.min(...numbers(args)),1,256);
  add('max максимум',(...args)=>Math.max(...numbers(args)),1,256);
  add('sum сумма',sum);
  add('avg среднее',a=>sum(a)/a.length);
  add('len длина',x=>items(typeof x==='number'?String(x):x).length);
  add('at символ',(x,k)=>get(typeof x==='number'?String(x):x,k));
  add('range диапазон',range,1,3);
  add('append добавить',(a,x)=>[...array(a),x]);
  add('insert вставить',(a,i,v)=>{
    const b=array(a).slice();
    b.splice(i===b.length ? i : index(b,i),0,v);
    return b;
  });
  add('remove удалить',(x,k)=>{
    const i=index(x,k);
    if (dict(x)) {
      if (!Object.hasOwn(x,i)) throw Error('Unknown key: '+i);
      const d={...x}; delete d[i]; return d;
    }
    const a=array(x).slice(); a.splice(i,1); return a;
  });
  add('keys ключи',x=>Object.keys(record(x)));
  add('values значения',x=>Object.values(record(x)));
  add('get взять',(x,k,v)=>Object.hasOwn(record(x),string(k)) ? x[k] : v);
  add('sort сортировать',x=>{
    const a=array(x).slice();
    if (a.every(v=>typeof v==='number')) return a.sort((a,b)=>a-b);
    if (a.every(v=>typeof v==='string')) return a.sort();
    throw Error('Sort a list of numbers or a list of strings.');
  });
  add('slice срез',(x,a,b)=>{
    const r=seq(x).slice(integer(a),b===undefined ? b : integer(b));
    return list(x) ? r : r.join('');
  },2,3);
  add('reverse обратить',x=>list(x) ? x.slice().reverse() : seq(x).reverse().join(''));
  add('find найти',find);
  add('contains содержит',(x,k)=>Number(dict(x) ? Object.hasOwn(x,string(k)) : find(x,k)>=0));
  add('count количество',(x,k)=>{
    if (list(x)) return x.filter(v=>equal(v,k)).length;
    if (!string(k)) throw Error('Empty search string.');
    return string(x).split(k).length-1;
  });
  add('split разбить',split);
  add('join соединить',join);
  add('replace заменить',(s,from,to)=>{
    if (!string(from)) throw Error('Empty search string.');
    return join(string(s).split(from),to);
  });
  add('trim обрезать',x=>string(x).trim());
  add('lower низ',x=>string(x).toLowerCase());
  add('upper верх',x=>string(x).toUpperCase());
  return {functions,check,get,items,update,binary,text};
})();
if (typeof module !== 'undefined') module.exports = NextYearValues;

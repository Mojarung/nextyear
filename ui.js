'use strict';

const $ = id => document.getElementById(id);
const src = $('src'), result = $('result'), statusBox = $('status');
const examples = {
  hello: 'say "3..."\nsay "2..."\nsay "1..."\nsaaay "Happy New Year!"',
  count: 'секунд = 3\nещё секунд\n  срочно секунд\n  секунд = секунд - 1\n...\nесли секунд == 0\n  срооочно "С Новым годом!"!!\n...',
  rehearsal: 'ср' + 'о'.repeat(12) + 'чно "Сыр!"',
  year: 'nextyear "Сыр!"'
};
const drafts = {...examples};
const text = {
  syntax:['Syntax','Синтаксис'], terminal:['Terminal','Терминал'],
  tag:['The programming language of the new year.','Язык программирования нового года.'],
  tip:['Every extra letter in a command or trailing ! adds one second.','Лишняя буква в команде или ! в конце строки добавляют по секунде.'],
  idle:['Ready when you are.','Жду запуска.'], done:['Done. Already?','Уже всё?'],
  error:['Error','Ошибка'], run:['Run','Запустить'], stop:['Stop','Стоп'],
  hint:['Twice as slow','Вдвое медленнее'], stopped:['Stopped.','Остановлено.'],
  line:['Line','Строка'], waiting:['Waiting until Jan 1, ','Жду 1 января '], sec:['s','с'],
  example:['Select a file','Выбрать файл'], code:['Code','Код'], save:['Download code','Скачать код'],
  close:['Close','Закрыть'], empty:['No code. A new speed record.','Пусто. Новый рекорд скорости.']
};
const doc = [
  ['say "Hi!"   /   срочно "Привет!"','Print after one second. # starts a full-line comment.','Вывести через секунду. Для комментария начни строку с #.'],
  ['saaay "Hi!"!!','Two extra letters and two bangs outside the quotes make five seconds. --fast doubles the wait.','Две лишние буквы и два знака за кавычками дают пять секунд. Флаг --fast удваивает ожидание.'],
  ['год = 2026 + 1','Assign a value. Math uses + - * / % and parentheses. Join text with +.','Присвоить значение. Доступны + - * / % и скобки. Строки можно сложить через +.'],
  ['again 3   /   ещё 3','Repeat the following lines. Close each block with ... on its own line.','Повторить следующие строки. Закрой каждый блок отдельной строкой с тремя точками.'],
  ['if год == 2027   /   если год == 2027','Run a block if true. Comparisons use == != < > <= >=.','Выполнить блок, если условие верно. Сравнения через == != < > <= >=.'],
  ['nextyear "Сыр!"   /   куранты "Сыр!"','Print at the next local New Year. Keep this page open. With --fast it skips another year. Try rehearsal.nextyear for a 12-second version.','Вывести в ближайшую новогоднюю полночь по местным часам. Оставь страницу открытой. С --fast пропускаем ещё год. В rehearsal.nextyear ожидание займёт 12 секунд.']
];
let ru = /^ru\b/i.test(navigator.language), key = 'hello', active = null;
const tr = k => text[k][Number(ru)];
const filename = () => $('example').selectedOptions[0].textContent;
function setStatus(s, error = false) {
  statusBox.classList.toggle('error', error);
  statusBox.textContent = s;
}
function reset() {
  $('prompt').textContent = 'nextyear ' + ($('fast').checked ? '--fast ' : '') + filename();
  result.textContent = '';
  $('clock').textContent = '0.0 ' + tr('sec');
  $('hint').textContent = $('fast').checked ? tr('hint') : '';
  setStatus(tr('idle'));
}
function language() {
  document.documentElement.lang = ru ? 'ru' : 'en';
  document.querySelectorAll('[data-i]').forEach(e => e.textContent = tr(e.dataset.i));
  $('lang').textContent = ru ? 'EN' : 'RU';
  $('label').textContent = tr('run');
  $('save').title = tr('save');
  $('save').setAttribute('aria-label', tr('save'));
  $('example').setAttribute('aria-label', tr('example'));
  src.setAttribute('aria-label', tr('code'));
  document.querySelector('dialog button').setAttribute('aria-label', tr('close'));
  $('doc').replaceChildren();
  for (const row of doc) {
    const code = document.createElement('code'), p = document.createElement('p');
    code.textContent = row[0];
    p.textContent = row[ru ? 2 : 1];
    $('doc').append(code,p);
  }
  reset();
}
function align() {
  $('paint').scrollTop = $('nums').scrollTop = src.scrollTop;
  $('paint').scrollLeft = src.scrollLeft;
}
function lines(current = 0) {
  $('nums').textContent = '';
  const count = src.value.split('\n').length;
  const nums = Array.from({length:count}, (_,i) => String(i+1));
  if (current) nums[current-1] = '<b>' + current + '</b>';
  $('nums').innerHTML = nums.join('\n') + '\n ';
  align();
}
function paint() {
  const box = $('paint');
  box.replaceChildren();
  const pattern = /(^[ \t]*#.*)|("(?:[^"\\\n]|\\.)*")|([\p{L}_][\p{L}\d_]*)|(\d+)|(!+$)/gmu;
  let i = 0;
  for (const m of src.value.matchAll(pattern)) {
    box.append(src.value.slice(i, m.index));
    const s = document.createElement('span');
    s.className = m[1]?'comment':m[2]?'str':m[4]?'num':m[5]?'delay':
      commands.has(m[3].toLowerCase().replace(/(.)\1+/gu,'$1'))?'kw':'';
    s.textContent = m[0];
    box.append(s);
    i = m.index + m[0].length;
  }
  box.append(src.value.slice(i) + '\n ');
  lines();
}
function loadExample() {
  key = $('example').value;
  src.value = drafts[key];
  src.scrollTop = src.scrollLeft = 0;
  paint();
  reset();
}
function lock(on) {
  src.readOnly = on;
  for (const id of ['example','fast','lang']) $(id).disabled = on;
  $('go').classList.toggle('stop',on);
  $('label').textContent = tr(on ? 'stop' : 'run');
}
async function start() {
  if (active) {
    active.abort();
    return;
  }
  active = new AbortController();
  const signal = active.signal;
  lock(true);
  reset();
  const t = performance.now();
  function tick() {
    $('clock').textContent = ((performance.now()-t)/1000).toFixed(1)+' '+tr('sec');
  }
  const timer = setInterval(tick,100);
  try {
    const n = await run(src.value, {
      signal, fast:$('fast').checked,
      step(line, ms, years) {
        lines(line);
        const target = years ? tr('waiting') + (new Date().getFullYear()+years) :
          tr('line')+' '+line+' · '+ms/1000+' '+tr('sec');
        setStatus(target+'…');
      },
      out(value) {
        result.textContent = (result.textContent + value + '\n').slice(-65536);
        result.parentElement.scrollTop = result.parentElement.scrollHeight;
      }
    });
    setStatus(tr(n ? 'done' : 'empty'));
  } catch(e) {
    if (signal.aborted) setStatus(tr('stopped'));
    else setStatus(tr('error')+' — '+e.message, true);
  } finally {
    clearInterval(timer);
    tick();
    lines();
    lock(false);
    active = null;
  }
}
$('example').onchange = loadExample;
$('fast').onchange = reset;
$('lang').onclick = () => {ru = !ru; language()};
$('guide').onclick = () => $('manual').showModal();
$('go').onclick = start;
$('save').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([src.value], {type:'text/plain;charset=utf-8'}));
  a.download = filename();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
};
src.oninput = () => {drafts[key] = src.value; paint(); reset()};
src.onscroll = align;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !$('manual').open && !e.repeat) {
    e.preventDefault();
    start();
  }
});
language();
loadExample();

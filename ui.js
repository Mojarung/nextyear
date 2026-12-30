'use strict';

const $ = id => document.getElementById(id);
const src = $('src'), result = $('result'), statusBox = $('status');
const examples = {
  budget: "# Сколько потратили и сколько осталось\nпусть бюджет будет 3000\nтраты = [420, 890, 190]\nтраты = добавить(траты, 250)\nпотом \"Потрачено \" + сумма(траты)\nпотом \"Осталось \" + (бюджет - сумма(траты))\nпотом \"В среднем \" + среднее(траты)",
  words: "# Введи слова через пробел\nспроси строка\nчастоты = {}\nдля слово из разбить(низ(строка), \" \")\n  если слово == \"\"\n    дальше\n  до завтра\n  частоты[слово] = взять(частоты, слово, 0) + 1\nдо завтра\nдля слово из сортировать(ключи(частоты))\n  потом слово + \" × \" + частоты[слово]\nдо завтра",
  cart: "function total(cart)\n  cost = 0\n  for item in cart\n    cost += item[\"price\"] * item[\"qty\"]\n  done\n  return cost\ndone\n\ncart = [{\"price\": 14, \"qty\": 2}, {\"price\": 5, \"qty\": 3}]\ncart[0][\"qty\"] += 1\nlater \"Total \" + total(cart)",
  primes: "функция простое(n)\n  если n < 2\n    верни 0\n  до завтра\n  для d из диапазон(2, целое(корень(n)) + 1)\n    если n % d == 0\n      верни 0\n    до завтра\n  до завтра\n  верни 1\nдо завтра\n\nответ = []\nдля n из диапазон(2, 21)\n  если простое(n)\n    ответ = добавить(ответ, n)\n  до завтра\nдо завтра\nпотом соединить(ответ, \", \")",
  ru: "пусть дел будет 3\nповтори дел как n\n  потом n + \". Начну завтра\"\nдо завтра",
  en: "let tasks be 3\nrepeat tasks as n\n  later n + \". Tomorrow.\"\ndone",
  hello: 'say "3..."\nsay "2..."\nsay "1..."\nsaaay "Happy New Year!"',
  count: 'секунд = 3\nещё секунд\n  срочно секунд\n  секунд = секунд - 1\n...\nесли секунд == 0\n  срооочно "С Новым годом!"!!\n...',
  rehearsal: 'ср' + 'о'.repeat(12) + 'чно "Сыр!"',
  year: 'срочно "Сыр!"...',
  calc: "# Простейший калькулятор\nсрочно \"Первое число?\"\nспроси а\nсрочно \"Второе число?\"\nспроси б\nа = число(а)\nб = число(б)\nсрочно \"Сумма = \" + (а + б)\nсрочно \"Произведение = \" + а * б\nесли б != 0\n  срочно \"Частное = \" + а / б\nиначе\n  срочно \"Даже у нас нельзя делить на ноль.\"\n...",
  rev: "say \"A message for your future self?\"\nask line\ni = len(line)\nresult = \"\"\nwhile i > 0\n  i = i - 1\n  result = result + at(line, i)\n...\nsay result"
};
const drafts = {...examples};
const text = {
  open:['Open a file','Открыть файл'], large:['File too large','Слишком большой файл'],
  read:['Enter a value','Введи значение'],yearGap:['Next character in ~','Следующий символ через ~'],
  years:[' years',' г.'],
  syntax:['Syntax','Синтаксис'], terminal:['Terminal','Терминал'],
  tag:['One minute per step. Plus three seconds.','Минута на каждый шаг. И ещё три секунды.'],
  tip:['Every extra letter in a command or trailing ! adds 63 seconds.','Лишняя буква в команде или ! в конце строки добавляют по 63 секунды.'],
  idle:['Ready when you are.','Жду запуска.'], done:['Done. Already?','Уже всё?'],
  error:['Error','Ошибка'], run:['Run','Запустить'], stop:['Stop','Стоп'],
  rate:['63 s per step','63 с на шаг'],ready:['ready','готово'],typing:['character','символ'],ask:['input','ввод'], stopped:['Stopped.','Остановлено.'],
  line:['Line','Строка'], waiting:['Waiting for the New Year ','Жду Новый год '], sec:['s','с'],
  example:['Select a file','Выбрать файл'], code:['Code','Код'], save:['Download code','Скачать код'],
  close:['Close','Закрыть'], empty:['No code. A new speed record.','Пусто. Новый рекорд скорости.']
};
const doc = [
  ['потом "Я уже выхожу"  /  later "On my way"', 'Print one line after 63 seconds. Start a comment line with #.', 'Вывести строку через 63 секунды. Начни строку с # для комментария.'],
  ['пусть n будет 3  /  let n be 3', 'Set or change a variable. Short form: n = 3.', 'Задать или изменить значение. Можно короче, n = 3.'],
  ['повтори n как i  /  repeat n as i', 'Count from 1 to n. Leave off “as i” to repeat without a counter.', 'Счётчик i идёт от 1 до n. Можно опустить «как i».'],
  ['до завтра  /  done', 'Close a block on its own line. No extra wait.', 'Закрыть блок отдельной строкой. Ждать до завтра не придётся.'],
  ['срочно x  /  say x  ·  ещё n  /  again n', 'Older commands for output and loops still work. A line with ... also closes a block.', 'Старые команды вывода и повтора работают. Строка из трёх точек тоже закрывает блок.'],
  ['saaay "Hi!"!!','Two extra letters and two bangs outside the quotes make 315 seconds.','Две лишние буквы и два знака за кавычками дают 315 секунд.'],
  ['a = [2, 4, 6]   ·   a[0] += 1','Lists start at zero. Use a[-1] for the last item.','Списки нумеруются с нуля. Последний элемент — a[-1].'],
  ['d = {"tea": 2}   ·   d["tea"] += 1','Dictionary keys are strings. Use get(d, key, fallback) for a missing key.','Ключи словаря — строки. Функция взять(d, ключ, 0) вернёт 0 для отсутствующего ключа.'],
  ['для x из a  /  for x in a','Iterate over items, letters or keys. Use break or continue.','Перебрать элементы, символы или ключи. Команды прерви и дальше управляют циклом.'],
  ['функция f(x)  /  function f(x)','Use return x ** 2 to return a square. Close with done.','Команда верни x ** 2 вернёт квадрат. Закрой функцию строкой до завтра.'],
  ['сумма(a)  /  sum(a)   ·   среднее(a)  /  avg(a)','Also min, max, abs, sqrt and round. Use and, or, not for conditions.','Ещё есть минимум, максимум, модуль, корень и округлить. Для условий используй и, или, не.'],
  ['разбить(s, " ")  /  split(s, " ")','Use join(a, ", "), trim(s), lower(s), upper(s) or replace(s, "a", "b").','Есть соединить(a, ", "), обрезать(s), низ(s), верх(s) и заменить(s, "а", "б").'],
  ['год = 2026 + 1','Assign a value. Math uses + - * / % and parentheses. Join text with +.','Присвоить значение. Доступны + - * / % и скобки. Строки можно сложить через +.'],
  ['if год == 2027   /   если год == 2027','Run a block if true. Comparisons use == != < > <= >=.','Выполнить блок, если условие верно. Сравнения через == != < > <= >=.'],
  ['say "Hi!"...  /  срочно "Сыр!"...', 'Wait two billion seconds between characters.', 'Два миллиарда секунд между символами.'],
  ['ask name   /   спроси имя','Read a line. number(s) converts it to a number.','Прочитать строку. число(с) превращает её в число.'],
  ['while n > 0   /   пока n > 0','Repeat while true. Use else inside if.','Повторять, пока условие верно. У если есть ветка иначе.'],
  ['at(s, 0)  /  символ(с, 0)','Index from zero. len, text and floor give length, text and the rounded-down number.','Нумерация с нуля. Есть функции длина, текст, целое с округлением вниз.'],
  ['nextyear "Сыр!"   /   куранты "Сыр!"','Print at the next local New Year. Keep this page open.','Вывести в ближайшую новогоднюю полночь по местным часам. Оставь страницу открытой.']
];
let ru = /^ru\b/i.test(navigator.language), key = ru ? 'ru' : 'en', active = null;
const tr = k => text[k][Number(ru)];
const filename = () => $('example').selectedOptions[0].textContent;
function setStatus(s, error = false) {
  statusBox.classList.toggle('error', error);
  statusBox.textContent = s;
}
function reset() {
  $('prompt').textContent='nextyear '+filename();
  result.textContent = '';
  $('clock').textContent = '0.0 ' + tr('sec');
  $('elapsed').hidden=true;
  setStatus(tr('idle'));
}
function language() {
  document.documentElement.lang = ru ? 'ru' : 'en';
  document.querySelectorAll('[data-i]').forEach(e => e.textContent = tr(e.dataset.i));
  $('lang').textContent = ru ? 'EN' : 'RU';
  $('label').textContent = tr('run');
  $('open').title=tr('open');
  $('open').setAttribute('aria-label',tr('open'));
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
const keywords = new Set([...commands.keys(), 'из', 'in', 'и', 'или', 'не', 'and', 'or', 'not', 'будет', 'be', 'как', 'as', 'до', 'завтра', 'done']);
function paint() {
  const box = $('paint');
  box.replaceChildren();
  const pattern = /(^[ \t]*#.*)|("(?:[^"\\\n]|\\.)*")|([\p{L}_][\p{L}\d_]*)|(\d+)|(!+$)/gmu;
  let i = 0;
  for (const m of src.value.matchAll(pattern)) {
    box.append(src.value.slice(i, m.index));
    const s = document.createElement('span');
    s.className = m[1]?'comment':m[2]?'str':m[4]?'num':m[5]?'delay':
      values.functions.has(m[3]) || keywords.has(m[3].toLowerCase().replace(/(.)\1+/gu,'$1'))?'kw':'';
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
  for (const id of ['example','lang','open']) $(id).disabled = on;
  $('go').classList.toggle('stop',on);
  $('label').textContent = tr(on ? 'stop' : 'run');
}
function readAnswer(name,signal) {
  const form=$('reader'),field=$('answer');
  $('var').textContent=name+'>';
  $('elapsed').hidden=true;
  setStatus(tr('read'));
  form.hidden=false;
  field.value='';
  field.focus();
  result.parentElement.scrollTop=result.parentElement.scrollHeight;
  return new Promise((resolve,reject)=>{
    function done(){
      signal.removeEventListener('abort',cancel);
      form.hidden=true;
      form.onsubmit=null;
    }
    function cancel(){done();reject(signal.reason)}
    signal.addEventListener('abort',cancel,{once:true});
    form.onsubmit=e=>{
      e.preventDefault();
      done();
      result.textContent=(result.textContent+name+'> '+field.value+'\n').slice(-65536);
      resolve(field.value);
    };
  });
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
  let pending;
  function tick() {
    if(pending&&!$('elapsed').hidden) {
      const ms=Math.max(0,pending.end-Date.now());
      const seconds=Math.ceil(ms/1000);
      $('elapsed').value=Math.max(0,1-ms/pending.total);
      const time=seconds>86400?'':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' · ';
      setStatus(pending.prefix+time+pending.target);
    }
    $('clock').textContent = ((performance.now()-t)/1000).toFixed(1)+' '+tr('sec');
  }
  const timer = setInterval(tick,100);
  try {
    const n = await run(src.value, {
      signal,input:readAnswer,
      partial(s) {
        result.textContent=(result.textContent+s).slice(-65536);
        result.classList.add('busy');
        result.parentElement.scrollTop=result.parentElement.scrollHeight;
      },
      step(line,ms,years,letters,read){
        lines(line);
        const now=new Date();
        const end=(years?new Date(now.getFullYear()+years,0,1).getTime():now.getTime())+ms;
        const d=new Date(end);
        const locale=ru?'ru-RU':'en-GB';
        const date=d.toDateString()===now.toDateString()?'':d.toLocaleDateString(locale)+' ';
        pending={end,total:Math.max(1,end-now),prefix:tr('line')+' '+line+' · ',
          target:tr(letters?'typing':read?'ask':'ready')+' '+date+d.toLocaleTimeString(locale,{hour12:false})};
        $('elapsed').hidden=false;
        tick();
      },
      out(value) {
        result.classList.remove('busy');
        result.textContent = (result.textContent + value + '\n').slice(-65536);
        result.parentElement.scrollTop = result.parentElement.scrollHeight;
      }
    });
    setStatus(tr(n ? 'done' : 'empty'));
  } catch(e) {
    if (signal.aborted) setStatus(tr('stopped'));
    else setStatus(tr('error')+' — '+e.message, true);
  } finally {
    result.classList.remove('busy');
    pending=null;
    $('elapsed').hidden=true;
    clearInterval(timer);
    tick();
    lines();
    lock(false);
    active = null;
  }
}
$('example').onchange = loadExample;

$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file || active)return;
  try {
    if(file.size>262144)throw Error(tr('large'));
    const code=await file.text();
    if(active)return;
    if(code.length>65536)throw Error(tr('large'));
    const id='file'+$('example').length;
    $('example').add(new Option(file.name,id));
    drafts[id]=code;
    $('example').value=id;
    loadExample();
  } catch(e) {setStatus(e.message,true)}
};
$('lang').onclick = () => {
  const demo = key === (ru ? 'ru' : 'en') && src.value === examples[key];
  ru = !ru;
  language();
  if (demo) {
    $('example').value = ru ? 'ru' : 'en';
    loadExample();
  }
};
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
$('example').value = key;
language();
loadExample();

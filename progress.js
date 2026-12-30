'use strict';

// No control characters in piped output. Erase only what we drew, so a
// partially printed word on the same line survives each refresh.
function progress(stream, ru = true) {
  const frames = Array.from('⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏');
  const pad = x => String(x).padStart(2,'0');
  const clock = d => [d.getHours(),d.getMinutes(),d.getSeconds()].map(pad).join(':');
  const date = d => [pad(d.getDate()),pad(d.getMonth()+1),d.getFullYear()].join('.');
  let job, size=0;
  function erase() {
    if (!size) return;
    const back='\b'.repeat(size);
    stream.write(back+' '.repeat(size)+back);
    size=0;
  }
  function stop(){
    clearInterval(job);
    erase();
  }
  function start(line,ms,years,letters=false,read=false) {
    stop();
    if (!stream.isTTY) return;
    const now=new Date();
    const base=years ? new Date(now.getFullYear()+years,0,1).getTime() : now.getTime();
    const due=new Date(base+ms);
    const stamp=(date(now)===date(due)?'':date(due)+' ')+clock(due);
    const name=ru ? (letters?'символ':read?'ввод':'готово') :
      (letters?'character':read?'input':'ready');
    const label=(ru?'Строка ':'Line ')+line;
    const total=Math.max(1,due-now);
    let i=0;
    function draw(){
      const left=Math.max(0,due-Date.now()), s=Math.ceil(left/1000);
      const days=Math.floor(s/86400);
      const remain=(days?days+(ru?' д. ':'d '):'')+
        (s>=3600?pad(Math.floor(s/3600)%24)+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60);
      const width=Math.max(1,(stream.columns||80)-6);
      const spin=frames[i++%frames.length];
      const tail=remain+'  '+name+' '+stamp;
      const n=Math.min(36,width-label.length-tail.length-9);
      const k=Math.max(0,Math.min(n,Math.floor(n*(1-left/total))));
      const bar=n<5?'':'  ['+'█'.repeat(k)+'░'.repeat(n-k)+']';
      let msg=' '+spin+' '+label+bar+'  '+tail;
      if(msg.length>width)msg=' '+spin+' '+tail;
      if(msg.length>width)msg=' '+spin+' '+remain;
      msg=msg.slice(0,width);
      if(size && size!==msg.length)erase();
      stream.write('\b'.repeat(size)+msg);
      size=msg.length;
    }
    draw();
    job=setInterval(draw,letters?200:100);
  }
  return {start,stop};
}
module.exports=progress;

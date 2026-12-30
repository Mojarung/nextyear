'use strict';
function solve(task){
  if(task==='factorial'){
    let n=6,f=1;
    while(n>0){ f*=n; n--; }
    return f;
  }
  if(task==='gcd'){
    let a=1071,b=462;
    while(b!==0){ const r=a%b; a=b; b=r; }
    return a;
  }
  if(task==='fibonacci'){
    let a=0,b=1;
    for(let i=0;i<8;i++){ const c=a+b; a=b; b=c; }
    return a;
  }
  throw Error('Unknown task');
}
console.log(solve(process.argv[2]));

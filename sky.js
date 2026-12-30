'use strict';

// Original 7-row lettering, kept as pixels so the page needs no font downloads.
function lettering() {
  const logo = document.querySelector('#logo');
  const letters = [
    [99,115,123,111,103,99,99],
    [0,0,30,51,63,48,31],
    [0,0,51,30,12,30,51],
    [24,24,63,24,24,27,14],
    [99,99,54,28,28,28,28],
    [0,0,30,51,63,48,31],
    [0,0,30,3,31,51,31],
    [0,0,55,59,48,48,48]
  ];
  logo.width = 60;
  logo.height = 10;
  const c = logo.getContext('2d');
  for (const [dx,dy,color] of [[0,2,'#192253'],[1,2,'#192253'],[0,1,'#93acf3'],[0,0,'#fffdf4']]) {
    let x = 1;
    c.fillStyle = color;
    for (const rows of letters) {
      const w = rows[0] > 63 ? 7 : 6;
      rows.forEach((v,y) => {
        for (let i=0; i<w; i++) if (v & (1 << i)) c.fillRect(x+w-i-1+dx, y+1+dy, 1, 1);
      });
      x += w+1;
    }
  }
}

function city() {
  const sky = document.querySelector('#sky');
  const scale = sky.clientWidth < 710 ? 2 : 3;
  const w = sky.width = Math.ceil(sky.clientWidth/scale);
  const h = sky.height = Math.ceil(sky.clientHeight/scale);
  const c = sky.getContext('2d');
  let seed = 2027;
  const rand = n => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296) * n | 0;
  function box(x,y,a,b,color) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x),Math.floor(y),a,b);
  }
  const g = c.createLinearGradient(0,0,0,h);
  ['#070f31','#182665','#334292','#875797','#f78f80'].forEach((s,i) => g.addColorStop(i/4,s));
  box(0,0,w,h,g);
  for (let i=0; i<w*h/105; i++) {
    const x = rand(w), y = rand(h*0.77);
    if (y < 50/scale && (x < w*.25 || x > w*.67)) continue;
    if (y > h*.26 && y < h*.65 && Math.abs(x-w/2) < w*(scale===2?.41:.25)) continue;
    box(x,y,1,1,['#96a4ff','#fffde8','#b6bef7','#808ddd'][rand(4)]);
    if (!rand(19)) {
      box(x-1,y,3,1,'#e1e7ff');
      box(x,y-1,1,3,'#e1e7ff');
    }
  }
  function burst(x,y,r,colors) {
    const glow = c.createRadialGradient(x,y,0,x,y,r*1.35);
    glow.addColorStop(0,colors[1]+'66');
    glow.addColorStop(1,colors[1]+'00');
    box(x-r*2,y-r*2,r*4,r*4,glow);
    for(let i=0; i<26; i++) {
      const a=i/26*2*Math.PI, len=r*(.60+rand(45)/100);
      for(let d=3+rand(4); d<len; d+=1+rand(3)) {
        const px=x+d*Math.cos(a), py=y+d*Math.sin(a)+d*d/r*.22;
        box(px,py,1,1,colors[d<len*.45?0:1+rand(2)]);
        if(d>len*.72 && !rand(6)) box(px,py,1,2,colors[2]);
      }
    }
    box(x-1,y,3,1,colors[0]);
    box(x,y-1,1,3,colors[0]);
  }
  const gold = ['#fff8bc','#ff9772','#ffe697'], pink = ['#ffedf8','#fc649f','#ffb8dc'], blue = ['#e7fffb','#6b9cff','#75e7ff'];
  if (sky.clientWidth >= 710) {
    const r = Math.min(w*.084,h*.26);
    burst(w*.15,h*.41,r,gold);
    burst(w*.82,h*.34,r*.89,pink);
    burst(w*.935,h*.52,r*.58,gold);
    burst(w*.046,h*.57,r*.48,blue);
  } else {
    burst(w*.08,h*.29,9,gold);
    burst(w*.92,h*.29,9,pink);
  }

  for (let layer=0; layer<3; layer++) {
    const face = ['#51447d','#282d63','#141d44'][layer];
    const side = ['#463f77','#1e2851','#0d1637'][layer];
    for (let x=-5; x<w;) {
      const wide=5+layer*5+rand(8);
      const tall=rand(h*.12)+(Math.cos(x/w*4*Math.PI)*.035+.19-layer*.028)*h;
      const y=Math.floor(h-tall);
      box(x,y,wide,h-y,face);
      box(x+wide-3,y,3,h-y,side);
      box(x+2,y-2,wide-5,2,face);
      if (rand(3)===0) {
        box(x+2,y-6,1,6,face);
        box(x+2,y-6,1,1,'#ffb18e');
      }
      for (let j=y+2; j<h; j+=4) for(let k=x+1; k<x+wide-3; k+=3) {
        if (rand(4)) box(k,j,layer===2?2:1,2,rand(3)?['#b580a0','#73699c','#3d4982'][layer]:['#eca18a','#ffbb81','#ffda86'][layer]);
      }
      if (layer===2) {
        box(x-1,y-1,wide+2,1,'#95a2e8');
        box(x+1,y-2,wide-1,1,'#ccd5ff');
      }
      x+=wide+rand(3);
    }
  }
  for (let x=-8; x<w+10; x+=9+rand(16)) {
    const ht = 7+rand(10)+Math.floor(Math.abs(x/w-.5)**4*h*2);
    for (let j=0;j<ht;j++) {
      const a=Math.floor((j%5)*.81+j*.18);
      box(x-a,h-ht+j,2*a+1,1,'#090f28');
      if(j%5===1)box(x-a,h-ht+j,a+1,1,'#738bcd');
    }
  }
  box(0,h-4,w,4,'#090f28');
}
lettering();
city();
window.addEventListener('resize',city);

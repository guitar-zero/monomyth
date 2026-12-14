"use strict";
// ── The adventure map (race-to-121 rules, S.raceTo). It replaces the fairy's minimap, which stays for older saves.
// Two little heroes, you and your rival, walk a winding road from the home village through the Whispering Woods,
// over the Mirror River, across the Sunscorch Dunes and up Frostpeak Pass to the Dragon's Hoard. Each 💎 is a step.
// Whoever reaches the hoard (121) makes that tale the last one. Painted as pixel art on a canvas, like the old map.
const Adventure=(()=>{
  const PX=2; // one scene pixel is 2 screen pixels
  const goal=()=>S.raceTo||121;
  const rnd=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)};
  const hexCache={},hex=h=>hexCache[h]||(hexCache[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  const reduced=()=>!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // The road, from home (bottom) to the hoard (top), as cubic Bézier segments in % of the map.
  const ROAD=[[50,96],[18,93],[14,84],[36,80],[58,76],[86,73],[79,64],[72,56],[34,59],[24,51],[14,43],[52,45],[72,39],[92,33],[72,25],[50,24],[26,23],[30,13],[50,10]];
  // Biomes from the bottom of the map up: where each begins, as a fraction of the map's height.
  const BIOMES=[["Home village",.84],["Whispering Woods",.645],["Sunscorch Dunes",.38],["Frostpeak Pass",.16],["The Dragon’s Hoard",0]];
  const RIVER=.645; // the Mirror River runs between the woods and the dunes
  let map=null,canvas=null,W=0,H=0,w=0,h=0,samples=[],total=0,built=false;
  const heroes=[],shown=[0,0],walking=[false,false];
  let pendingPlayer=0;

  // ── where things are ──
  // the biome at a scene pixel, with a ragged, organic border between neighbours
  const zone=(x,y)=>{const f=y/h+Math.sin(x/9+y/37)*.012+(rnd(x,y,8)-.5)*.014;for(let k=0;k<BIOMES.length;k++)if(f>=BIOMES[k][1])return k;return BIOMES.length-1};
  const bank=(x,side)=>h*RIVER+side*(h*.016+Math.sin(x/7)*1.4+Math.sin(x/17+1)*1.2);
  const inRiver=(x,y,pad=0)=>y>bank(x,-1)-pad&&y<bank(x,1)+pad;
  function layout(){
    const r=map.getBoundingClientRect();W=r.width;H=r.height;w=Math.ceil(W/PX);h=Math.ceil(H/PX);samples=[];total=0;
    if(!W||!H)return;
    const P=ROAD.map(([x,y])=>[x/100*W,y/100*H]);
    let prev=P[0];samples.push({x:prev[0],y:prev[1],d:0});
    for(let i=0;i+3<P.length;i+=3){
      const [a,b,c,d]=P.slice(i,i+4);
      for(let k=1;k<=240;k++){
        const t=k/240,u=1-t,x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1];
        total+=Math.hypot(x-prev[0],y-prev[1]);samples.push({x,y,d:total});prev=[x,y];
      }
    }
  }
  // a point on the road for a score (clamped to the road's ends), with the road's direction there
  function at(v){
    const f=Math.max(0,Math.min(1,v/goal())),want=f*total;let lo=0,hi=samples.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(samples[mid].d<want)lo=mid+1;else hi=mid}
    const p=samples[lo],q=samples[Math.min(samples.length-1,lo+4)],o=samples[Math.max(0,lo-4)],tx=q.x-o.x,ty=q.y-o.y,l=Math.hypot(tx,ty)||1;
    return {x:p.x,y:p.y,nx:-ty/l,ny:tx/l,dx:tx/l};
  }
  const biomeAt=v=>{const p=at(v);return BIOMES[zone(p.x/PX,p.y/PX)][0]};

  // ── the painting ──
  function paintScene(){
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext("2d"),im=g.createImageData(w,h),buf=im.data;
    const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)return;const [r,gg,b]=typeof c==="string"?hex(c):c,i=(y*w+x)*4;buf[i]=r;buf[i+1]=gg;buf[i+2]=b;buf[i+3]=255};
    const get=(x,y)=>{const i=(y*w+x)*4;return [buf[i],buf[i+1],buf[i+2]]};
    const shade=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)return;const [r,gg,b]=get(x,y);put(x,y,[Math.min(255,r*k)|0,Math.min(255,gg*k)|0,Math.min(255,b*k)|0])};
    const sprite=(rows,pal,x,y)=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch])put(x+i,y+j,pal[ch]);else if(ch==="~")shade(x+i,y+j,.66)}));
    const shadow=(cx,cy,rx,ry)=>{for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if((x*x)/(rx*rx)+(y*y)/(ry*ry)<=1)shade(cx+x,cy+y,.62)};
    // distance from the road's centre line
    const dist=new Float32Array(w*h).fill(99);
    for(const p of samples.filter((_,i)=>i%2===0)){const cx=p.x/PX,cy=p.y/PX;
      for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){const x=Math.round(cx+dx),y=Math.round(cy+dy);if(x<0||y<0||x>=w||y>=h)continue;const d=Math.hypot(x-cx,y-cy);if(d<dist[y*w+x])dist[y*w+x]=d}}
    const end=samples.at(-1),ex=end.x/PX,ey=end.y/PX,start=samples[0],sx=start.x/PX,sy=start.y/PX;
    const nearHoard=(x,y,r)=>Math.hypot(x-ex,(y-ey)*1.3)<r;
    const free=(x,y,r)=>x>=0&&y>=0&&x<w&&y<h&&dist[(y|0)*w+(x|0)]>r&&!inRiver(x,y,r*.6)&&!nearHoard(x,y,24);
    // ground: each biome its own palette and texture
    const GROUND=[
      ["#34501f","#415f24","#4f6f2a","#5e8030","#709338","#86a842"], // meadow
      ["#132a17","#18341b","#1e3f20","#254b25","#2e582b","#3a6833"], // woods
      ["#b07c3c","#c08c48","#cf9d56","#dbae68","#e6c07e","#f0d49a"], // dunes
      ["#8a9cb8","#a3b3ca","#b9c7dc","#cfdbea","#e3ecf6","#f6faff"], // snow
      ["#1c1424","#251b2f","#2f2339","#3a2c46","#463654","#544262"]]; // the dragon's mountain
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const z=zone(x,y),P=GROUND[z];
      let n=Math.sin(x/9+Math.sin(y/13))*.5+Math.sin(y/7+x/23)*.5+rnd(x,y)*.6;
      if(z===2)n=Math.sin(x/4.2+y/2.1+Math.sin(y/9+x/30)*2.2)*.8+rnd(x,y)*.4+(y/h-.4)*2; // wind-combed dune ripples
      if(z===3)n=Math.sin(x/11+y/6)*.45+rnd(x,y)*.35+(1-y/h)*.6;
      if(z===4)n=Math.sin(x/5+y/8)*.5+rnd(x,y)*.7-.2;
      put(x,y,P[Math.max(0,Math.min(5,Math.floor(2.4+n*1.4)))]);
      if(z===3&&rnd(x,y,5)>.992)put(x,y,"#ffffff"); // snow glitter
      if(z===4&&Math.abs(Math.sin(x/6+y/11)*Math.sin(y/5+x/17))<.025&&rnd(x,y,6)>.3)put(x,y,rnd(x,y,7)>.5?"#d8572a":"#ff8f3a"); // ember cracks
    }
    // tufts in the meadow and woods, little pebbles in the dunes
    for(let k=0;k<w*h/14;k++){const x=rnd(k,1,3)*w|0,y=rnd(k,2,3)*h|0,z=zone(x,y);
      if(z===0){put(x,y,"#2c461a");put(x-1,y-1,"#9cba52");put(x+1,y-1,"#8aac48")}
      else if(z===1){put(x,y,"#0e2011");put(x-1,y-1,"#4f8a3a");put(x+1,y-1,"#3f7a32")}
      else if(z===2&&k%3===0){put(x,y,"#8a6232");put(x+1,y,"#f4dca8")}}
    // the Mirror River: deep blues with ripple lines and mossy boulders along both banks
    const WATER=["#1a2a60","#22387a","#2c4a90","#3a62aa"];
    for(let x=0;x<w;x++){const t=bank(x,-1),b=bank(x,1);
      for(let y=Math.floor(t);y<=Math.ceil(b);y++){if(y<t||y>b)continue;
        const e=Math.min(y-t,b-y)/((b-t)/2);let c=WATER[Math.min(3,Math.floor((1-e)*3.2))];
        if(((y-t+Math.sin(x/6)*1.6)%5+5)%5<.9&&rnd(x,y,6)>.35)c="#5a86c4";
        put(x,y,c);
      }}
    const BOULDER=[".omo.","omMMo","omMmo",".ooo."],BPAL={o:"#2a2c26",m:"#6f6e62",M:"#a8a690"};
    for(const side of [-1,1])for(let x=-2;x<w;x+=4+(rnd(x,side,2)*4|0)){
      const y=Math.round(bank(x,side))-(side<0?2:1);sprite(BOULDER,BPAL,x,y);
      if(rnd(x,side,5)>.4){put(x+1,y,"#5f8a34");put(x+2,y,"#7aa63e")}}
    // the road: a worn rim and packed surface that change with the land
    const ROADC=[["#6e4c2c","#a47c4e","#b89060","#d8b888"],["#3e2a18","#7e5834","#94693f","#c09a68"],["#8f6434","#e2c690","#f0d8a8","#fff0cc"],["#6c7c98","#d6dfea","#eef3f8","#ffffff"],["#120c18","#5e4e66","#76647e","#a090a8"]];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=dist[y*w+x];if(d>6.6||inRiver(x,y,1))continue;
      if(d>5.6){shade(x,y,.62);continue}
      const C=ROADC[zone(x,y)];
      if(d>4.7){put(x,y,C[0]);continue}
      const n=rnd(x,y,5);put(x,y,n>.95?C[3]:Math.abs(d-2.7)<.5?C[2]:n>.88?C[0]:C[1]);}
    // stone steps on the dragon's mountain
    for(let i=0;i<samples.length;i+=9){const p=samples[i],x=p.x/PX,y=p.y/PX;if(zone(x,y)!==4)continue;
      const q=samples[Math.min(samples.length-1,i+3)],tx=q.x-p.x,ty=q.y-p.y,l=Math.hypot(tx,ty)||1,nx=-ty/l,ny=tx/l;
      for(let o=-4;o<=4;o++)put(x+nx*o,y+ny*o,"#2a2030")}
    // a timber bridge where the road crosses the river
    {let along=0,prev=null;const span=samples.map((p,i)=>i).filter(i=>inRiver(samples[i].x/PX,samples[i].y/PX,4));
      span.forEach((i,k)=>{const p=samples[i],x=p.x/PX,y=p.y/PX,q=samples[Math.min(samples.length-1,i+3)],tx=q.x-p.x,ty=q.y-p.y,l=Math.hypot(tx,ty)||1,nx=-ty/l,ny=tx/l;
        if(prev)along+=Math.hypot(x-prev[0],y-prev[1]);prev=[x,y];
        for(let o=8;o<=9;o++)shade(x+nx*o+1,y+ny*o+2,.5);
        for(let o=-7;o<=7;o++){const a=Math.abs(o),ax=x+nx*o,ay=y+ny*o;
          if(a===7){put(ax,ay,"#1e1008");continue}
          if(a===6){put(ax,ay,Math.floor(along/5)%2?"#6a4222":"#d8a868");continue}
          put(ax,ay,along%3<.7?"#4e3018":["#a8743f","#98683a"][Math.floor(along/3)%2]);}
      })}
    // ── the land's furniture ──
    const LEAVES=[["#152d14","#1d3f1c","#285823","#36722c","#4a8f36","#68ad48","#94cc66"],["#0b2229","#103640","#174e58","#1f6872","#2b878c","#47a8a2","#7cd0be"],["#2e1034","#4a1650","#6e2474","#9a389c","#c458c0","#e684dc","#ffc2f2"]];
    const crown=(cx,cy,r,seed,L)=>{
      for(let y=-r-1;y<=r+1;y++)for(let x=-r-1;x<=r+1;x++){
        const edge=r+Math.sin(Math.atan2(y,x)*6+seed)*.9,d=Math.hypot(x,y);if(d>edge+.6)continue;
        if(d>edge-.4){put(cx+x,cy+y,L[0]);continue}
        const nx=x/r,ny=y/r,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),lt=(-nx*.55-ny*.65+nz*.55)*.9+.25+(rnd(cx+x,cy+y,seed)-.5)*.4;
        put(cx+x,cy+y,L[Math.max(1,Math.min(6,Math.round(1+lt*5)))]);
      }};
    const tree=(x,y,k,L)=>{shadow(x+8,y+17,7,2);for(let ty=0;ty<5;ty++){put(x+6,y+12+ty,"#3a2414");put(x+7,y+12+ty,"#6b4227");put(x+8,y+12+ty,"#4e2f1a")}
      crown(x+7,y+7,6,k*1.7,L);crown(x+3,y+9,3,k*1.7+1,L);crown(x+11,y+9,3,k*1.7+2,L)};
    const pine=(x,y,snowy)=>{shadow(x+5,y+14,5,2);for(let ty=11;ty<14;ty++)put(x+5,y+ty,"#4e2f1a");
      for(let ty=0;ty<12;ty++){const half=Math.floor(ty*.45)+(ty%4===3?1:0);
        for(let tx=-half;tx<=half;tx++){const edge=Math.abs(tx)===half,top=snowy&&(ty%4===0||ty%4===1&&Math.abs(tx)<half);
          put(x+5+tx,y+ty,edge?"#0c2418":top?(tx<0?"#ffffff":"#d6e2ee"):tx<0?"#2f6a48":"#1f4c34")}}};
    const CACTUS=["..o....","..oGo..","o.oGo..","oGoGo.o","oGGGo.oG",".oGGGGGo","..oGo..","..oGo..","..oGo..","..oGo.."];
    const cactus=(x,y)=>{shadow(x+4,y+10,4,1);sprite(CACTUS,{o:"#1f3a1c",G:"#4f9a4a"},x,y);put(x+3,y+3,"#9fd890");put(x+3,y+6,"#9fd890");if(rnd(x,y,9)>.5)put(x+3,y,"#ff7ab6")};
    const ROCK=[".ooo.","oMMmo","oMmmo",".ooo.","~~~~~"];
    const rock=(x,y,pal)=>sprite(ROCK,pal,x,y);
    const BONES=["w.....w","ww...ww",".wwwww.","ww...ww","w.....w"];
    const SHROOM=[".rRr.",  "rRwRr", ".sss.", "..s.."];
    const STALAG=["..o..",".oMo.",".oMo.","oMMmo","oMmmo"];
    const flowers=(x,y,c)=>{put(x,y,c);put(x+2,y+1,c);put(x+1,y+2,c);put(x-1,y+2,c);put(x+1,y+1,"#ffe08a")};
    // home: a cottage beside the start of the road, with a lit window and a little fence
    {const hx=Math.round(sx+10),hy=Math.round(sy-19);
      for(let x=1;x<18;x++)for(let y=15;y<17;y++)shade(hx+x+1,hy+y,.58);
      for(let y=0;y<7;y++)for(let x=7-y;x<=10+y;x++)put(hx+x,hy+y+1,x===7-y||x===10+y?"#5a1e1a":y%2?"#b8463a":"#d05a48"); // roof
      for(let y=8;y<15;y++)for(let x=2;x<=15;x++)put(hx+x,hy+y,x===2||x===15?"#3a2414":y===8?"#6b4427":"#e8d6ae");
      for(let y=10;y<13;y++)for(let x=4;x<7;x++)put(hx+x,hy+y,"#ffd96a");put(hx+5,hy+11,"#a0581e");
      for(let y=10;y<15;y++)for(let x=10;x<13;x++)put(hx+x,hy+y,y===10?"#3a2414":"#7a4e2a");
      for(let x=-6;x<1;x+=2){put(hx+x,hy+13,"#d8c8a0");put(hx+x,hy+14,"#a89870");if(x<0)put(hx+x+1,hy+13,"#a89870")}}
    // trees, cacti, pines and rocks, placed so they never block the road or the river; drawn back to front
    const spots=[];
    for(let k=0;k<420;k++){const x=rnd(k,8,4)*(w-12)|0,y=rnd(k,9,4)*(h-16)|0,z=zone(x+6,y+12);
      const r=z===1?11:z===4?9:z===3?10:9;if(!free(x+6,y+12,r)||inRiver(x+6,y+14,8))continue;
      const gap=z===1?9:z===4?10:13;if(spots.some(s=>Math.abs(s.x-x)<gap&&Math.abs(s.y-y)<gap))continue;
      if(z===0&&Math.hypot(x+6-sx,y+12-sy)<30)continue;
      spots.push({x,y,z,k});}
    spots.sort((a,b)=>a.y-b.y).forEach(({x,y,z,k})=>{
      const pick=rnd(k,3,7);
      if(z===0){if(pick<.5)tree(x,y,k,LEAVES[pick<.2?2:0]);else if(pick<.8)flowers(x+5,y+12,["#b48ad8","#f4f0ff","#ffd84a","#f28ac8"][k%4]);else rock(x+3,y+10,{o:"#2a2c26",M:"#a8a690",m:"#6f6e62"})}
      else if(z===1){if(pick<.78)tree(x,y,k,LEAVES[pick<.25?1:0]);else{sprite(SHROOM,{r:"#7a1a2a",R:"#e0484a",w:"#ffffff",s:"#e8e0d0"},x+4,y+10);if(pick>.9)sprite(SHROOM,{r:"#1a4a7a",R:"#4fc8e8",w:"#bff4ff",s:"#e8f0f0"},x+9,y+12)}}
      else if(z===2){if(pick<.55)cactus(x+2,y+4);else if(pick<.8)rock(x+3,y+10,{o:"#5a3a1c",M:"#e8c48a",m:"#b88a52"});else sprite(BONES,{w:"#f4ecd8"},x+3,y+10)}
      else if(z===3){if(pick<.75)pine(x+1,y+1,true);else rock(x+3,y+10,{o:"#3a4a62",M:"#f4f8fc",m:"#9fb0c8"})}
      else{if(pick<.6)sprite(STALAG,{o:"#120c18",M:"#6e5c7a",m:"#4a3c56"},x+3,y+8);else rock(x+3,y+10,{o:"#120c18",M:"#7a6888",m:"#4a3c56"})}
    });
    // the Dragon's Hoard at the road's end: a heap of gold and gems, a treasure chest, and a sleeping dragon curled beside it
    {const cx=Math.round(ex),cy=Math.round(ey-5);
      shadow(cx,cy+4,16,3);
      for(let y=-9;y<=3;y++)for(let x=-15;x<=15;x++){const r=(x*x)/(15*15)+((y-3)*(y-3))/(12*12);if(r>1)continue;
        const lt=-x/15*.4-(y+9)/12*.6+rnd(cx+x,cy+y,11)*.5;put(cx+x,cy+y,r>.85?"#6a3c0c":lt>.15?"#fff1a0":lt>-.15?"#ffd24a":lt>-.45?"#e0a52c":"#b8781c")}
      for(let k=0;k<9;k++){const x=cx-11+rnd(k,1,12)*22|0,y=cy-5+rnd(k,2,12)*7|0;put(x,y,["#e8344a","#3a8cff","#3ad87a","#c45cff"][k%4]);put(x+1,y,"#ffffff")}
      const CHEST=["oooooooo","oWWWWWWo","oWgggWWo","oooYYooo","oWWYYWWo","oWWWWWWo","oooooooo"];
      sprite(CHEST,{o:"#2a1408",W:"#8a5226",g:"#b8743a",Y:"#ffd24a"},cx-4,cy-14);
      const DRAGON=[
        "..........dd.....",
        ".dd......dRRd....",
        "dRRd....dRRRRd...",
        "dRwRd..dRRRRRRd..",
        ".dRRRddRRBBBRRRd.",
        "..dRRRRRBBBBBRRRd",
        "...dRReRRBBBRRRd.",
        "....dRRRRRRRRRd..",
        ".....dddRRRdddd..",
        "........ddd......"];
      sprite(DRAGON,{d:"#2a0c14",R:"#b8323a",B:"#f0b060",w:"#7a1e2a",e:"#2a0c14"},cx+12,cy-8);
      put(cx+16,cy-4,"#ff8a8a");}
    // milestones: a small stone every 10💎, and a signpost at 30, 60 and 90 (its number is a label, laid on in build())
    miles=[];
    const DIG={"0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001111"};
    const text=(s,x,y,c)=>[...s].forEach((ch,k)=>{const bits=DIG[ch];if(bits)for(let i=0;i<15;i++)if(bits[i]==="1")put(x+k*4+i%3,y+Math.floor(i/3),c)});
    for(let v=10;v<goal();v+=10){const p=at(v),side=v%20?1:-1,x=p.x/PX+p.nx*side*8,y=p.y/PX+p.ny*side*8;
      if(v%30===0&&v<=goal()-15){for(let yy=-3;yy<4;yy++){put(x,y+yy,"#3a2414");put(x+1,y+yy,"#6b4427")}miles.push([v,x*PX,(y-3)*PX])}
      else{put(x,y,"#d8d0bc");put(x+1,y,"#b8ae98");put(x,y+1,"#4a3a28");put(x+1,y+1,"#4a3a28")}}
    g.putImageData(im,0,0);
  }

  // ── the heroes: a little knight (you) and a wandering wizard (your rival), 12×14 pixels with a dark outline ──
  const BODY=["..CTTTTTTC..",".CCTTTTTTCC.",".CSTTGGTTSC.",".CCTTTTTTCC.","..CTTTTTTC.."];
  const LEGS=[["...LL..LL...","...LL..LL...","..FFF..FFF.."],["..LL....LL..","..LL....LL..",".FFF....FFF."]];
  const HEADS=[
    [".....PP.....","....PAAA....","...AAAAAA...","...ASSSSA...","...SeSSeS...","....SSSS...."], // knight's helmet and plume
    [".....AA.....","....AAAA*...","..BBBBBBBB..","...SSSSSS...","...SeSSeS...","....SSSS...."]]; // wizard's pointed hat
  const PALS=[
    // (blue is you, orange is your rival, everywhere on the table)
    {P:"#7fb4ff",A:"#d8dde4",S:"#f2c49a",e:"#1a0f08",C:"#1d3f8a",T:"#4a78c8",G:"#dcecff",L:"#3a3048",F:"#1a1424"},
    {A:"#c2561a","*":"#ffe27a",B:"#ff9a4a",S:"#f2c49a",e:"#1a0f08",C:"#6b2a0a",T:"#e07a2a",G:"#ffe0b8",L:"#5a3a22",F:"#2a1408"}];
  const heroArt=(i,frame)=>{
    const rows=[...HEADS[i],...BODY,...LEGS[frame]],pal=PALS[i],cw=14,ch=rows.length+2;
    const c=document.createElement("canvas");c.width=cw;c.height=ch;const g=c.getContext("2d"),on=new Set();
    rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(pal[k]){g.fillStyle=pal[k];g.fillRect(x+1,y+1,1,1);on.add((x+1)+","+(y+1))}}));
    g.fillStyle="#120a06";
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(!on.has(x+","+y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>on.has((x+a)+","+(y+b))))g.fillRect(x,y,1,1);
    return c.toDataURL();
  };
  const ART=[[heroArt(0,0),heroArt(0,1)],[heroArt(1,0),heroArt(1,1)]];
  // the Tribute's goblet, carried by whoever's Tribute it is this tale (the dealer)
  const CUP=(()=>{const rows=["ooooooo","oYyYYYo","oYyYYYo",".oYYYo.","..oYo..","..oYo..",".oYYYo.","ooooooo"],pal={o:"#2a1606",Y:"#ffc83a",y:"#fff3b0"};
    const c=document.createElement("canvas");c.width=7;c.height=8;const g=c.getContext("2d");rows.forEach((r,y)=>[...r].forEach((k,x)=>{if(pal[k]){g.fillStyle=pal[k];g.fillRect(x,y,1,1)}}));return c.toDataURL()})();
  let places=[],glow=null,zzz=null,goalTag=null,miles=[],mileTags=[],spot=null,lit=null;
  function build(){
    if(!map)return;
    layout();if(!total)return;paintScene();
    // a soft glow over the hoard, the dragon's snores, the goal's number and the biomes' names
    const end=samples.at(-1);
    glow.style.left=end.x+"px";glow.style.top=(end.y-12)+"px";
    zzz.style.left=(end.x+50)+"px";zzz.style.top=(end.y-34)+"px";
    goalTag.hidden=true; // (the goal's number is part of the hoard's name label)
    // (the biomes go unlabelled, for clarity; only the goal is named, above the hoard)
    places.forEach((el,k)=>el.hidden=k<places.length-1);places.at(-1).textContent=goal()+"💎";
    places.forEach((el,k)=>{
      // each name sits at its biome's middle height, on whichever side of the road has more room
      // a biome spans from where it begins up to where the one below it begins; the river sits at the woods' top edge
      const top=k===BIOMES.length-1,yy=top?.025:(BIOMES[k][1]+(k?BIOMES[k-1][1]:1))/2+(k===1?.03:0),py=yy*H;
      const near=samples.filter(p=>Math.abs(p.y-py)<H*.05),xs=near.map(p=>p.x),mean=xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:W/2;
      const half=el.offsetWidth/2,want=top?W/2:mean>W/2?W*.3:W*.7;
      el.style.top=Math.max(el.offsetHeight/2+4,py)+"px";el.style.left=Math.max(half+4,Math.min(W-half-4,want))+"px";
    });
    mileTags.forEach(t=>t.remove());
    mileTags=miles.map(([v,x,y])=>{const t=document.createElement("b");t.className="adv-mile";t.textContent=String(v);t.style.left=Math.max(14,Math.min(W-14,x))+"px";t.style.top=y+"px";map.insertBefore(t,heroes[0]?.hero||null);return t});
    built=true;paint();
  }
  function init(){
    if(map||!S.raceTo)return;
    map=document.getElementById("adventure");if(!map)return;
    document.getElementById("minimap")?.setAttribute("hidden","");map.hidden=false;
    canvas=document.createElement("canvas");canvas.className="adv-scene";map.append(canvas);
    glow=Object.assign(document.createElement("i"),{className:"adv-hoard"});zzz=Object.assign(document.createElement("b"),{className:"adv-zzz",textContent:"z"});
    goalTag=Object.assign(document.createElement("b"),{className:"adv-goal"});
    // lighting: a dusk layer over the map with a soft spotlight that follows whoever is choosing
    spot=Object.assign(document.createElement("i"),{className:"adv-spot"});
    map.append(glow,zzz,goalTag,spot);
    places=BIOMES.map(([name])=>{const el=document.createElement("span");el.className="adv-place";el.textContent=name;map.append(el);return el});
    for(const i of [0,1]){
      // (its own class names: ".rival" is hidden during the Toast elsewhere on the table)
      const hero=document.createElement("i");hero.className="adv-hero "+(i?"adv-rival":"adv-you");
      // both walking frames are loaded up front and simply shown in turn, so a hero never blinks out mid-step
      const bob=document.createElement("span");bob.className="adv-bob";const frames=ART[i].map((src,k)=>{const f=document.createElement("img");f.alt="";f.src=src;f.hidden=k>0;bob.append(f);return f});
      const tag=document.createElement("canvas");tag.className="adv-tag";
      const beam=document.createElement("span");beam.className="adv-beam";hero.append(beam);
      const cup=document.createElement("img");cup.className="adv-cup";cup.alt="";cup.src=CUP;cup.hidden=true;
      hero.append(bob,cup,tag);map.append(hero);heroes.push({hero,bob,img:frames[0],frames,tag,cup,text:null});
    }
    shown[0]=S.p[0].score;shown[1]=S.p[1].score;
    build();
    if(typeof ResizeObserver!=="undefined"){let last="";new ResizeObserver(()=>{const r=map.getBoundingClientRect(),k=Math.round(r.width)+"x"+Math.round(r.height);if(k!==last){last=k;build()}}).observe(map)}
  }
  // place one hero: walking side by side, you on the left of the road and your rival on the right (as each walks up it)
  function place(i,v){
    const p=at(v),side=i?1:-1,o=19;
    // at the hoard itself they stand side by side, you on the left
    // side by side across the screen (you on the left), never past the map's edge; at the hoard they stand together
    const H_=heroes[i],hx=Math.max(22,Math.min(W-22,p.x+side*o)),hy=v>=goal()?p.y+4:p.y+6;H_.hero.style.left=hx+"px";H_.hero.style.top=hy+"px";
    if(lit===i&&spot){spot.style.setProperty("--lx",hx+"px");spot.style.setProperty("--ly",(hy-20)+"px")}
    const half=(parseFloat(H_.tag.style.width)||70)/2;H_.tag.style.marginLeft=(Math.max(half+3,Math.min(W-half-3,hx))-hx)+"px";
    return p;
  }
  const FONT={"0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001111",
    "+":"000010111010000","-":"000000111000000"," ":"000000000000000",Y:"101101010010010",O:"111101101101111",U:"101101101101111",R:"110101110101101",I:"111010010010111",V:"101101101101010",A:"010101111101101",L:"100100100100111"};
  function label(i,v){
    const H_=heroes[i],text=(i?"RIVAL ":"YOU ")+Math.round(v);if(H_.text===text)return;H_.text=text;
    const c=H_.tag,cw=text.length*4+5,ch=11,k=2,g=c.getContext("2d");c.width=cw;c.height=ch;
    const edge=i?"#ff9a4a":"#7fb4ff",ink=i?"#ffe0b8":"#dcecff";
    g.fillStyle="#120a06";g.fillRect(1,0,cw-2,ch);g.fillRect(0,1,cw,ch-2);
    g.fillStyle=edge;g.fillRect(2,1,cw-4,ch-2);g.fillRect(1,2,cw-2,ch-4);
    g.fillStyle="#1a0f08";g.fillRect(2,2,cw-4,ch-4);
    g.fillStyle=ink;[...text].forEach((ch_,n)=>{const bits=FONT[ch_]||FONT[" "];for(let b=0;b<15;b++)if(bits[b]==="1")g.fillRect(3+n*4+b%3,3+Math.floor(b/3),1,1)});
    c.style.width=cw*k+"px";c.style.height=ch*k+"px";
  }
  function paint(){
    init();if(!built)return;
    // with no animation to watch (autoplay, a replay, or the game is over) the heroes simply stand at the score
    const snap=(typeof autoPlay!=="undefined"&&autoPlay)||(typeof replaying==="function"&&replaying())||S.phase==="Game over";
    for(const i of [0,1]){if(snap&&!walking[i])shown[i]=S.p[i].score;if(!walking[i]){place(i,shown[i]);label(i,shown[i])}}
    // the leader's tag glows; when the two stand close together their tags lean apart so both can be read
    const lead=shown[0]-shown[1];
    heroes[0].hero.classList.toggle("leading",lead>0);heroes[1].hero.classList.toggle("leading",lead<0);
    const close=Math.abs(at(shown[0]).y-at(shown[1]).y)<64&&Math.abs(at(shown[0]).x-at(shown[1]).x)<90;
    // (the hero lower on the map shows their tag under their feet, so neither tag hides the other hero)
    const lower=at(shown[0]).y>=at(shown[1]).y?0:1,bothHome=shown[0]>=goal()&&shown[1]>=goal();
    // (at the bottom edge there's no room below: both tags go above, the upper one lifted clear)
    const floor=close&&!bothHome&&at(shown[lower]).y+40>H;
    for(const i of [0,1])heroes[i].hero.classList.toggle("tag-above2",floor&&i!==lower);
    for(const i of [0,1]){heroes[i].hero.classList.toggle("tag-below",bothHome||close&&!floor&&i===lower);heroes[i].hero.classList.toggle("tag-below2",bothHome&&i===1);heroes[i].hero.style.zIndex=i===lower?5:4} // (both above the spotlight's dusk, so both scores stay readable)
    // whoever is making a choice glows; whoever's Tribute it is this tale (the dealer) holds the Tribute's goblet
    const over_=S.phase==="Game over",who=over_?null:S.chooser??null;
    for(const i of [0,1]){heroes[i].hero.classList.toggle("choosing",who===i);heroes[i].cup.hidden=over_||S.dealer!==i||!S.round}
    // the spotlight: on the chooser, tinted their colour; lifted when nobody is choosing
    lit=who;spot.classList.toggle("on",who!=null);spot.dataset.who=who===1?"rival":"you";if(who!=null)place(who,shown[who]);
    // the end: whoever reached the hoard stands there cheering; at the final score, the winner cheers
    const over=S.phase==="Game over",winner=over?(S.lead>0?0:S.lead<0?1:null):null;
    for(const i of [0,1])heroes[i].hero.classList.toggle("arrived",S.raceEnd===i||winner===i);
    map.dataset.leader=lead>0?"you":lead<0?"rival":"even";
    map.setAttribute("aria-label","Score: you "+S.p[0].score+"💎 ("+biomeAt(S.p[0].score)+"), your rival "+S.p[1].score+"💎 ("+biomeAt(S.p[1].score)+"). "
      +(S.round&&!over_?(S.dealer?"It is your rival’s Tribute this tale. ":"It is your Tribute this tale. "):"")+(who===0?"You are choosing. ":who===1?"Your rival is choosing. ":"")
      +"The first to reach "+goal()+"💎, the Dragon’s Hoard, makes that tale the last; then each monomyth (25💎) and each Boon is added, and the higher total wins.");
  }
  // walk one hero to their score, one step per 💎, swinging their legs as they go
  // when a hero arrives, a little pixel "+3" (or "−2") pops above their head in their colour, rises and fades
  function pop(i,delta){
    if(!delta||!built)return;
    const text=(delta>0?"+":"-")+Math.abs(delta),c=document.createElement("canvas"),g=c.getContext("2d"),cw=text.length*4+3,ch=7;
    c.width=cw;c.height=ch;c.className="adv-pop"+(i?" adv-pop-rival":"");
    const ink=i?"#ffb877":"#a8cfff",dots=[];
    [...text].forEach((t,n)=>{const bits=FONT[t]||FONT[" "];for(let b=0;b<15;b++)if(bits[b]==="1")dots.push([2+n*4+b%3,1+Math.floor(b/3)])});
    g.fillStyle="#140a06";for(const [x,y] of dots)g.fillRect(x-1,y-1,3,3); // a dark pixel outline
    g.fillStyle=ink;for(const [x,y] of dots)g.fillRect(x,y,1,1);
    c.style.width=cw*3+"px";c.style.height=ch*3+"px";
    const h=heroes[i].hero;c.style.left=h.style.left;c.style.top=(parseFloat(h.style.top)-(h.classList.contains("tag-below")?62:84))+"px"; // (above the head, clear of the score tag)
    map.append(c);setTimeout(()=>c.remove(),1300);
  }
  function settle(i){
    init();if(!built)return Promise.resolve();
    const from=shown[i],to=S.p[i].score;
    if(from===to){paint();return Promise.resolve()}
    const fast=S.phase==="Toast";
    pop(i,to-from); // the moment the points reach the hero, before the walk
    if(reduced()||!document.body.animate){shown[i]=to;paint();return Promise.resolve()}
    const steps=Math.abs(Math.min(to,goal())-Math.min(from,goal())),duration=(fast?120:Math.min(1100,260+steps*45))/speed();
    walking[i]=true;const H_=heroes[i],t0=performance.now();
    return new Promise(resolve=>{
      function frame(now){
        const k=Math.min(1,(now-t0)/duration),v=from+(to-from)*k;
        const p=place(i,v);label(i,v);
        const step=Math.floor((now-t0)/(110/speed()))%2;H_.frames[0].hidden=step===1;H_.frames[1].hidden=step===0;
        H_.bob.style.translate="0 "+(step?-2:0)+"px";H_.bob.style.scale=(to>from?p.dx:-p.dx)<-.15?"-1 1":"1 1";
        if(k<1){requestAnimationFrame(frame);return}
        walking[i]=false;shown[i]=to;H_.frames[0].hidden=false;H_.frames[1].hidden=true;H_.bob.style.translate="";H_.bob.style.scale="";paint();resolve();
      }
      requestAnimationFrame(frame);
    });
  }
  // where score sparks should land: the hero's middle, in viewport coordinates
  function target(i=pendingPlayer){init();const r=heroes[i]?.img.getBoundingClientRect();return r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:{x:innerWidth-60,y:innerHeight/2}}
  function sync(){init();for(const i of [0,1])if(!walking[i])shown[i]=S.p[i].score;paint()}
  return {
    init,paint,settle,target,sync,
    pending:i=>S.p[i].score-shown[i],
    heroSrc:i=>ART[i][0],
    // the fairy minimap's interface, so the rest of the table can talk to the map without knowing which one it is
    asMinimap:()=>({paint,score(){},sync,fairySrc:()=>ART[0][0],
      target:i=>target(i??pendingPlayer),settle:(_,player)=>{pendingPlayer=player;return settle(player)},homecoming:async()=>{}})
  };
})();

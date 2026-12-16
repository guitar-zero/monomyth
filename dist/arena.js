"use strict";
const playSound=(()=>{
  const button=document.getElementById("soundBtn");
  let context,volume,muted=false;
  try{muted=localStorage.getItem("monomyth.sound")==="off"}catch{} // sound is on unless you've turned it off (older saved mutes are ignored)
  function update(){
    // a speaker icon: sound waves when on, crossed out when muted
    button.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>'+(muted?'<path d="M17 9l5 6M22 9l-5 6"/>':'<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>')+'</svg>';
    button.setAttribute("aria-label",muted?"Sound off: turn game sounds on":"Sound on: mute game sounds");button.title=muted?"Sound off":"Sound on";
    button.setAttribute("aria-pressed",String(!muted));
    if(volume)volume.gain.value=muted?0:.1;
  }
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(muted||!Audio)return;
    try{
      if(!context){
        context=new Audio();
        volume=context.createGain();volume.connect(context.destination);update();
      }
      if(context.state==="suspended")context.resume().catch(()=>{});
    }catch{}
  }
  unlock(); // start right away where the browser allows it; otherwise on the first click or key
  document.addEventListener("pointerdown",unlock,{capture:true});
  document.addEventListener("keydown",unlock,{capture:true});
  button.onclick=()=>{
    muted=!muted;
    try{localStorage.setItem("monomyth.sound",muted?"off":"on")}catch{}
    update();unlock();if(!muted)cue("pick");
  };
  update();
  const notes={
    lift:[580],pick:[680,870],slide:[345],deal:[280,350,310],
    play:[392,523],cheer:[392,523,659],count:[659,830],full:[523,659,784,1047],
    reset:[440,294,165],toast:[784,988],prophecy:[523,784,988],
    inscription:[659,784,1047],finale:[523,659,784,1047],award:[880,1047]
  };
  function cue(kind,delay=0,pitch=1){
    if(muted||context?.state!=="running"||!volume)return;
    const quiet=["lift","slide","deal"].includes(kind);
    notes[kind].forEach((hz,i)=>{
      const start=context.currentTime+delay+i*(quiet?.038:.065);
      const duration=quiet?.065:.15;
      const osc=context.createOscillator(),env=context.createGain();
      osc.type=quiet||kind==="reset"?"triangle":"sine";
      osc.frequency.setValueAtTime(hz*pitch,start);
      osc.frequency.exponentialRampToValueAtTime(hz*pitch*(quiet?.72:.97),start+duration);
      env.gain.setValueAtTime(.0001,start);
      env.gain.exponentialRampToValueAtTime(quiet?.13:.36,start+.008);
      env.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(env);env.connect(volume);
      osc.onended=()=>{osc.disconnect();env.disconnect()};
      osc.start(start);osc.stop(start+duration);
    });
  }
  return cue;
})();
(function(){
  const stage=document.getElementById("arena");
  const landscape=document.getElementById("clearing");
  const crowd=document.getElementById("crowd");
  const caption=document.getElementById("arenaCaption");
  const tellers=Array.from(stage.querySelectorAll(".performer"));
  const reduced=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let captionTimer=0, reactionIndex=0;
  // Foot positions in the clearing. Gaps between groups leave sight lines to the fire.
  const seats=[
    [16,36],[21,31],[26,34],[31,27],[36,28],[41,21],[47,24],[54,21],[59,24],[65,20],[71,26],[77,27],[82,34],
    [12,48],[17,44],[24,41],[29,36],[34,34],[40,30],[59,30],[65,32],[71,37],[78,41],[86,39],[88,49],
    [19,54],[26,51],[28,59],[34,62],[37,68],[43,72],[57,71],[63,65],[68,62],[74,54],[79,55],[83,49],
    [14,60],[20,66],[26,67],[32,73],[39,77],[60,77],[66,73],[73,70],[81,63],[87,60]
  ];
  const variants=document.getElementById("villagers").content.children;
  const seer=document.getElementById("oracle");
  const listeners=[...seats,[32,49]].map(([x,y],i)=>{
    const isSeer=i===seats.length;
    const person=isSeer?seer:document.createElement("span");
    person.classList.add("listener");
    const variant=isSeer?2:(i*7+Math.floor(i/5))%4;
    const sprite=isSeer?seer.querySelector(".seer-rig"):document.createElement("img");
    if(!isSeer)sprite.alt="";
    person.style.left=x+"%";person.style.top=y+"%";
    if(y>52)person.classList.add("front-of-fire"); // nearer the viewer than the fire: drawn over the flames
    person.style.setProperty("--beat",(2.8+(i%7)*.29)+"s");
    person.style.setProperty("--offset",(-i*.63)+"s");
    const drink=document.createElement("span");
    drink.className="toast-drink";
    person.style.setProperty("--toast-delay",(i%6)*55+"ms");
    person.style.setProperty("--cup-side",x<50?"65%":"3%");
    drink.classList.add(["stein","goblet","wood-cup"][i%3]);
    person.style.setProperty("--tribute-y",(x<50?1:-1)*(i%3)+"px");
    if(!isSeer)person.append(sprite);
    person.append(drink);
    return {person,sprite,variant,x,y};
  });
  [...listeners].sort((a,b)=>a.y-b.y).forEach(({person})=>crowd.append(person));
  // Crowd walks: everyone gathers wholly on the speaker's side, curving around the fire ring.
  const SAFE={x:15,y:14}; // fire ring, in % of the clearing; walkers keep outside it
  const polar=(x,y)=>{const u=(x-50)/SAFE.x,v=(y-50)/SAFE.y;return {a:Math.atan2(v,u),r:Math.hypot(u,v)}};
  const fromPolar=(a,r)=>[50+Math.cos(a)*r*SAFE.x,50+Math.sin(a)*r*SAFE.y];
  const movers=listeners.filter(l=>l.person!==seer);
  movers.forEach(l=>l.x0=l.x);
  // Villagers keep off the stepping-stone path.
  let zone=null;
  function pathZone(){
    const board=document.getElementById(S.raceTo?"adventure":"minimap")?.getBoundingClientRect(),a=stage.getBoundingClientRect();
    if(!board?.width||!a.width)return null;
    return {l:(board.left-a.left)/a.width*100-2.5,r:(board.right-a.left)/a.width*100+1.5,t:(board.top-a.top)/a.height*100-2,b:(board.bottom-a.top)/a.height*100+7};
  }
  function avoidPath(x,y){
    if(!zone||y<zone.t||y>zone.b||x<zone.l||x>zone.r)return [x,y];
    return [x<(zone.l+zone.r)/2?zone.l:zone.r,y];
  }
  function settleHomes(){
    zone=pathZone();
    for(const l of movers){
      const [x]=avoidPath(l.x0,l.y);
      if(x!==l.x){l.x=x;l.person.style.left=x+"%"}
    }
  }
  function sideSpots(owner,count){
    // Concentric arcs hugging the fire on one side; the middle of the inner arcs is left for the storyteller.
    const spots=[];
    [[1.15,11],[1.45,13],[1.75,15],[2.05,17]].forEach(([r,n],ring)=>{
      for(let k=0;k<n;k++){
        const a=Math.PI*(.05+.9*(k+.5)/n);
        if(ring<2&&Math.abs(Math.cos(a))<.3)continue;
        spots.push({a:owner?-a:a,r});
      }
    });
    return spots.sort((p,q)=>p.r-q.r).slice(0,count).map(p=>fromPolar(p.a,p.r));
  }
  function crowdPose(){
    const c=stage.classList;
    if(c.contains("active-toast")||c.contains("tribute-choice-phase"))return stage.dataset.focusOwner==="1"?"side1":"side0";
    return c.contains("toasting")?"step":"home";
  }
  function currentSpot(l){
    const t=getComputedStyle(l.person).translate;
    if(!t||t==="none")return [l.x,l.y];
    const [a,b="0px"]=t.split(" ");
    return [l.x+parseFloat(a)/(stage.clientWidth||1)*100,l.y+parseFloat(b)/(stage.clientHeight||1)*100];
  }
  function walk(l,[tx,ty],i){
    const [sx,sy]=currentSpot(l);
    const p0=polar(sx,sy),p1=polar(tx,ty);
    let da=p1.a-p0.a;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;
    const steps=Math.max(2,Math.ceil(Math.abs(da)/.2)),frames=[];
    for(let k=0;k<=steps;k++){
      const t=k/steps;
      const [x,y]=k===0?[sx,sy]:k===steps?[tx,ty]:avoidPath(...fromPolar(p0.a+da*t,Math.max(1.08,p0.r+(p1.r-p0.r)*t)));
      frames.push({translate:(x-l.x).toFixed(2)+"cqw "+(y-l.y).toFixed(2)+"cqh"});
    }
    l.walking?.cancel();
    l.walking=l.person.animate(frames,{duration:reduced()?0:900+520*Math.abs(da)+(i%5)*60,delay:reduced()?0:(i%6)*55+(i%4)*40,easing:"ease-in-out",fill:"forwards"});
  }
  let poseNow="home";
  function moveCrowd(){
    const pose=crowdPose();if(pose===poseNow)return;poseNow=pose;trackCart();
    if(pose.startsWith("side")){
      const spots=sideSpots(pose==="side1"?1:0,movers.length).sort((p,q)=>p[0]-q[0]);
      [...movers].sort((p,q)=>p.x-q.x).forEach((l,i)=>l.goal=spots[i]);
    }else for(const l of movers){
      if(pose==="step"){const p=polar(l.x,l.y);l.goal=fromPolar(p.a,Math.max(1.12,p.r*.6))}
      else l.goal=[l.x,l.y];
    }
    movers.forEach((l,i)=>{l.goal=avoidPath(...l.goal);walk(l,l.goal,i)});
  }
  let clearanceFrame=0,clearanceUntil=0;
  function clearCartPath(){
    const cart=stage.querySelector(".deck-station").getBoundingClientRect();
    const rail=seer.getBoundingClientRect();
    const listenersToMove=[];
    for(const listener of listeners){
      if(listener.person===seer)continue;
      const rect=listener.person.getBoundingClientRect();
      const top=rect.top-(listener.cartOffset||0),bottom=top+rect.height;
      let offset=0;
      if(rect.right>cart.left-3 && rect.left<rail.left+rail.width*.35 &&
         bottom>cart.top-3 && top<cart.bottom+3){
        // while the crowd gathers on one side of the fire, everyone steps round the cart toward that side
        const up=poseNow==="side1"?true:poseNow==="side0"?false:listener.y<49;
        offset=up?cart.top-3-bottom:cart.bottom+3-top;
      }
      if(Math.abs(offset-(listener.cartOffset||0))>.1)listenersToMove.push([listener,offset]);
    }
    for(const [listener,offset] of listenersToMove){
      listener.cartOffset=offset;
      listener.person.style.marginTop=offset+"px";
    }
    clearanceFrame=performance.now()<clearanceUntil?requestAnimationFrame(clearCartPath):0;
  }
  function trackCart(){
    clearanceUntil=performance.now()+1750/speed();
    if(!clearanceFrame && window.requestAnimationFrame)clearanceFrame=requestAnimationFrame(clearCartPath);
  }
  // the rival's choice in the Toast lights up for a quarter second before it moves
  async function rivalPick(ids){
    const cards=[...document.querySelectorAll("#cardStage .card")].filter(c=>ids.includes(Number(c.dataset.card)));
    if(!cards.length||reduced())return;
    cards.forEach(c=>c.classList.add("rival-pick"));playSound("pick");
    await pause(250);
    cards.forEach(c=>c.classList.remove("rival-pick"));
  }
  // a shrine card whose ability fires lights up for a moment (see uses() in game.js)
  window.spotlight=(player,c)=>{
    if(suit(c)===1&&!replaying())abyssAlert(player,c);
    celebrate(player,c);
    if(autoPlay||replaying())return;
    const shrine=[...document.querySelectorAll(".shrine.shrine-"+suit(c))].find(x=>!!x.closest(".rival-shrine")===(player===1));
    const card=shrine?.querySelector('.card[data-card="'+c+'"]');
    for(const e of [card,shrine?.querySelector(".shrine-name")].filter(Boolean)){e.classList.remove("spotlit");void e.offsetWidth;e.classList.add("spotlit");setTimeout(()=>e.classList.remove("spotlit"),1500/speed())}
    playSound("pick");
  };
  // whenever a shrine card fires, it leaps out of its shrine, loops all around the screen for 2 seconds trailing gold, and flies home
  const celebrating=new Set();
  window.celebrate=(player,c)=>{
    if(autoPlay||replaying()||reduced()||!document.body.animate||celebrating.has(c))return;
    const cell=[...document.querySelectorAll(".shrine.shrine-"+suit(c))].find(x=>!!x.closest(".rival-shrine")===(player===1));
    const home=cell?.querySelector('.card[data-card="'+c+'"]')||cell;
    const from=home?.getBoundingClientRect();if(!from?.width)return;
    celebrating.add(c);
    const ghost=face(c,null,true),W=innerWidth,H=innerHeight,size=Math.min(120,W*.1);
    ghost.classList.add("enshrine-flight","celebrate-flight");
    Object.assign(ghost.style,{left:from.left+from.width/2-size/2+"px",top:from.top+from.height/2-size*.7+"px",width:size+"px"});
    document.body.append(ghost);
    const card=home.classList?.contains("card")?home:null;if(card)card.style.visibility="hidden";
    // one lap of an ellipse around the screen, starting and ending at the shrine
    const sx=from.left+from.width/2,sy=from.top+from.height/2,cx=W/2,cy=H/2,rx=W*.36,ry=H*.32,a0=Math.atan2((sy-cy)/ry,(sx-cx)/rx),dir=player?1:-1,steps=10,small=Math.max(.2,from.width/size);
    const frames=[{transform:"translate(0,0) scale("+small+") rotate(0)",offset:0}];
    for(let k=1;k<steps;k++){const a=a0+dir*2*Math.PI*k/steps,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);
      frames.push({transform:"translate("+(x-sx)+"px,"+(y-sy)+"px) scale("+(1+.15*Math.sin(k*1.7))+") rotate("+dir*k*36+"deg)",offset:.06+.84*(k-1)/(steps-2)})}
    frames.push({transform:"translate(0,0) scale("+small+") rotate("+dir*360+"deg)",offset:1});
    const T=2000/speed(),fly=ghost.animate(frames,{duration:T,easing:"ease-in-out",fill:"forwards"});
    const trail=setInterval(()=>{const r=ghost.getBoundingClientRect(),m=node("i","enshrine-mote");
      Object.assign(m.style,{left:r.left+r.width*Math.random()+"px",top:r.top+r.height*Math.random()+"px"});document.body.append(m);
      m.animate([{opacity:1,transform:"translate(-50%,-50%) scale(1.2)"},{opacity:0,transform:"translate(-50%,calc(-50% + 24px)) scale(.2)"}],{duration:700,easing:"ease-out"}).finished.then(()=>m.remove(),()=>m.remove());
    },40);
    fly.finished.catch(()=>{}).then(()=>{clearInterval(trail);ghost.remove();if(card)card.style.visibility="";celebrating.delete(c)});
  };
  // an Abyss power firing gets a purple notice at the top of the table
  function abyssAlert(player,c){
    let box=document.querySelector(".abyss-alerts");
    if(!box){box=document.createElement("div");box.className="abyss-alerts";box.setAttribute("role","status");document.getElementById("arena").append(box)}
    const note=document.createElement("div");note.className="abyss-alert";
    const head=document.createElement("strong");head.append(suitIcon(1),document.createTextNode((player?"Your rival’s ":"Your ")+cardName(c)+" stirs"));
    const text=document.createElement("span");text.append(...ruleNodes(rule(c)));
    note.append(head,text);box.append(note);
    while(box.childElementCount>3)box.firstChild.remove();
    setTimeout(()=>{note.classList.add("out");setTimeout(()=>note.remove(),320)},3200/speed());
  }
  // a freshly enshrined card rises from the offering in a golden glow, arcs over the table and sinks into its shrine
  async function enshrineFlight(player,c){
    const snap=enshrineSnapshot?.c===c?enshrineSnapshot:null;enshrineSnapshot=null;
    const cell=[...document.querySelectorAll(".shrine.shrine-"+suit(c))].find(x=>!!x.closest(".rival-shrine")===(player===1));
    if(!cell||reduced()||!document.body.animate)return;
    // where it starts: the offering you chose it from, else the rival's offering still on view, else wherever the card was (stash, prophecy)
    const src=snap?null:document.querySelector(['.shrine-altar .altar-card','.offering-panel .card','#stash .card','#rivalStash .card','#cutCard .card','#hand .card'].map(z=>z+'[data-card="'+c+'"]').join(","));
    const from=snap?.rect||src?.getBoundingClientRect();
    if(!from?.width)return;
    const to=cell.getBoundingClientRect(),ghost=face(c,null,true);
    ghost.classList.add("enshrine-flight");
    Object.assign(ghost.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px"});
    document.body.append(ghost);
    const dx=to.left+to.width/2-(from.left+from.width/2),dy=to.top+to.height/2-(from.top+from.height/2),end=Math.max(.15,Math.min(1,to.height/from.height));
    // the copy already drawn in the shrine waits until the flight lands
    const landed=cell.querySelector('.card[data-card="'+c+'"]');if(landed)landed.style.visibility="hidden";
    // slow and glorious: it lifts into a burst of golden rays and hangs there, then sails in a high arc, trailing sparkles, and sinks into its shrine
    const T=3600/speed(),lift=Math.min(70,from.top-20),rise="translate(0,"+-lift+"px) scale(1.35)";
    const rays=node("i","enshrine-rays");Object.assign(rays.style,{left:from.left+from.width/2+"px",top:from.top+from.height/2-lift+"px",width:from.width*3+"px",height:from.width*3+"px"});
    document.body.append(rays);
    rays.animate([{opacity:0,transform:"translate(-50%,-50%) scale(.3) rotate(0)"},{opacity:1,transform:"translate(-50%,-50%) scale(1) rotate(40deg)",offset:.3},{opacity:.9,transform:"translate(-50%,-50%) scale(1.1) rotate(80deg)",offset:.6},{opacity:0,transform:"translate(-50%,-50%) scale(1.4) rotate(120deg)"}],{duration:T*.45,easing:"ease-out",fill:"forwards"}).finished.then(()=>rays.remove(),()=>rays.remove());
    const flight=ghost.animate([
      {transform:"translate(0,0) scale(1)",filter:"brightness(1)",easing:"cubic-bezier(.2,.8,.3,1)"},
      {transform:rise+" rotate(-3deg)",filter:"brightness(1.35)",offset:.18,easing:"ease-in-out"},
      {transform:rise+" rotate(2deg)",filter:"brightness(1.5)",offset:.32,easing:"ease-in-out"},
      {transform:rise+" rotate(0)",filter:"brightness(1.4)",offset:.4,easing:"ease-in"},
      {transform:"translate("+dx*.45+"px,"+(dy*.45-lift-90)+"px) scale("+(end+.55)+") rotate(8deg)",filter:"brightness(1.5)",offset:.66,easing:"linear"},
      {transform:"translate("+dx*.85+"px,"+(dy*.85-30)+"px) scale("+(end+.15)+") rotate(3deg)",filter:"brightness(1.7)",offset:.84,easing:"ease-out"},
      {transform:"translate("+dx+"px,"+dy+"px) scale("+end+") rotate(0)",filter:"brightness(2)",opacity:1,offset:.94},
      {transform:"translate("+dx+"px,"+dy+"px) scale("+end*.85+")",filter:"brightness(2.4)",opacity:0}
    ],{duration:T,fill:"forwards"});
    // a trail of golden motes shed along the arc
    const trail=setInterval(()=>{
      const t=flight.currentTime/T;if(!(t>.38&&t<.95))return;
      const r=ghost.getBoundingClientRect(),m=node("i","enshrine-mote");
      Object.assign(m.style,{left:r.left+r.width*(.2+Math.random()*.6)+"px",top:r.top+r.height*(.3+Math.random()*.5)+"px"});document.body.append(m);
      m.animate([{opacity:1,transform:"translate(-50%,-50%) scale(1)"},{opacity:0,transform:"translate(calc(-50% + "+(Math.random()*30-15)+"px),calc(-50% + "+(20+Math.random()*30)+"px)) scale(.2)"}],{duration:900,easing:"ease-out"}).finished.then(()=>m.remove(),()=>m.remove());
    },45);
    await flight.finished.catch(()=>{});clearInterval(trail);
    ghost.remove();if(landed)landed.style.visibility="";
  }
  // a freshly enshrined card makes its shrine flare with light and sparkles
  function consecrate(player,c){
    const cell=[...document.querySelectorAll(".shrine.shrine-"+suit(c))].find(x=>!!x.closest(".rival-shrine")===(player===1));
    if(!cell||reduced())return;
    cell.classList.remove("consecrated");void cell.offsetWidth;cell.classList.add("consecrated");
    setTimeout(()=>cell.classList.remove("consecrated"),1600/speed());
  }
  function faceFire(){
    const width=stage.clientWidth||800,height=stage.clientHeight||600;
    stage.style.setProperty("--person-size",Math.max(22,Math.min(width*.056,height*.08,66))+"px");
    stage.style.setProperty("--fire-card-scale",Math.max(51,Math.min(width*.0765,79.5))/136);
    trackCart();
    settleHomes();
    moveCrowd();
    const focus=poseNow==="side1"?[50,40]:poseNow==="side0"?[50,66]:[50,50];
    for(const {sprite,x:homeX,y:homeY,variant,goal} of listeners){
      const [x,y]=goal||[homeX,homeY];
      // the seer keeps their shaman costume and always faces the fire (to their right)
      if(sprite.classList.contains("seer-rig")){sprite.querySelector("img").style.scale=focus[0]>x?"-1 1":"1 1";continue}
      const portrait=sprite;
      const dx=(focus[0]-x)*width,dy=(focus[1]-y)*height;
      const angle=Math.atan2(Math.abs(dy),Math.abs(dx));
      let view;
      if(angle>3*Math.PI/8)view=dy>0?0:1; // Front or back
      else if(angle<Math.PI/8)view=2; // Profile
      else view=dy>0?3:4; // Three-quarter front or back
      const asset=variants[view*4+variant];
      if(portrait.dataset.view!==String(view)){
        portrait.src=asset.src;
        portrait.dataset.view=String(view);
      }
      portrait.style.scale=view>=2&&dx>0?"-1 1":"1 1";
    }
  }
  new MutationObserver(faceFire).observe(stage,{attributes:true,attributeFilter:["class","data-focus-owner"]});
  faceFire();
  if(window.ResizeObserver)new ResizeObserver(faceFire).observe(stage);
  else window.addEventListener("resize",faceFire);
  function react(player,big){
    if(reduced())return;
    reactionIndex++;
    listeners.forEach(({sprite,x,y},i)=>{
      if(!sprite.animate || (!big&&(i+reactionIndex)%4!==0))return;
      const distance=Math.hypot(x-50,y-(player?36:64));
      const tilt=(x<50?1:-1)*(big?9:5);
      sprite.getAnimations().filter(animation=>animation.id==="reaction").forEach(animation=>animation.cancel());
      sprite.animate([
        {transform:"none"},
        {transform:"translateY(-"+(big?11+i%8:3)+"%) rotate("+tilt+"deg)",offset:.35},
        {transform:"translateY(1%) scaleY(.96)",offset:.7},
        {transform:"none"}
      ],{id:"reaction",duration:(big?640:400)+(i%5)*40,delay:distance*5+(i%3)*36,easing:"ease-out"});
    });
  }
  stage.style.backgroundImage="url("+landscape.src+")";
  function flyCard(player,play){
    const area=stage.getBoundingClientRect();
    if(!area.width || !Element.prototype.animate)return;
    const stash=play.source==="stash";
    const card=player===0?document.querySelector((stash?"#stash":"#hand")+' [data-card="'+play.c+'"]'):null;
    const fallback=stash&&player===0?document.getElementById("hoard"):tellers[player];
    const start=card?.getBoundingClientRect().width?card.getBoundingClientRect():fallback.getBoundingClientRect();
    render();
    const target=document.querySelector("#pile .card:last-child");
    if(!target)return;
    const dest=target.getBoundingClientRect();
    const flyer=face(play.c,null,true);
    flyer.classList.add("flying-card");
    flyer.setAttribute("aria-hidden","true");
    stage.append(flyer);
    const x=start.left+start.width/2-area.left,y=start.top+start.height/2-area.top;
    const endX=dest.left+dest.width/2-area.left,endY=dest.top+dest.height/2-area.top;
    const width=flyer.offsetWidth||100,scale=dest.width/width;
    const pose=(px,py,size)=>"translate("+px+"px,"+py+"px) translate(-50%,-50%) scale("+size+")";
    target.style.visibility="hidden";
    const flight=flyer.animate([
      {transform:pose(x,y,player ? .42 : .92)},
      {transform:pose(x*.55+endX*.45+(player?-16:16),Math.min(y,endY)-30,.65),offset:.54},
      {transform:pose(endX,endY,scale)}
    ],{duration:420,easing:"cubic-bezier(.23,.65,.38,1)",fill:"forwards"});
    return flight.finished.catch(()=>{}).finally(()=>{flyer.remove();target.style.visibility=""});
  }
  function stockFlight(from,to,delay=0){
    if(!from||!to)return;
    playSound("slide",delay/1000);
    if(reduced()||!stage.animate)return;
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const card=document.createElement("i");
    card.className="back stock-flight";card.ariaHidden="true";
    document.body.append(card);
    const position=r=>"translate("+ (r.left+r.width/2)+"px,"+(r.top+r.height/2)+"px) translate(-50%,-50%)";
    return card.animate([{transform:position(a)},{transform:position(b)}],
      {duration:320,delay,easing:"ease-in-out"}).finished.finally(()=>card.remove());
  }
  // Extra cards: each flies from the deck to the myth card that caused it, which wiggles, and only then into the hand.
  // Until it lands its place in the hand stays hidden (a render in the meantime keeps it so: see hideArrivals in ui.js).
  const arriving=new Set();
  const handSlot=(i,c)=>i?document.querySelectorAll("#backs .back")[S.p[1].hand.indexOf(c)]:document.querySelector('#hand [data-card="'+c+'"]');
  window.hideArrivals=()=>{for(const c of arriving)for(const i of [0,1])if(S.p[i].hand.includes(c)){const slot=handSlot(i,c);if(slot)slot.style.visibility="hidden"}};
  const mythCard=src=>{const cell=src&&[...document.querySelectorAll(".shrine.shrine-"+suit(src.c))].find(x=>!!x.closest(".rival-shrine")===(src.who===1));return cell?.querySelector('.card[data-card="'+src.c+'"]')||cell};
  function wiggleSource(card){
    card.getAnimations().filter(a=>a.id==="source-wiggle").forEach(a=>a.cancel());
    playSound("pick");
    return card.animate([0,-9,8,-7,5,-3,0].map((d,k)=>({rotate:d+"deg",scale:k&&k<6?1.35:1,filter:k&&k<6?"brightness(1.2) drop-shadow(0 0 8px #ffd56b)":"none"})),{id:"source-wiggle",duration:560,easing:"ease-in-out"});
  }
  async function extraFlight(i,c,src,{delay=0,lost=false,later=false}={}){
    const flyer=document.createElement("i");
    try{
      await pause(delay);
      const at=(e,lift=0,size=1)=>{const r=e.getBoundingClientRect();return "translate("+(r.left+r.width/2)+"px,"+(r.top+r.height/2-lift)+"px) translate(-50%,-50%) scale("+size+")"};
      const go=(from,to,duration)=>flyer.animate([{transform:from},{transform:to}],{duration,easing:"ease-in-out",fill:"forwards"}).finished;
      flyer.className="back stock-flight extra-flight";flyer.ariaHidden="true";document.body.append(flyer);
      let here=at(document.getElementById("stock"));
      const source=mythCard(src);
      if(source?.getBoundingClientRect().width){
        const there=at(source,0,.8);playSound("slide");
        await go(here,there,420);here=there;
        await wiggleSource(source).finished.catch(()=>{});
      }
      if(lost){await flyer.animate([{transform:here,opacity:1},{transform:here+" translateY(40px) rotate(20deg)",opacity:0}],{duration:360,easing:"ease-in",fill:"forwards"}).finished;return}
      const slot=later?null:handSlot(i,c),to=slot?.getBoundingClientRect().width?slot:tellers[i];
      playSound("deal");await go(here,at(to),420);
    }catch{}finally{
      flyer.remove();arriving.delete(c);
      const slot=later||lost?null:handSlot(i,c);if(slot)slot.style.visibility="";
    }
  }
  // Points fly from the cards that earned them to the peg on the board.
  // Sparks fly from every scoring card to the goblin; then the goblin hops one stone per point.
  async function settleBoard(player,sources){
    // a fairy won this move: the road is shown reaching its end first, then she goes home and a new fairy appears
    // (race-to-121 rules) no fairy: each hero walks to their own score on the adventure map
    const race=!!S.raceTo,homecoming=race?[]:S.fairyQueue.splice(0),goal=homecoming.length?(homecoming[0]===0?WIN:-WIN):S.lead;
    if(race?!Adventure.pending(player):goal===boardShown&&!homecoming.length){paintBoard();return}
    const delta=goal-boardShown,pts=race?Adventure.pending(player):player===0?delta:-delta;
    const nodes=[...new Set(sources.map(q=>typeof q==="string"?document.querySelector(q):q).filter(Boolean))];
    let rects=nodes.filter(x=>x.matches(".card")).map(x=>x.getBoundingClientRect()).filter(r=>r.width);
    if(!rects.length)rects=nodes.map(x=>x.getBoundingClientRect()).filter(r=>r.width).slice(0,1);
    if(rects.length&&!reduced()&&document.body.animate){
      const {x:tx,y:ty}=Minimap.target(player);
      const at=(x,y,size)=>"translate("+x+"px,"+y+"px) translate(-50%,-50%) scale("+size+")";
      const quick=S.phase==="Toast"; // Toast scoring moves at 0.1s a combo
      await Promise.all(rects.map((from,k)=>{
        const chip=document.createElement("b");
        chip.className="score-flight"+(player?" rival":"")+(pts<0?" loss":"")+(k?" spark":"");chip.ariaHidden="true";
        if(!k)chip.textContent=(pts<0?"−":"+")+Math.abs(pts);
        document.body.append(chip);
        const sx=from.left+from.width/2,sy=from.top+from.height/2,midX=sx*.4+tx*.6,midY=Math.min(sy,ty)-60;
        return chip.animate([
          {transform:at(sx,sy,.6),opacity:0},
          {transform:at(sx,sy-18,1.2),opacity:1,offset:.2},
          {transform:at(midX,midY,1),opacity:1,offset:.6},
          {transform:at(tx,ty,.4),opacity:.85}
        ],{duration:quick?100:760,delay:k*(quick?10:90),easing:"cubic-bezier(.35,.1,.35,1)",fill:"both"}).finished.catch(()=>{}).then(()=>chip.remove());
      }));
    }
    await Minimap.settle(goal,player);
    boardBack=boardShown;boardShown=goal;paintBoard();
    for(const side of homecoming){await Minimap.homecoming(side);boardBack=boardShown;boardShown=S.lead;paintBoard()}
    playSound("award",0,pts<0?.75:1.1);
  }

  const cardSources=ids=>ids.flatMap(c=>["#cardStage","#hand","#pile","#cutCard","#stash","#rivalStash",".corner-shrine"].map(z=>z+' .card[data-card="'+c+'"]'));
  arenaEvent=async(player,kind,message,play)=>{
    if(autoPlay||replaying())return;
    const stock=document.getElementById("stock");
    if(kind==="count-rise")playSound(total()===31?"full":"count",0,.85+total()/100);
    else if(kind==="count-reset")playSound("reset");
    else if(kind==="peg-award")playSound("award");
    else if(["deal","play","cheer","toast","prophecy","inscription","finale"].includes(kind))playSound(kind);
    if(kind==="count-rise"||kind==="count-reset"){
      paintMeter();
      const meter=document.getElementById("meter");
      if(reduced()||!stage.animate)return;
      const tally=total(),reset=kind==="count-reset";
      const bounds=meter.getBoundingClientRect(),fire=stage.getBoundingClientRect();
      const centerX=bounds.left+bounds.width/2,centerY=bounds.top+bounds.height/2;
      function particle(type,points,duration,delay){
        const spark=document.createElement("i");
        spark.className="count-particle "+type;spark.ariaHidden="true";
        document.body.append(spark);
        return spark.animate(points.map(([x,y,size,opacity])=>({
          transform:"translate("+x+"px,"+y+"px) scale("+size+")",opacity
        })),{duration,delay,easing:"ease-out",fill:"both"}).finished.finally(()=>spark.remove());
      }
      if(!reset){
        const x=fire.left+fire.width*.5,y=fire.top+fire.height*.5;
        await Promise.all([0,1,2].map(j=>particle("spark",[
          [x,y,1,0],[(x+centerX)/2,(y+centerY)/2-30-j*8,1.15,1],[centerX,centerY,.65,1]
        ],280,j*36)));
      }
      const effect=reset?"snuffed":tally===31?"blazing":"kindled";
      meter.classList.add(effect);
      try{
        if(reset||tally===31){
          const n=reset?8:18;
          await Promise.all(Array.from({length:n},(_,j)=>{
            const angle=j/n*Math.PI*2,dx=reset?(j%4-1.5)*15:Math.cos(angle)*58;
            const dy=reset?-40-(j%3)*13:Math.sin(angle)*50;
            return particle(reset?"smoke":"spark",[[centerX,centerY,.5,0],
              [centerX+dx*.4,centerY+dy*.4,1,1],[centerX+dx,centerY+dy,reset?2:.25,0]],550,j%4*40);
          }));
        }else await pause(145);
      }finally{meter.classList.remove(effect)}
      return;
    }
    if(kind==="round-end"){render();return pause(1400)}
    if(kind==="round-start"){
      // the seer carries the Tribute grail across to the new dealer, then a big animated "Tale N!" banner
      const pot=document.getElementById("tributePot"),from=pot.getBoundingClientRect();
      render();
      const to=pot.getBoundingClientRect();
      if(play.round>1&&from.width&&to.width&&Math.hypot(from.left-to.left,from.top-to.top)>20&&!reduced())await Turnfly.carry(pot,from,to);
      const banner=document.createElement("div");banner.className="round-banner";banner.setAttribute("role","status");
      const last=S.lastTale!=null&&play.round>=S.lastTale;
      if(S.castleEndgame&&S.landing){
        banner.classList.add("sudden");
        banner.innerHTML='<span class="rb-kicker">Faerie Finale · '+(last?'2':'1')+' of 2</span><strong>'+(last?'Final tale!':'Two tales left!')+'</strong>';
        react(S.landing.by,true);
      }else if(last){banner.classList.add("sudden");banner.innerHTML="<span class=\"rb-kicker\">Faerie Finale</span><strong>Final tale!</strong>";render()}
      else banner.innerHTML="<span class=\"rb-kicker\">A new tale begins</span><strong>Tale "+play.round+"!</strong>";
      stage.append(banner);playSound(last?"reset":"full");if(last)setTimeout(()=>playSound("finale"),420/speed());
      if(last)await pause(reduced()?600:900);
      await pause(reduced()?900:1900);banner.remove();return;
    }
    if(kind==="tribute-in"){
      // discarded cards fly into the Tribute grail: yours face up from your hand, the rival's as backs from theirs
      const shots=player===0?(tributeSnapshot||[]):[];tributeSnapshot=null;
      render();
      const pot=document.getElementById("tributePot"),cup=pot?.querySelector(".grail-cup");
      if(!cup||reduced())return;
      const fresh=[...pot.querySelectorAll(".grail-cards .back")].slice(-play.ids.length);
      fresh.forEach(b=>b.style.visibility="hidden");
      const c=cup.getBoundingClientRect(),cx=c.left+c.width/2,cy=c.top+c.height*.25;
      const flights=play.ids.map((id,k)=>{
        let ghost,from;
        const snap=shots.find(x=>x.c===id);
        if(snap){ghost=snap.node;from=snap.rect;ghost.classList.add("tribute-flight");}
        else{from=((play.fromDeck&&document.getElementById("stock"))||document.getElementById("backs")).getBoundingClientRect();ghost=document.createElement("i");ghost.className="back tribute-flight";from={left:from.left+from.width/2-14,top:from.top,width:28,height:40}}
        Object.assign(ghost.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
        document.body.append(ghost);
        const dx=cx-(from.left+from.width/2),dy=cy-(from.top+from.height/2),end=Math.max(.12,c.width*.5/from.width);
        playSound("slide",k*.12);
        return ghost.animate([
          {transform:"translate(0,0) rotate(0) scale(1)"},
          {transform:"translate("+dx*.55+"px,"+(dy*.55-60)+"px) rotate("+(k?14:-14)+"deg) scale("+(end+(1-end)*.45)+")",offset:.55},
          {transform:"translate("+dx+"px,"+dy+"px) rotate("+(k?8:-8)+"deg) scale("+end+")",opacity:1,offset:.9},
          {transform:"translate("+dx+"px,"+(dy+8)+"px) rotate(0) scale("+end*.8+")",opacity:0}
        ],{duration:760,delay:k*120,easing:"cubic-bezier(.4,.1,.3,1)",fill:"backwards"}).finished.catch(()=>{}).then(()=>{ghost.remove();if(fresh[k])fresh[k].style.visibility=""});
      });
      await Promise.all(flights);fresh.forEach(b=>b.style.visibility="");playSound("pick");return;
    }
    // (race rules) the Dragon's Den: the map's sleeping dragon curls up at the banner's right end, snoring
    function dragonArt(){
      const ROWS=["..................S...S...S.........",".................oWo.oWo.oWo........","................oWWWoWWWoWWWo.....oo","...............oWwWWWwWWWwWWo....oSS",".....T.T.....ooRRRRRRRRRRRRRRo..oSSo","....oToTo..ooRRRRRRRRRRRRRRRRRo.oRo.","...oRRRRRooRRRRRRRRRRRRRRRRRRRRooRo.","..oRRRRRRRoRRRRRRRRRRRRRRRRRRRRRRo..",".oRRRReeeRoRRBBBBBBBRRRRRRRRRRRRo...","oRRRRRRRRRRRBBBBBBBBBRRRRRRRRRRo....","nRRpRRRRRRRBBBBBBBBBBBRRRRRRRRo.....","oooooooooooooooooooooooooooooo......"];
      const pal={o:"#3a121e",n:"#3a121e",e:"#3a121e",R:"#e85c50",W:"#b03446",w:"#782032",S:"#b03446",T:"#ffecbe",B:"#ffd68c",C:"#ffecbe",p:"#ff96aa"};
      const c=document.createElement("canvas"),g=c.getContext("2d");c.width=ROWS[0].length;c.height=ROWS.length;c.className="den-dragon";c.setAttribute("aria-hidden","true");
      ROWS.forEach((row,y)=>[...row].forEach((ch,x)=>{if(pal[ch]){g.fillStyle=pal[ch];g.fillRect(x,y,1,1)}}));
      const box=document.createElement("span");box.className="den-art";box.append(c,Object.assign(document.createElement("b"),{className:"den-zzz",textContent:"z"}));return box;
    }
    if(kind==="shrine-complete"){
      // a big golden banner when a shrine of every suit is finished
      const b=document.createElement("div");b.className="shrine-complete";b.innerHTML="<b>"+(play?.title||"Monomyth!")+"</b>"+(message?"<span>"+message+"</span>":"");
      if(play?.dragon)b.append(dragonArt());b.classList.toggle("dragon-den",!!play?.dragon);
      document.getElementById("arena").append(b);playSound("finale");
      await pause(reduced()?900:play?.dragon?2600:1900);b.classList.add("leaving");await pause(300);b.remove();return;
    }
    if(kind==="go-pop"){
      // the rival calls "Go!": a bubbly word pops up over their head
      const img=document.querySelector(player===1?".performer-rival img":".performer-you img")?.getBoundingClientRect();
      if(!img?.width)return;
      const pop=document.createElement("div");pop.className="go-pop";pop.textContent="Go!";
      pop.style.left=(img.left+img.width/2)+"px";pop.style.top=(img.top-6)+"px";
      document.body.append(pop);playSound("pick");
      await pause(reduced()?600:1050);pop.remove();return;
    }
    if(kind==="stash-fly"&&player===1)await rivalPick([play.c]);
    if(kind==="stash-fly"){
      // the chosen card flies from the scoring area into its owner's stash; the rest of its combo fades away
      const live=Array.from(document.querySelectorAll("#cardStage .card"),x=>({c:Number(x.dataset.card),rect:x.getBoundingClientRect(),node:x.cloneNode(true)}));
      const snap=(stashSnapshot&&stashSnapshot.length?stashSnapshot:live).filter(s=>s.rect.width&&play.ids.includes(s.c));
      stashSnapshot=null;
      const ghost=s=>{const n=s.node;n.querySelector(".stash-choice")?.remove();Object.assign(n.style,{position:"fixed",left:s.rect.left+"px",top:s.rect.top+"px",width:s.rect.width+"px",height:s.rect.height+"px",margin:"0",zIndex:"45",pointerEvents:"none",transformOrigin:"0 0",transform:"none",visibility:"visible"});document.body.append(n);return n};
      const ghosts=reduced()?[]:snap.map(s=>({...s,el:ghost(s)}));
      render();
      const mine=ghosts.find(g=>g.c===play.c),rest=ghosts.filter(g=>g!==mine);
      const fades=rest.map(g=>g.el.animate([{opacity:1,transform:"none",filter:"none"},{opacity:0,transform:"scale(.82) translateY(10px)",filter:"blur(2px)"}],{duration:360,easing:"ease-in",fill:"forwards"}).finished.catch(()=>{}).then(()=>g.el.remove()));
      const dest=document.querySelector((player?"#rivalStash":"#stash")+' .card[data-card="'+play.c+'"]');
      if(mine&&dest){
        const from=mine.rect,to=dest.getBoundingClientRect();dest.style.visibility="hidden";playSound("lift");
        await mine.el.animate([{transform:"none"},{transform:"translate("+((from.left+to.left)/2-from.left)+"px,"+(Math.min(from.top,to.top)-90-from.top)+"px) scale("+((1+to.width/from.width)/2)+") rotate(-6deg)",offset:.45},{transform:"translate("+(to.left-from.left)+"px,"+(to.top-from.top)+"px) scale("+(to.width/from.width)+")"}],{duration:700,easing:"cubic-bezier(.35,.1,.3,1)",fill:"forwards"}).finished.catch(()=>{});
        dest.style.visibility="";
      }
      mine?.el.remove();await Promise.all(fades);return;
    }
    if(kind==="board"&&player===1&&S.phase==="Toast")await rivalPick(play.ids);
    if(kind==="board"){render();return settleBoard(player,[...cardSources(play.ids),player?".performer-rival":".performer-you"])}
    if(kind==="collect"){
      return Promise.all([...stage.querySelectorAll("#pile .card,#tributePot .back,#cutCard .card")].map((c,i)=>stockFlight(c,stock,i*28)));
    }
    if(kind==="deal"){
      const extras=play?.extras||[],moving=!reduced()&&!!stock.animate;
      if(moving)extras.forEach(x=>arriving.add(x.c));
      render();
      if(!moving)return;
      return (async()=>{
        await stock.animate([{transform:"translateX(0)"},{transform:"translateX(12px)"},{transform:"translateX(0)"}],{duration:180,iterations:2}).finished;
        const flights=[];
        for(let j=0;j<6;j++)for(const i of [1-player,player]){
          const c=S.p[i].hand[S.p[i].hand.length-extras.filter(x=>x.i===i).length-6+j]; // (the extras sit after the six)
          const target=handSlot(i,c);
          if(target)target.style.visibility="hidden";
          flights.push(Promise.resolve(stockFlight(stock,target,flights.length*52)).finally(()=>{if(target)target.style.visibility=""}));
        }
        await Promise.all(flights);
        await Promise.all(extras.map((x,k)=>extraFlight(x.i,x.c,{who:x.i,c:x.src},{delay:k*380})));
      })();
    }
    if(kind==="draw"){
      const {cards,src,lost=[],later=false}=play;
      if(reduced()||!stock.animate){if(!later)render();return}
      if(!later){for(const c of cards)if(!lost.includes(c))arriving.add(c);render()}
      // the card that caused it may still be flying its lap around the table: wait until it's home
      for(let k=0;src&&celebrating.has(src.c)&&k<40;k++)await pause(75);
      await Promise.all(cards.map((c,k)=>extraFlight(player,c,src,{delay:k*380,lost:lost.includes(c),later})));
      return;
    }
    if(kind==="empty-toast"){render();return pause(850)}
    if(kind==="toast"){
      render();
      return pause(reduced()?500:1700);
    }
    if(kind==="peg-award"){
      render();
      const panel=document.getElementById("pegAward");panel.dataset.who=player?"rival":"you";
      const labels=play.hits.map(hitLabel);
      const points=play.hits.reduce((sum,hit)=>sum+hit[1],0);
      panel.replaceChildren(node("small","",player?"Your rival":"You"),node("strong","",points+"💎"),node("span","",labels.map((label,i)=>play.hits.length>1?label+" "+play.hits[i][1]+"💎":label).join(" · ")));
      stage.classList.add("scoring");
      return Promise.all([
        settleBoard(player,["#pile .card:last-child","#meter"]),
        pause(1050+250*(labels.length-1))
      ]).then(async()=>{
        // the diamonds shrink and zip over to the fairy on the minimap
        const r=panel.getBoundingClientRect(),t=Minimap.target(player);
        if(!reduced()&&r.width&&t)await panel.animate([{translate:"0 0",scale:1,opacity:1},{translate:(t.x-(r.left+r.width/2))+"px "+(t.y-(r.top+r.height/2))+"px",scale:.08,opacity:.8}],{duration:380,easing:"cubic-bezier(.55,0,.85,.35)"}).finished.catch(()=>{});
        stage.classList.remove("scoring");panel.replaceChildren();
      });
    }
    if(kind==="prophecy"){
      render();
      const oracle=document.getElementById("oracle");
      caption.textContent=message+" The crowd gasps.";
      clearTimeout(captionTimer);
      stage.classList.add("acclaim");
      if(!reduced()){
        oracle.classList.add("revealing");
        stage.classList.add("cutting");
        stockFlight(stock,oracle);
        listeners.forEach(({sprite,x,y,variant})=>{
          if(sprite.classList.contains("seer-rig"))return;
          sprite.animate?.([
            {transform:"none"},{transform:"translateY(2%) scaleY(.94)",offset:.25},
            {transform:"translateY(-14%) rotate("+((x<50)?-6:6)+"deg)",offset:.55},{transform:"none"}
          ],{duration:550,delay:500+Math.hypot(x-50,y-22)*5});
        });
      }
      return pause(reduced()?450:1650).then(async()=>{
        await stockFlight(oracle,document.getElementById("cutCard"));
        stage.classList.remove("cutting");
        oracle.classList.remove("revealing");
        stage.classList.remove("acclaim");caption.textContent="";
      });
    }
    const big=kind!=="play",active=tellers[player],other=tellers[1-player];
    if(!reduced()){
      for(const t of tellers)t.classList.remove("telling","listening","celebrating","flourishing");
      stage.classList.remove("casting","burst");
      void active.offsetWidth;
      stage.dataset.caster=player;
      stage.classList.add(big?"burst":"casting");
      active.classList.add(kind==="inscription"||kind==="finale"?"flourishing":big?"celebrating":"telling");other.classList.add("listening");
    }
    react(player,big);
    const flight=play&&!reduced()?flyCard(player,play):undefined;
    if(!big)return flight;
    if(kind==="inscription"&&S.p[player].story.length){const c=S.p[player].story.at(-1);enshrineFlight(player,c).then(()=>consecrate(player,c))}
    const description=kind==="inscription"?"The circle applauds.":kind==="finale"?"The crowd rises.":"A cheer goes up.";
    caption.textContent=message+" "+description;
    stage.classList.add("acclaim");clearTimeout(captionTimer);
    captionTimer=setTimeout(()=>{stage.classList.remove("acclaim");caption.textContent=""},3200/speed());
    return flight;
  };
})();

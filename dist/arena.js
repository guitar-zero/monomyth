"use strict";
const playSound=(()=>{
  const button=document.getElementById("soundBtn");
  let context,volume,muted=false;
  try{muted=localStorage.getItem("monomyth-muted")==="true"}catch{}
  function update(){
    button.textContent=muted?"Sound off":"Sound on";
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
  document.addEventListener("pointerdown",unlock,{capture:true});
  document.addEventListener("keydown",unlock,{capture:true});
  button.onclick=()=>{
    muted=!muted;
    try{localStorage.setItem("monomyth-muted",String(muted))}catch{}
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
    // Keep every pose on the same bank, so the straight walk between any two poses clears the fire.
    const verticalDistance=(y-50)/(y<50?5:11);
    const horizontalDistance=(x-50)/8;
    const verticalBank=Math.abs(verticalDistance)>Math.abs(horizontalDistance);
    function bankOffset(start,target,amount,guard,edge){
      const end=start+(target-start)*amount;
      return (guard?(start<50?Math.min(end,edge):Math.max(end,edge)):end)-start;
    }
    const side=x<50?42:58,bank=y<50?45:61;
    person.style.setProperty("--tribute-x",bankOffset(x,54,.63,!verticalBank,side)+"cqw");
    person.style.setProperty("--tribute-near",bankOffset(y,64,.63,verticalBank,bank)+"cqh");
    person.style.setProperty("--tribute-far",bankOffset(y,34,.63,verticalBank,bank)+"cqh");
    person.style.setProperty("--step-x",bankOffset(x,50,.43,!verticalBank,side)+"cqw");
    person.style.setProperty("--step-y",bankOffset(y,50,.43,verticalBank,bank)+"cqh");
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
  let clearanceFrame=0,clearanceUntil=0;
  function clearCartPath(){
    const cart=seer.querySelector(".deck-station").getBoundingClientRect();
    const rail=seer.getBoundingClientRect();
    const listenersToMove=[];
    for(const listener of listeners){
      if(listener.person===seer)continue;
      const rect=listener.person.getBoundingClientRect();
      const top=rect.top-(listener.cartOffset||0),bottom=top+rect.height;
      let offset=0;
      if(rect.right>cart.left-3 && rect.left<rail.left+rail.width*.35 &&
         bottom>cart.top-3 && top<cart.bottom+3){
        offset=listener.y<49?cart.top-3-bottom:cart.bottom+3-top;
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
    clearanceUntil=performance.now()+1750;
    if(!clearanceFrame && window.requestAnimationFrame)clearanceFrame=requestAnimationFrame(clearCartPath);
  }
  function faceFire(){
    const width=stage.clientWidth||800,height=stage.clientHeight||600;
    stage.style.setProperty("--person-size",Math.max(22,Math.min(width*.056,height*.08,66))+"px");
    stage.style.setProperty("--fire-card-scale",Math.max(51,Math.min(width*.0765,79.5))/136);
    trackCart();
    for(const {sprite,x,y,variant} of listeners){
      const portrait=sprite.classList.contains("seer-rig")?sprite.querySelector("img"):sprite;
      const tribute=stage.classList.contains("active-toast")||stage.classList.contains("tribute-choice-phase");
      const dx=((tribute?54:50)-x)*width,dy=((tribute?(stage.dataset.focusOwner==="1"?34:64):50)-y)*height;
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
    if(kind==="collect"){
      return Promise.all([...stage.querySelectorAll("#pile .card,#tributePot .back,#cutCard .card")].map((c,i)=>stockFlight(c,stock,i*28)));
    }
    if(kind==="deal"){
      render();
      if(reduced()||!stock.animate)return;
      return (async()=>{
        await stock.animate([{transform:"translateX(0)"},{transform:"translateX(12px)"},{transform:"translateX(0)"}],{duration:180,iterations:2}).finished;
        const flights=[];
        for(let j=0;j<6;j++)for(const i of [1-player,player]){
          const c=S.p[i].hand[S.p[i].hand.length-6+j];
          const target=i?document.querySelectorAll("#backs .back")[j]:document.querySelector('#hand [data-card="'+c+'"]');
          if(target)target.style.visibility="hidden";
          flights.push(Promise.resolve(stockFlight(stock,target,flights.length*52)).finally(()=>{if(target)target.style.visibility=""}));
        }
        await Promise.all(flights);
      })();
    }
    if(kind==="draw")return stockFlight(stock,stage.querySelector(player?".performer-rival":".performer-you"),play.index*65);
    if(kind==="empty-toast"){render();return pause(850)}
    if(kind==="toast"){
      render();
      return pause(reduced()?500:1700);
    }
    if(kind==="peg-award"){
      render();
      const panel=document.getElementById("pegAward");
      const labels=play.hits.map(([kind,n])=>{
        if(kind==="run")return "Run of "+n;
        if(kind==="set")return ({2:"Pair",6:"Three of a kind",12:"Four of a kind"})[n]||"Set";
        return kind==="31"?"Thirty-one":kind[0].toUpperCase()+kind.slice(1);
      });
      const points=play.hits.reduce((sum,hit)=>sum+hit[1],0);
      panel.replaceChildren(node("small","",player?"Your rival":"You"),node("strong","","+"+points),node("span","",labels.map((label,i)=>play.hits.length>1?label+" +"+play.hits[i][1]:label).join(" · ")));
      stage.classList.add("scoring");
      return pause(1050+250*(labels.length-1)).then(()=>{stage.classList.remove("scoring");panel.replaceChildren()});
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
    const description=kind==="inscription"?"The circle applauds.":kind==="finale"?"The crowd rises.":"A cheer goes up.";
    caption.textContent=message+" "+description;
    stage.classList.add("acclaim");clearTimeout(captionTimer);
    captionTimer=setTimeout(()=>{stage.classList.remove("acclaim");caption.textContent=""},3200);
    return flight;
  };
})();

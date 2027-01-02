// ── Tutorial: a four-tale sample game on the real engine, with a stacked deck and a firefly guide, Glim.
// It starts from the toolbar or the welcome; a sessionStorage flag marks it, and it never touches the saved game.
// game.js, arena.js and ui.js call in through `Tutorial`, which is null in a normal game.
const TUTORIAL_KEY="monomyth.tutorial";
function setTutorial(on){try{on?sessionStorage.setItem(TUTORIAL_KEY,"1"):sessionStorage.removeItem(TUTORIAL_KEY)}catch{}location.reload()}
const Tutorial=(()=>{
  let on=false;try{on=!!sessionStorage.getItem(TUTORIAL_KEY)}catch{}
  if(!on)return null;
  document.documentElement.classList.add("tutorial");
  autoplayRate=0;watchBots=false; // (the saved autoplay setting is left alone)
  const H=r=>r-1,A=r=>12+r,Q=r=>25+r,B=r=>38+r; // card ids by suit and rank (J 11, Q 12, K 13)
  // Each tale: your cards in the order dealt (six, then any extras), your rival's (the last two go to the Tribute), the prophecy,
  // and the order your rival plays. The lines below depend on these exact cards.
  // `top`: the cards your 2 of Abyss stashes in the last tale.
  const TALES=[null,
    {you:[B(5),H(12),Q(7),Q(2),H(1),B(9)],rival:[A(3),H(6),A(9),A(13),A(11),H(13)],prophecy:B(8)},
    {you:[A(7),H(8),A(12),H(6),B(10),Q(3)],rival:[A(8),A(6),H(5),A(9),A(2),H(9)],prophecy:A(5)},
    {you:[Q(10),B(9),B(12),H(4),B(8),H(1),Q(6),B(2)],rival:[A(9),H(5),H(7),A(4),H(13),H(2)],prophecy:A(5)},
    {you:[H(11),H(13),A(12),B(12),Q(5),Q(9),B(4),H(7)],rival:[H(5),H(6),A(5),A(6),B(6),H(9)],prophecy:Q(12),top:[Q(7),Q(8)]}];
  // ── finding things on the table
  const $$=s=>[...document.querySelectorAll(s)];
  const hand=c=>()=>$$('#hand .card[data-card="'+c+'"]');
  const stash=c=>()=>$$('#stash .card[data-card="'+c+'"]');
  const offer=c=>()=>$$('#cardStage .table-cards .card[data-card="'+c+'"]');
  const button=text=>()=>$$("#actions .act,#cardStage .act").filter(b=>b.textContent.includes(text));
  const several=(find,cards,confirm)=>()=>{const left=cards.filter(c=>!selected.includes(c));return left.length?left.flatMap(c=>find(c)()):$$(confirm)};
  const combos=(label,c)=>$$("#cardStage .toast-group:not(.done)").filter(g=>g.dataset.key.startsWith(label)&&(c==null||g.querySelector('.card[data-card="'+c+'"]')));
  const scoreIt=(label,c)=>()=>combos(label,c).slice(0,1).flatMap(g=>[...g.querySelectorAll(".act")]);
  const stashIt=(label,c)=>()=>combos(label,c).slice(0,1).flatMap(g=>[...g.querySelectorAll('.card[data-card="'+c+'"]')]);
  const ASK="Add card from stash?",CONFIRM="#actions .act.primary";
  // ── your choices, in order: [the question's title, what Glim says, what to tap]
  const STEPS=[null,[
    ["Choose your discards","You each give two cards to the Tribute, a bonus hand. It’s your rival’s this time, so send the boring bits: the Ace and the 9.",several(hand,[H(1),B(9)],CONFIRM)],
    ["Your boast","Now we boast: take turns adding to the count, up to 31. Open with the 7.",hand(Q(7))],
    ["Your boast","The count is 10. Play the 5 to make fifteen, for 2💎.",hand(B(5))],
    ["Your boast","21. Play the Queen for exactly 31. I love a good climax.",hand(H(12))],
    ["31!","Hitting 31 lets you enshrine a stashed card. That’s how legends start.",button("Enshrine")],
    ["Enshrine","Pick your Quest. Quests are free.",offer(Q(4))],
    ["Your boast","A fresh count. Play the 2.",hand(Q(2))],
    ["Toast","Your hand! Your Quest wants a Queen and a 5. What a coincidence. Score it.",scoreIt("Quest")],
    ["Toast","Or save a card for a later chapter. Tap the Queen to stash her: 1💎, and you skip this combo’s points.",stashIt("Fifteen",H(12))],
    ["Toast","Stash the 7 too. Quest cards cost nothing.",stashIt("Fifteen",Q(7))],
    ["Toast","And the 2. Small cards make great plot twists.",stashIt("Fifteen",Q(2))]
  ],[
    ["Choose your discards","The Tribute is yours now. Feed it the 10 and the 3.",several(hand,[B(10),Q(3)],CONFIRM)],
    ["Your boast","Your rival played 8. Play the 7 for fifteen.",hand(A(7))],
    [ASK,"You can also play cards from your stash. Not yet. Build suspense.",button("No thanks")],
    ["Your boast","Your rival made a run. Rude. Play the 8 and make your own.",hand(H(8))],
    [ASK,"29, and there’s a 2 in your stash. Plot twist! Play it.",stash(Q(2))],
    ["31!","31 again. Enshrine!",button("Enshrine")],
    ["Enshrine","Pick the Queen of Hearth. She gets you extra cards every tale.",offer(H(12))],
    ["Enshrine","She costs 1 stash card. Pay with the 7. Sidekicks know the risks.",offer(Q(7))],
    ["Your boast","A 5! Play your Queen: fifteen and your Quest, at once.",hand(A(12))],
    ["Your boast","Play your 6. The last card scores 1💎.",hand(H(6))],
    ["Keep 4","Only four cards count in the Toast. Drop the 2.",offerAny(Q(2))],
    ["Toast","A run, two fifteens and your Quest. Score it all!",button("Score all")],
    ["Toast","Now your Tribute. Stash your rival’s 2 of Abyss. Borrowing is a proud literary tradition.",stashIt("Fifteen",A(2))],
    ["Toast","Stash the 10 of Boon too. We’ll need it for the ending.",stashIt("Fifteen",B(10))]
  ],[
    ["Choose your discards","Eight cards! Your Queen and her suit dealt you two extra. Send your rival the 8 and the Ace.",several(hand,[B(8),H(1)],CONFIRM)],
    ["Keep","You boast with four. Set aside the 6 and the 2.",several(hand,[Q(6),B(2)],CONFIRM)],
    ["Stash one card?","You may stash one of them. The 6 is free.",button("6 of Quest")],
    ["Your boast","You open. Play the 10.",hand(Q(10))],
    ["Your boast","Pair their 9 with yours. Imitation, but profitable.",hand(B(9))],
    ["Your boast","28. Your hand won’t fit under 31, and your stashed 2 is worth saving. Say Go: 1💎 for the last word.",button("Go")],
    ["Your boast","A 5 again? Your rival should read ahead. Queen!",hand(B(12))],
    ["Your boast","Play your 4. Your rival gets the last card. Let them have it.",hand(H(4))],
    ["Toast","Score your Quest.",scoreIt("Quest")],
    ["Toast","Score the Queen and 5.",scoreIt("Fifteen",B(12))],
    ["Toast","Stash the 10. That makes four, a full stash. It’s not hoarding, it’s foreshadowing.",stashIt("Fifteen",Q(10))]
  ],[
    ["Choose your discards","Feed your Tribute the 5 and the 9. Yes, the 5. Trust your narrator.",several(hand,[Q(5),Q(9)],CONFIRM)],
    ["Keep","Set aside the 4 and the 7.",several(hand,[B(4),H(7)],CONFIRM)],
    ["Stash one card?","Your stash is full: a fifth card would replace one. Discard both. Every story has deleted scenes.",button("Discard all")],
    ["Your boast","Here we go. Jack for fifteen!",hand(H(11))],
    ["Your boast","King for 31!",hand(H(13))],
    ["31!","Enshrine!",button("Enshrine")],
    ["Enshrine","Pick the 2 of Abyss. Boast the prophecy’s rank, and it stashes you a free card.",offer(A(2))],
    ["Enshrine","It costs 2. Pay with the 6 and the 10 of Quest.",several(offer,[Q(6),Q(10)],"#cardStage .shrine-confirm")],
    ["Your boast","The prophecy is a Queen. You hold two. Play one: fifteen, your Quest and a free card!",hand(A(12))],
    ["Your boast","Now the other: 31 and another free card. I’m running out of exclamation marks.",hand(B(12))],
    ["31!","One suit left. Enshrine!",button("Enshrine")],
    ["Enshrine","The 10 of Boon. Boons pay out at the end of the game.",offer(B(10))],
    ["Enshrine","Pay with your two free cards.",several(offer,[Q(7),Q(8)],"#cardStage .shrine-confirm")],
    ["Toast","Look at that hand. Score it all!",button("Score all")],
    ["Toast","Your Tribute. Score the pair.",scoreIt("Pair")],
    ["Toast","Your Boon pays 10💎 for each odd number in your stash, up to 25💎. Stash the 5…",stashIt("Fifteen",Q(5))],
    ["Toast","…a 9…",stashIt("Fifteen",Q(9))],
    ["Toast","…and the other 9. Always leave them wanting more.",stashIt("Fifteen",H(9))]
  ]];
  // (a card offered in the middle of the table, outside any panel)
  function offerAny(c){return ()=>$$('#cardStage .card[data-card="'+c+'"]')}
  // ── Glim
  const glim=document.createElement("div");glim.className="glim";glim.hidden=true;glim.setAttribute("role","status");glim.setAttribute("aria-live","polite");
  glim.innerHTML='<svg class="glim-bug" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><g class="glim-wings"><path d="M1 5h4v1h1v3H4V8H2V7H1z" fill="#eaf6ffdd"/><path d="M15 5h-4v1h-1v3h2V8h2V7h1z" fill="#eaf6ffdd"/></g><path d="M5 0h1v1H5zM10 0h1v1h-1zM6 1h1v1H6zM9 1h1v1H9z" fill="#3a2414"/><path d="M5 2h6v1h1v4h-1v1H5V7H4V3h1z" fill="#7a4e2c"/><path d="M5 4h2v2H5zM9 4h2v2H9z" fill="#fff"/><path d="M6 4h1v2H6zM10 4h1v2h-1z" fill="#23150c"/><path d="M7 7h2v1H7z" fill="#ffb3a0"/><path d="M5 8h6v1H5z" fill="#c8402c"/><path d="M10 9h2v2h-2z" fill="#a8301f"/><path d="M5 9h5v1h1v3h-1v1H9v1H7v-1H6v-1H5z" fill="#ffe066"/><path d="M6 10h2v2H6z" fill="#fffbd0"/></svg><div class="glim-talk"><b>Glim</b><p></p><button class="glim-next">Next</button></div>';
  const text=glim.querySelector("p"),next=glim.querySelector(".glim-next");
  document.body.append(glim);
  // ── assistant fireflies, the same as the turn firefly in a real game: one leaves Glim for each thing to tap and flies figure eights on it
  const flies=[];let boxes=[];
  const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  // (cards in a hand overlap, so find the stretch of the card that shows)
  function visibleBox(e){
    const r=e.getBoundingClientRect(),y=Math.min(innerHeight-4,r.top+r.height/2),n=16,open=[];
    for(let k=0;k<n;k++){const x=r.left+r.width*(k+.5)/n;if(document.elementsFromPoint(x,y).find(h=>!h.closest(".glim"))?.closest(".card,button")===e)open.push(k)}
    if(!open.length||!e.matches(".card"))return {l:r.left,t:r.top,w:r.width,h:r.height};
    return {l:r.left+r.width*open[0]/n,t:r.top,w:r.width*(open.at(-1)+1-open[0])/n,h:r.height};
  }
  function launch(){
    const f=document.createElement("i");f.className="glimling";f.setAttribute("aria-hidden","true");
    f.innerHTML=document.querySelector(".turnfly").innerHTML;
    const g=glim.querySelector(".glim-bug").getBoundingClientRect();
    document.body.append(f);return {f,x:g.width?g.left+g.width/2:innerWidth/2,y:g.width?g.top+g.height*.7:innerHeight/2};
  }
  // the middle of the part on screen, and how wide and tall an eight fits there
  const perch=b=>{const t=Math.max(0,b.t),h=Math.min(innerHeight,b.t+b.h)-t;return {x:b.l+b.w/2,y:t+h/2,a:Math.min(60,b.w*.36),b:Math.min(44,h*.3)}};
  let lastFrame=0;
  (function fly(t){
    const dt=Math.min(50,t-lastFrame||16);lastFrame=t;
    const want=boxes.length;
    while(flies.length<want)flies.push(launch());
    while(flies.length>want){const {f}=flies.pop();f.classList.add("gone");setTimeout(()=>f.remove(),350)}
    flies.forEach((p,k)=>{
      const still=calm(),g=perch(boxes[k]),ease=still?1:1-Math.exp(-dt/170),turn=still?0:t/2800*2*Math.PI+k*1.3;
      p.x+=(g.x-p.x)*ease;p.y+=(g.y-p.y)*ease;
      p.f.style.translate=p.x+g.a*Math.sin(turn)+"px "+(p.y+g.b*Math.sin(2*turn))+"px";
    });
    requestAnimationFrame(fly);
  })(0);
  let now=null; // {at, gate, done} while Glim is talking
  // on short screens the Toast panel scrolls: bring the thing to tap into view (for a moment only, so you can still scroll)
  function reveal(e){
    let box=e?.parentElement;while(box&&!(box.scrollHeight>box.clientHeight+2&&/auto|scroll/.test(getComputedStyle(box).overflowY)))box=box.parentElement;
    if(!box||!box.closest("#arena"))return;
    const r=e.getBoundingClientRect(),q=box.getBoundingClientRect();
    if(r.bottom>q.bottom-8)box.scrollTop+=r.bottom-q.bottom+12;else if(r.top<q.top+8)box.scrollTop-=q.top-r.top+12;
  }
  function place(){
    if(now?.gate&&performance.now()<now.until)reveal(now.at()[0]);
    const spots=(now?.at?.()||[]).filter(e=>e.getBoundingClientRect().width>2),rects=spots.map(e=>e.getBoundingClientRect());
    boxes=spots.map(visibleBox);
    if(!now)return;
    const w=glim.offsetWidth,h=glim.offsetHeight,W=innerWidth,V=innerHeight,gap=18;
    if(!rects.length){glim.style.translate=(W-w)/2+"px "+(V-h)*.42+"px";return}
    const L=Math.min(...rects.map(r=>r.left)),R=Math.max(...rects.map(r=>r.right)),T=Math.min(...rects.map(r=>r.top)),D=Math.max(...rects.map(r=>r.bottom)),cx=(L+R)/2-w/2,cy=(T+D)/2-h/2;
    // beside the thing to tap: the side that covers least of it, of the other choices, and of the count
    const avoid=[...rects.map(r=>[r,20]),...$$("#hand .card,#cardStage .card,#cardStage .act,#actions .act,#meter,#pile .card").map(e=>[e.getBoundingClientRect(),1])];
    const overlap=(x,y,r)=>Math.max(0,Math.min(x+w,r.right+8)-Math.max(x,r.left-8))*Math.max(0,Math.min(y+h,r.bottom+8)-Math.max(y,r.top-8));
    let best=null;
    for(const [x0,y0] of [[cx,T-h-gap],[R+gap,cy],[L-w-gap,cy],[cx,D+gap],[L-w-gap,T-h-gap],[R+gap,T-h-gap]]){
      const x=Math.max(8,Math.min(W-w-8,x0)),y=Math.max(8,Math.min(V-h-8,y0));
      const cost=avoid.reduce((n,[r,k])=>n+k*overlap(x,y,r),0)+Math.hypot(x-x0,y-y0);
      if(!best||cost<best.cost-1)best={x,y,cost};
    }
    glim.style.translate=best.x+"px "+best.y+"px";
  }
  setInterval(place,120);addEventListener("resize",place);
  function talk(line,at,gate){text.textContent=line;next.hidden=gate;glim.hidden=false;now={at,gate,until:performance.now()+1500};glim.classList.remove("nudge");place()}
  function hush(){now=null;glim.hidden=true;place()}
  // a line to read, closed with Next
  function say(line,sel=null,label="Next"){
    return new Promise(done=>{talk(line,sel?()=>$$(sel):null,false);next.textContent=label;next.onclick=()=>{hush();done()};next.focus({preventScroll:true})});
  }
  // while Glim points at something, taps elsewhere on the table only make Glim wiggle (menus and dialogs still work)
  const free=e=>e.target.closest?.("dialog,.game-tools,.glim");
  addEventListener("click",e=>{
    if(!now||free(e))return;
    const spots=now.gate?now.at():[];
    if(now.gate&&(!spots.length||spots.some(s=>s.contains(e.target))))return;
    e.stopPropagation();e.preventDefault();glim.classList.remove("nudge");void glim.offsetWidth;glim.classList.add("nudge");
  },true);
  addEventListener("keydown",e=>{if(now&&e.key==="Escape"&&!document.querySelector("dialog[open]"))e.stopPropagation()},true);
  // ── the script
  const plays=()=>TALES[S.round].rival.slice(0,4);
  const step=()=>STEPS[S.round]?.[0];
  const fits=(s,title)=>s&&(s[0]==="Toast"?title.endsWith("Toast"):s[0]==="Enshrine"||s[0].startsWith("Keep")?title.startsWith(s[0]):title===s[0]);
  const toldOnce=new Set(),once=(key,...a)=>{if(toldOnce.has(key))return;toldOnce.add(key);return say(...a)};
  async function after(player,kind,play){
    const r=S.round;
    if(kind==="deal"&&r===1){
      await say("I’m Glim, firefly and unpaid narrator. Let’s tell a story.");
      await say("Race your rival to 121💎. Cards score like cribbage.","#adventure");
      await say("This Quest starts in your stash. Remember it.","#stash");
    }
    if(kind==="prophecy"&&r===1)await say("The prophecy: a fifth card for every hand.","#cutCard .card");
    if(kind==="count-reset"&&r===1)await once("myth","That’s your myth. Enshrined cards work for you all game.","#tableau");
    if(kind==="count-reset"&&r===2)await once("price","Two suits enshrined, two to go. Each card’s price is printed on it.","#tableau");
    if(kind==="toast"&&r===1)await say("Now the Toast: each hand scores its combos, with the prophecy. You’re first. Clear your throat.");
    if(kind==="shrine-complete"&&player===0&&r===4)await say("All four suits: a Monomyth! +25💎 at the end. I’m not crying, I’m glowing.","#tableau");
  }
  return {
    // called once the arena and the interface are loaded
    start(){S.dealer=0;/* your rival deals first, so the last Tribute is yours */const play=arenaEvent;arenaEvent=async(player,kind,message,data)=>{const out=await play(player,kind,message,data);await after(player,kind,data);return out}},
    opening(){if(S.round===1){S.p[0].stash=[Q(4)];S.p[1].stash=[Q(11)]}},
    // cards come off the end of the deck: six each (the dealer's second), your extras, the prophecy, then `top`
    rig(deck){
      const t=TALES[S.round];if(!t)return deck;
      const order=[];
      for(let j=0;j<6;j++)for(const i of [1-S.dealer,S.dealer])order.push((i?t.rival:t.you)[j]);
      order.push(...t.you.slice(6),t.prophecy,...(t.top||[]));
      return [...deck.filter(c=>!order.includes(c)),...order.reverse()];
    },
    // the rival follows the script; your own stash question is skipped unless Glim is teaching it
    answer(i,title,options){
      const has=id=>options.some(o=>o.id===id);
      if(i===0)return title===ASK&&!fits(step(),ASK)?["end"]:null;
      if(title==="Choose your discards")return TALES[S.round].rival.slice(4);
      if(title==="Your boast"){const o=plays().map(c=>options.find(o=>o.source==="hand"&&o.c===c)).find(Boolean);return [o?o.id:"end"]}
      if(title===ASK)return ["end"];
      if(has("all"))return ["all"];
      return null;
    },
    ask(d){const s=step();if(!fits(s,d.title)){console.warn("[tutorial] no line for",d.title);return}STEPS[S.round].shift();talk(s[1],s[2],true)},
    done:hush,
    spots:()=>now?.at?.()||[], // what Glim is pointing at
    // after each tale; the fourth is the last
    async tale(){
      if(S.round===1)await say("Chapter one, done. Three cards stashed. Let’s put them to work.","#stash");
      if(S.round===3)await say("Everything is in place. Deep breath. This is the big one.","#stash");
      if(S.round===4){S.final=true;await say("And that’s the tale! A real game runs until someone hits 121💎. Then Monomyths and Boons pay out.",null,"The end")}
    }
  };
})();

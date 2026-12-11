"use strict";
const KEY="monomyth.table.v1";
let saved;
try{saved=JSON.parse(localStorage.getItem(KEY))}catch{}
const initialSeed=saved?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
let seed=initialSeed, historyMoves=saved?.moves||[],replayAt=0,autoPlay=false,decision=null,selected=[],resolver=null;
S.stashCountsFromRound=saved?.stashCountsFromRound??(historyMoves.length?Infinity:1);
S.inscribeOn31FromRound=saved?.inscribeOn31FromRound??(historyMoves.length?Infinity:1);
S.pricesFromRound=saved?.pricesFromRound??(historyMoves.length?Infinity:1);
S.circleFromRound=saved?.circleFromRound??(historyMoves.length?Infinity:1);
S.doubleQuestFromRound=saved?.doubleQuestFromRound??(historyMoves.length?Infinity:1);
const replaying=()=>replayAt<historyMoves.length;
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({seed:initialSeed,moves:historyMoves,stashCountsFromRound:S.stashCountsFromRound,inscribeOn31FromRound:S.inscribeOn31FromRound,pricesFromRound:S.pricesFromRound,circleFromRound:S.circleFromRound,doubleQuestFromRound:S.doubleQuestFromRound}))}catch{}};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const el=id=>document.getElementById(id);
const node=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
function suitIcon(s){
  const ns="http://www.w3.org/2000/svg",icon=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
  icon.setAttribute("viewBox","0 0 32 32");icon.setAttribute("aria-hidden","true");icon.setAttribute("class","suit-icon suit-"+s);
  const title=document.createElementNS(ns,"title");title.textContent=suitLore[s];
  use.setAttribute("href","#symbol-"+s);icon.append(title,use);return icon;
}
function mini(c,playedValue=value(c)){
  const tile=node("span","mini",ranks[c%13]);tile.append(suitIcon(suit(c)));tile.setAttribute("aria-label",cardName(c));
  if(playedValue!==value(c))tile.append(node("small","played-value"," ("+playedValue+")"));
  return tile;
}
const act=(label,fn,cls="")=>{const b=node("button","act "+cls,label);b.onclick=fn;return b};
function modal(title,body){el("modalTitle").textContent=title;el("modalBody").replaceChildren(body);if(!el("modal").open)el("modal").showModal()}
const suitOrder=[2,0,1,3];
const suitLore=["Hearth shapes the deal, prophecy, and tale.","Abyss triggers powers when you stash, enshrine, or peg.","Quest adds scoring combos during tales and the Toast.","Boon awards points when the story ends."];
const sortedCards=cards=>[...cards].sort((a,b)=>suitOrder.indexOf(suit(a))-suitOrder.indexOf(suit(b))||rank(a)-rank(b));
function face(c,o,displayOnly){
  const playable=Boolean(o);
  const b=node("button","card"+([0,3].includes(suit(c))?" red":"")+(!playable&&!displayOnly?" ineligible":""));
  b.dataset.card=c;b.dataset.suit=suit(c);
  const f=node("span","face",ranks[c%13]);f.append(suitIcon(suit(c)));
  const image=node("img");image.src="art/"+suits[suit(c)].toLowerCase()+".png";image.alt="";
  const power=node("span","power",rule(c));
  if(suit(c)===2){
    power.classList.add("quest-power");
    power.replaceChildren(node("strong","quest-combo",questPairs[c%13].map(n=>ranks[n-1]).join(" · ")),node("span","",questAward(c)+" points"));
  }
  const header=node("span","card-header");
  header.append(f,node("span","family",suits[suit(c)]),image);
  b.append(header,power,node("span","price","Enshrine · "+inscriptionPrice(c)));
  b.setAttribute("aria-description",rule(c)+" Cost to enshrine "+inscriptionPrice(c)+"."+(!playable&&!displayOnly?" Unavailable for this play.":""));
  b.setAttribute("aria-label",cardName(c)+(!playable&&!displayOnly?", unavailable":"")+(o?", "+(selected.includes(o.id)?"selected":"choose"):""));
  if(o && playable){b.onclick=()=>pick(o);b.classList.toggle("selected",selected.includes(o.id));b.setAttribute("aria-pressed",String(selected.includes(o.id)))}
  else b.disabled=true;
  if(o?.source && o.v!=null)b.dataset.pegValue=o.v;
  if(decision?.title==="Choose your discards" && o && selected.includes(o.id)){
    b.classList.add("tribute-choice");b.append(node("span","selected-flag","✓ Selected"));
  }
  if(S.marked.includes(c))b.classList.add("selected");return b;
}
function getDecision(d){
  if(S.doubleQuestFromRound===Infinity){S.doubleQuestFromRound=S.round+(S.phase==="Deal"?0:1);persist()}
  if(S.circleFromRound===Infinity){S.circleFromRound=S.round+(S.phase==="Deal"?0:1);persist()}
  if(S.pricesFromRound===Infinity){
    S.pricesFromRound=S.round+(S.phase==="Deal"?0:1);
    persist();
  }
  if(S.inscribeOn31FromRound===Infinity){
    S.inscribeOn31FromRound=S.round+(S.phase==="Deal"?0:1);
    persist();
  }
  if(S.stashCountsFromRound===Infinity){
    S.stashCountsFromRound=S.round+(S.phase==="Toast"||S.phase==="Round end"?1:0);
    persist();
  }
  decision=d;selected=[];render();
  return new Promise(r=>resolver=r);
}
function submit(ids){if(!resolver)return;const done=resolver;resolver=null;decision=null;selected=[];render();done([...ids])}
function pick(o){
  if(!decision)return;
  if(o.c!=null && !o.source)playSound("pick");
  if(decision.n===1){submit([o.id]);return}
  if(selected.includes(o.id))selected=selected.filter(id=>id!==o.id);
  else if(selected.length<decision.n)selected.push(o.id);
  render();
}
function paintMeter(preview){
  const current=total(),next=preview==null?current:current+preview,meter=el("meter");
  el("total").textContent=next;
  meter.style.setProperty("--fill",next/31*100+"%");
  meter.style.setProperty("--next",next/31*100+"%");
  meter.dataset.heat=next===31?"full":next>=24?"hot":next===0?"cold":"warm";

}
function previewCard(target){
  const card=target?.closest?.("[data-peg-value]:enabled") || target?.closest?.(".hand-slot")?.querySelector("[data-peg-value]:enabled");
  paintMeter(card?Number(card.dataset.pegValue):null);
}
for(const event of ["pointerover","focusin"])document.addEventListener(event,e=>previewCard(e.target));
for(const event of ["pointerout","focusout"])document.addEventListener(event,e=>previewCard(e.relatedTarget));
document.addEventListener("pointerover",e=>{
  const slot=e.target.closest?.(".hand-slot");
  if(slot&&slot!==e.relatedTarget?.closest?.(".hand-slot"))playSound("lift");
});
function render(){
  el("arena").classList.toggle("toasting",["Toast","Round end","Game over"].includes(S.phase));
  el("roundtag").textContent="Round "+String(S.round).padStart(2,"0");
  const backs=el("backs");backs.replaceChildren();
  let rivalCount=S.p[1].hand.length;
  for(let n=0;n<Math.min(8,rivalCount);n++)backs.append(node("span","back"));
  backs.setAttribute("aria-label",rivalCount+" cards in rival hand");
  const arena=el("arena");arena.dataset.dealer=S.dealer;arena.classList.toggle("tribute-choice-phase",decision?.title==="Choose your discards");
  const activeToast=S.phase==="Toast"&&S.countOwner!=null;
  arena.classList.toggle("active-toast",activeToast);
  arena.dataset.focusOwner=activeToast?S.countOwner:S.dealer;
  const toastTitle=activeToast?own(S.countOwner)+(S.countCrib?" Tribute Toast":" Toast"):"The Toast";
  arena.querySelector(".toast-standard strong").textContent=toastTitle;
  arena.querySelector(".toast-standard span").textContent=activeToast?(S.countCrib?"Counting the Tribute":"Counting the hand"):"Raise your cups";
  arena.classList.toggle("tribute-toast",S.phase==="Toast"&&S.countCrib&&S.countOwner!=null);
  const pot=el("tributePot");pot.replaceChildren(node("strong","",own(S.dealer)+" Tribute"));
  const fan=node("div","tribute-backs");
  for(const c of S.crib)fan.append(node("i","back"));
  if(!arena.classList.contains("tribute-toast"))pot.append(fan);
  paintMeter();
  for(const id of ["cutCard","prophecy"]){
    el(id).replaceChildren(...(S.prophecy==null?[]:[face(S.prophecy,null,true)]));
  }
  el("pile").replaceChildren(...S.seq.slice(-5).map(play=>{
    const card=face(play.c,null,true);
    card.classList.add(play.i?"from-rival":"from-you");
    if(play.v!==value(play.c))card.append(node("small","fire-value","Played as "+play.v));
    return card;
  }));
  
  const showing=S.phase==="Toast"&&S.countOwner!=null;
  let hand=showing?S.countCards:S.p[0].hand,options=decision?.options||[];
  const handTitle=showing?own(S.countOwner)+(S.countCrib?" Tribute":" hand"):"Your hand";
  el("hand").setAttribute("aria-label",handTitle);
  el("handlabel").textContent=showing&&(S.countCrib||S.countOwner===1)?handTitle:"";
  el("handmeta").textContent=hand.length+" "+(hand.length===1?"card":"cards");
  const handEl=el("hand");
  handEl.replaceChildren(...sortedCards(hand).map(c=>{
    const slot=node("div","hand-slot");
    const card=face(c,options.find(o=>o.c===c&&o.zone==="hand"),!decision?.peg);
    slot.append(card);
    slot.onclick=e=>{if(e.target===slot&&!card.disabled)card.click()};
    return slot;
  }));
  handEl.classList.toggle("long-hand",hand.length>7);
  const scores=el("scores");scores.replaceChildren();
  for(const [i,p] of S.p.entries()){
    let row=node("div","scoreline"),text=node("span","",you(i));
    text.append(node("small","",S.dealer===i?"Dealer · owns the Tribute":"Non-dealer"));
    row.append(node("span","sigil"+(i?" r":""),i?"♜":"✦"),text,node("b","",String(p.score)));scores.append(row);
  }
  updateAside();
  renderCenter(options);
  el("phase").textContent=S.phase==="Deal"?"The deal":S.phase;
  el("prompt").textContent=decision?.title==="Choose your discards"?"Choose cards for "+own(S.dealer).toLowerCase()+" Tribute":decision?.title||(S.phase==="Game over"?S.log.at(-1):"Your rival is playing");
  el("help").textContent=decision?.help||(S.phase==="Game over"?"Final scores include both storytellers’ Boons.":"");
  const actions=el("actions");actions.replaceChildren();
  if(S.phase==="Game over"){actions.append(act("Play again",restart,"primary"));return}
  if(!decision||decision.watch)return;
  for(const o of options){
    if(o.g||o.scoreFor!=null||o.c!=null)continue;
    if(o.zone==="hand"&&hand.includes(o.c))continue;
    if(o.zone==="stash"&&decision.peg)continue;
    const b=act(o.label,()=>pick(o),o.g?"combo":(o.id==="all"||o.id==="next"||o.id==="score"?"primary":""));
    if(o.id==="end"&&(o.label==="Finish boast"||!options.some(x=>x.source||x.adjust!=null||x.id==="blind")))b.classList.add("primary","suggested");
    if(o.source && o.v!=null)b.dataset.pegValue=o.v;
    if(o.g){b.firstChild.textContent=o.g.label+" · "+o.g.pts;b.append(node("small","",o.g.ids.map(name).join(" ")))}
    if(selected.includes(o.id))b.classList.add("selected");
    actions.append(b);
  }
  if(decision.n>1){
    const label=decision.title==="Choose your discards"?"Send to Tribute":"Confirm cards";
    if(decision.title==="Choose your discards" && selected.length){
      const list=node("span","discard-list","Selected: "+selected.map(name).join(" · "));
      list.setAttribute("role","status");actions.append(list);
    }
    const b=act(label+" · "+selected.length+"/"+decision.n,()=>submit(selected),"primary");
    b.disabled=selected.length!==decision.n;actions.append(b);
  }
}
function renderCenter(options){
  const stage=el("cardStage"),groups=options.filter(o=>o.g);
  const onTable=decision?.shrine||decision?.count||decision?.combo;
  const owner=decision?.watch?1:0;
  const source=decision?.shrine?(owner?"#rivalStash":"#stash"):"#hand";
  const origins=new Map(Array.from(document.querySelectorAll(source+" .card"),b=>[Number(b.dataset.card),b.getBoundingClientRect()]));
  const cardsFor=(parent,ids,choice)=>{
    for(const c of ids){
      const o=typeof choice==="function"?choice(c):choice;
      const card=face(c,decision?.watch?null:o,true);
      if(decision?.combo&&o&&!decision.watch)card.append(node("strong","stash-choice","Stash · −"+decision.combo.pts));
      parent.append(card);
    }
  };
  stage.replaceChildren();
  if(groups.length){
    for(const o of groups){
      const group=node("div","toast-group"),row=node("div","table-cards");
      group.append(node("strong","",o.g.label+" · +"+o.g.pts),row);
      cardsFor(row,o.g.ids,o);
      if(!decision.watch){
        const direct=options.find(option=>option.scoreFor===o.id);
        group.append(act(direct.label,()=>pick(direct),"primary"));
        if(!S.countCrib){
          const stash=act("Stash a card · −"+o.g.pts,()=>pick(o));
          stash.disabled=!o.eligible.length||S.p[0].score<o.g.pts;
          group.append(stash);
          if(stash.disabled)group.append(node("small","",o.eligible.length?"Need "+o.g.pts+" points to stash":"No eligible card"));
        }
      }
      stage.append(group);
    }
  }else if(decision?.combo||decision?.shrine){
    const row=node("div","table-cards");
    cardsFor(row,decision.combo?.ids||sortedCards(S.p[owner].stash),c=>options.find(o=>o.c===c));stage.append(row);
  }else{
    for(const o of options.filter(o=>o.c!=null && !["hand","stash"].includes(o.zone))){
      const card=face(o.c,o,true);
      if(o.v!=null)card.append(node("strong","","Play as "+o.v));
      stage.append(card);
    }
  }
  el("arena").classList.toggle("central-choice",stage.childElementCount>0);
  el("arena").classList.toggle("offering",Boolean(decision?.shrine));
  if(!onTable||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
  if(origins.size&&stage.childElementCount&&!autoPlay&&!replaying())playSound("slide");
  for(const card of stage.querySelectorAll(".card")){
    const from=origins.get(Number(card.dataset.card)),to=card.getBoundingClientRect();
    if(from?.width&&to.width)card.animate?.([{transform:"translate("+(from.left-to.left)+"px,"+(from.top-to.top)+"px) scale(.75)",opacity:.25},{transform:"none",opacity:1}],{duration:350,easing:"ease-out"});
  }
}
function fitStash(pile){
  const cards=pile.querySelectorAll(".card");
  pile.classList.toggle("compact", cards.length > 0);
  if(!cards.length)return;
  pile.style.setProperty("--card-scale",1);
  const rows=Math.ceil(cards.length/2);
  const gap=2;
  const rowHeight=(pile.clientHeight-gap*(rows-1))/rows;
  const tallest=Math.max(...Array.from(cards,card=>card.offsetHeight));
  const scale=Math.min(1,(pile.clientWidth-gap)/(2*cards[0].offsetWidth),rowHeight/tallest);
  if(scale>0)pile.style.setProperty("--card-scale",Math.floor(scale*10000)/10000);
}
function fitStashes(){for(const id of ["stash","rivalStash"])fitStash(el(id))}
if(typeof ResizeObserver!=="undefined")new ResizeObserver(fitStashes).observe(document.querySelector(".arena"));
function fitShrines(){
  for(const space of document.querySelectorAll(".shrine-space")){
    const grid=space.firstElementChild;
    if(!grid)continue;
    grid.style.zoom=1;
    const scale=Math.min(1,space.clientWidth/grid.offsetWidth,space.clientHeight/grid.offsetHeight);
    if(scale>0)grid.style.zoom=scale;
  }
}
if(typeof ResizeObserver!=="undefined"){
  const observer=new ResizeObserver(fitShrines);
  document.querySelectorAll(".shrine-space").forEach(space=>observer.observe(space));
}
function updateAside(){
  for(const [owner,p] of S.p.entries()){
    const grid=node("div","storygrid");
    for(const s of suitOrder){
      const cell=node("div","shrine shrine-"+s),label=node("span","shrine-name",suits[s]);
      label.prepend(suitIcon(s));label.tabIndex=0;
      label.append(node("span","suit-tip",suitLore[s]));
      const cards=node("div","shrine-cards");
      for(const c of sortedCards(p.story.filter(c=>suit(c)===s))){
        const option=owner===0?decision?.options.find(o=>o.zone==="story"&&o.c===c):null;
        cards.append(face(c,option,true));
      }
      cell.append(label,cards);grid.append(cell);
    }
    el(owner?"rivalTableau":"tableau").replaceChildren(grid);
  }
  fitShrines();
  const stash=S.p[0].stash;
  el("stashnum").textContent=String(stash.length);
  el("stash").replaceChildren(...sortedCards(stash).map(c=>face(c,decision?.options.find(o=>o.zone==="stash"&&o.c===c),!decision?.peg)));
  if(!stash.length)el("stash").append(node("span","empty","Empty stash"));
  const rivalStash=el("rivalStash");rivalStash.replaceChildren(...sortedCards(S.p[1].stash).map(c=>face(c,null,true)));
  if(!S.p[1].stash.length)rivalStash.append(node("span","empty","Empty stash"));
  fitStashes();

}
function finishGame(){decision=null;render()}
function restart(){try{localStorage.removeItem(KEY)}catch{}location.reload()}
el("closeModal").onclick=()=>el("modal").close();
el("modal").onclick=e=>{if(e.target===el("modal"))el("modal").close()};
el("newBtn").onclick=()=>{let box=node("div");box.append(node("p","","Start over with a freshly shuffled deck?"),act("Start new game",restart,"primary"));modal("New game",box)};
el("rulesBtn").onclick=()=>{
  const cards=node("div","reference-deck");
  for(const c of sortedCards(Array.from({length:52},(_,i)=>i)))cards.append(face(c,null,true));
  modal("Card reference",cards);
};
persist();run().catch(err=>{console.error(err);el("prompt").textContent="Game interrupted";el("help").textContent="Start a new game to deal again.";el("actions").replaceChildren(act("New game",restart))});

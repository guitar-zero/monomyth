"use strict";
const KEY="monomyth.table.v2";
let saved;
if(!Tutorial)try{saved=JSON.parse(localStorage.getItem(KEY))}catch{} // (the tutorial leaves the saved game alone)
const initialSeed=saved?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
let seed=initialSeed, historyMoves=saved?.moves||[],replayAt=0,autoPlay=false,decision=null,selected=[],resolver=null;
// Quick sim: the button starts a new game that two AIs play out with no pauses or animations, then shows the score
try{if(sessionStorage.getItem("monomyth.quicksim")){sessionStorage.removeItem("monomyth.quicksim");autoPlay=!historyMoves.length}}catch{}
S.stashCountsFromRound=saved?.stashCountsFromRound??(historyMoves.length?Infinity:1);
S.inscribeOn31FromRound=saved?.inscribeOn31FromRound??(historyMoves.length?Infinity:1);
S.pricesFromRound=saved?.pricesFromRound??(historyMoves.length?Infinity:1);
S.circleFromRound=saved?.circleFromRound??(historyMoves.length?Infinity:1);
S.doubleQuestFromRound=saved?.doubleQuestFromRound??(historyMoves.length?Infinity:1);
S.tributeStashFromRound=saved?.tributeStashFromRound??(historyMoves.length?Infinity:1);
S.stashBreaksFromRound=saved?.stashBreaksFromRound??(historyMoves.length?Infinity:1);
S.enshrineStashFromRound=saved?.enshrineStashFromRound??(historyMoves.length?Infinity:1);
S.cheapPricesFromRound=saved?.cheapPricesFromRound??(historyMoves.length?Infinity:1);
S.autoNextFromRound=saved?.autoNextFromRound??(historyMoves.length?Infinity:1);
S.twoFairies=saved?.twoFairies??!historyMoves.length;
S.fairiesToWin=saved?.fairiesToWin??(historyMoves.length?2:1);
S.shrineEndsNow=saved?.shrineEndsNow??!historyMoves.length;
S.shrineLastTale=saved?.shrineLastTale??!historyMoves.length;
S.suitLimitFromMove=saved?.suitLimitFromMove??historyMoves.length;
S.shrinePlanFromMove=saved?.shrinePlanFromMove??historyMoves.length;
S.neutralBoonFromMove=saved?.neutralBoonFromMove??historyMoves.length;
S.boonPlanFromMove=saved?.boonPlanFromMove??historyMoves.length;
S.oneBoonFromMove=saved?.oneBoonFromMove??historyMoves.length;
S.boonCap=saved?.boonCap??!historyMoves.length;
S.freeFairyFromMove=saved?.freeFairyFromMove??historyMoves.length;
S.lockedCastleFromMove=saved?.lockedCastleFromMove??historyMoves.length;
S.rushAIFromMove=saved?.rushAIFromMove??historyMoves.length;
S.toastFourFromMove=saved?.toastFourFromMove??historyMoves.length; // the Toast counts your best 4 played cards (see game.js)
S.stashToastFromMove=saved?.stashToastFromMove??historyMoves.length; // stash plays aren't counted in the Toast (see game.js)
S.handCapFromMove=saved?.handCapFromMove??historyMoves.length; // hands and the Tribute are trimmed (see game.js)
S.twoTaleFromMove=saved?.twoTaleFromMove??historyMoves.length; // sudden death lasts two tales (see game.js)
S.monomythScoreFromMove=saved?.monomythScoreFromMove??historyMoves.length; // a monomyth bonus earned before sudden death counts in the final score (see game.js)
castleAward=saved?.castleAward??(historyMoves.length?20:50);
S.fairyRace=saved?.fairyRace??!historyMoves.length; // the fairy-race rules (see game.js); saved games keep the old ones
// new games: the castle bonus is 25, and the monomyth bonus is scored only at the end (it never moves the fairy); saved games keep 40 and the old monomyth
S.castle25=saved?.castle25??!historyMoves.length;S.monoAtEnd=saved?.monoAtEnd??!historyMoves.length; // new games: the monomyth bonus is scored only at the end
S.track=saved?.track??(historyMoves.length?40:30); // the fairy's road: new games 30 spaces each way
S.playKeep=saved?.playKeep??4; // play hand: keep 4 before pegging (games saved while it was 5 keep 5)
S.queenDraw=saved?.queenDraw??!historyMoves.length;
S.abyssSelf=saved?.abyssSelf??!historyMoves.length;
S.hearthDeal=saved?.hearthDeal??!historyMoves.length;
S.abyssDeal=saved?.abyssDeal??!historyMoves.length; // new games: each enshrined Abyss deals one extra card too // new games: each enshrined Hearth deals its storyteller one extra card // new games: the 4 of Abyss draws three when it is enshrined, too // new games: the Queen of Hearth only draws one card (no extra Tribute card) // play hand: new games discard down to 5 before pegging
S.toastKeep=saved?.toastKeep??4; // the Toast counts your best 4 played cards (games saved while it was 5 keep 5)
S.dealStash=saved?.dealStash??!historyMoves.length; // new games: extras trimmed before pegging may be stashed for their Enshrine price // how many played cards the Toast counts (new games 5; saves before this keep 4)
S.landEnshrine=saved?.landEnshrine??!historyMoves.length; // new games: a fairy landing earns no points; its storyteller gets a free enshrine phase (see game.js)
if(S.fairyRace){WIN=S.track;castleAward=S.landEnshrine?0:S.castle25?25:40}
// new games: race to 121 with no fairy (her code stays for older saves; WIN out of reach means she never lands), one Quest per myth
S.raceTo=saved?.raceTo??(historyMoves.length?null:121);S.oneQuest=saved?.oneQuest??!historyMoves.length;S.noDebt=saved?.noDebt??false; // (a few saves from the no-debt trial: stashes paid only from 💎 you have)
S.debtToRival=saved?.debtToRival??!historyMoves.length;S.startQuest=saved?.startQuest??!historyMoves.length;S.parityBoons=saved?.parityBoons??!historyMoves.length;S.ownTributeAce=saved?.ownTributeAce??!historyMoves.length;S.sevenColor=saved?.sevenColor??!historyMoves.length;S.abyssV2=saved?.abyssV2??!historyMoves.length;S.retrim=saved?.retrim??!historyMoves.length;S.sevenOnce=saved?.sevenOnce??!historyMoves.length;S.boonsV3=saved?.boonsV3??!historyMoves.length;S.suitSevens=saved?.suitSevens??!historyMoves.length;S.sevenMay=saved?.sevenMay??!historyMoves.length;S.threeInstead=saved?.threeInstead??!historyMoves.length;S.stashOne=saved?.stashOne??!historyMoves.length; // new games: the 7 of Abyss works once per tale
 // new games (boonsV3): the 5 and K of Boon count stashed Boons, and the 2 pays 5 per card
 // new games: a draw during the pre-boast trim means trimming again
 // new games: the revised Abyss
 // new games: the 7 of Hearth deals two, kept on a colour match
 // new games: the A of Hearth works only on your own Tribute
 // new games: the 10 and J of Boon count odd/even number cards
 // new games: each side starts with a random Quest stashed
 // new games: a stash you can't fully pay puts you in debt: the rest goes to your rival
S.stashMax=saved?.stashMax??(historyMoves.length?null:4); // new games: a stash holds at most four cards
if(S.raceTo)WIN=1e9;
S.boonAI=saved?.boonAI??!historyMoves.length;
S.fairyLastTale=saved?.fairyLastTale??!historyMoves.length;
S.absolutePointsFromMove=saved?.absolutePointsFromMove??historyMoves.length;
S.firstShrineFromMove=saved?.firstShrineFromMove??historyMoves.length;
S.shrineSuddenFromMove=saved?.shrineSuddenFromMove??historyMoves.length;
S.castleEndgame=saved?.castleEndgame??!historyMoves.length;
S.noCap=saved?.noCap??!historyMoves.length; // the lead is not capped at the palace // a fairy at a palace starts the final tale (older saves: she wins at once) // the AI plans for its Boons (games saved before keep the old AI, so replays match) // a full shrine: +10 and one more tale (older saves keep their rule) // a shrine of every suit ends the game at once (older saves: final tale) // one fairy wins; games saved before this rule still need two // saved games keep the one-fairy rule
const replaying=()=>replayAt<historyMoves.length;
const persist=()=>{if(Tutorial)return;try{localStorage.setItem(KEY,JSON.stringify({seed:initialSeed,moves:historyMoves,stashCountsFromRound:S.stashCountsFromRound,inscribeOn31FromRound:S.inscribeOn31FromRound,pricesFromRound:S.pricesFromRound,cheapPricesFromRound:S.cheapPricesFromRound,fairiesToWin:S.fairiesToWin,shrineEndsNow:S.shrineEndsNow,shrineLastTale:S.shrineLastTale,boonAI:S.boonAI,suitLimitFromMove:S.suitLimitFromMove,shrinePlanFromMove:S.shrinePlanFromMove,neutralBoonFromMove:S.neutralBoonFromMove,boonPlanFromMove:S.boonPlanFromMove,oneBoonFromMove:S.oneBoonFromMove,boonCap:S.boonCap,castleAward,fairyRace:S.fairyRace,landEnshrine:S.landEnshrine,raceTo:S.raceTo,oneQuest:S.oneQuest,noDebt:S.noDebt,debtToRival:S.debtToRival,startQuest:S.startQuest,parityBoons:S.parityBoons,ownTributeAce:S.ownTributeAce,sevenColor:S.sevenColor,abyssV2:S.abyssV2,retrim:S.retrim,sevenOnce:S.sevenOnce,boonsV3:S.boonsV3,suitSevens:S.suitSevens,sevenMay:S.sevenMay,threeInstead:S.threeInstead,stashOne:S.stashOne,stashMax:S.stashMax,dealStash:S.dealStash,abyssDeal:S.abyssDeal,hearthDeal:S.hearthDeal,abyssSelf:S.abyssSelf,queenDraw:S.queenDraw,track:S.track,playKeep:S.playKeep,toastKeep:S.toastKeep,toastFourFromMove:S.toastFourFromMove,stashToastFromMove:S.stashToastFromMove,castle25:S.castle25,monoAtEnd:S.monoAtEnd,handCapFromMove:S.handCapFromMove,twoTaleFromMove:S.twoTaleFromMove,monomythScoreFromMove:S.monomythScoreFromMove,freeFairyFromMove:S.freeFairyFromMove,lockedCastleFromMove:S.lockedCastleFromMove,rushAIFromMove:S.rushAIFromMove,fairyLastTale:S.fairyLastTale,castleEndgame:S.castleEndgame,shrineSuddenFromMove:S.shrineSuddenFromMove,firstShrineFromMove:S.firstShrineFromMove,absolutePointsFromMove:S.absolutePointsFromMove,noCap:S.noCap,circleFromRound:S.circleFromRound,doubleQuestFromRound:S.doubleQuestFromRound,tributeStashFromRound:S.tributeStashFromRound,enshrineStashFromRound:S.enshrineStashFromRound,autoNextFromRound:S.autoNextFromRound,stashBreaksFromRound:S.stashBreaksFromRound,twoFairies:S.twoFairies}))}catch{}};
// Gameplay waits and finite animations follow the selected autoplay speed.
const pause=ms=>new Promise(r=>setTimeout(r,ms/speed()));
(function quicken(){
  const k=speed();
  for(const a of document.getAnimations()){
    const finite=a.effect?.getTiming?.().iterations!==Infinity;
    const want=finite&&a.id!=="winner-fairy-flight"?k:1;
    if(a.playbackRate!==want)a.playbackRate=want;
  }
  requestAnimationFrame(quicken);
})();
const el=id=>document.getElementById(id);
const node=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
function suitIcon(s){
  const ns="http://www.w3.org/2000/svg",icon=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
  icon.setAttribute("viewBox","0 0 32 32");icon.setAttribute("aria-hidden","true");icon.setAttribute("class","suit-icon suit-"+s);
  const title=document.createElementNS(ns,"title");title.textContent=suitLore[s];
  use.setAttribute("href","#symbol-"+s);icon.append(title,use);return icon;
}
// Card text as shown: each suit name becomes its suit icon and drawn cards become little card backs (aria text keeps the words)
const drawnCards={"a card":1,"one card":1,"one extra card":1,"two":2,"two cards":2,"three cards":3};
const cardBackIcon=()=>{const i=node("i","back card-back-icon");i.setAttribute("aria-hidden","true");return i};
function ruleNodes(text){
  const out=[];let at=0;
  // ("a"/"an" before a suit name is dropped along with the word)
  // (a Boon's "(max 25💎)" starts its own line, small and in italics)
  for(const m of text.matchAll(/\b(?:an? )?(Hearth|Abyss|Quest|Boon)s?\b|\b(draws?) (one extra card|one card|a card|two cards|three cards|two)\b| (\([^)]*\bmax [^)]*\))|\b(draws?) (that many|replacements)\b|\b([Gg]ets? dealt) (one extra card|an extra card|a card|two extra cards|two|that many extra cards|replacements)\b/g)){
    out.push(text.slice(at,m.index));at=m.index+m[0].length;
    if(m[1])out.push(suitIcon(suits.indexOf(m[1])));
    else if(m[2]){out.push(m[2]+(m[3]==="one extra card"?" an extra ":" "));for(let k=0;k<drawnCards[m[3]];k++)out.push(cardBackIcon())}
    else if(m[5]){out.push(m[5]+" ",cardBackIcon()," "+m[6])} // a draw with no fixed count: one card back, then the words
    // extra cards dealt with the hand: "get dealt" and card backs ("an extra" for one, "that many extra" / "replacements" keep their words)
    else if(m[7]){const w=m[8];
      if(w==="one extra card"||w==="an extra card")out.push(m[7]+" an extra ",cardBackIcon());
      else if(w==="a card")out.push(m[7]+" ",cardBackIcon());
      else if(w==="two extra cards")out.push(m[7]+" two extra ",cardBackIcon(),cardBackIcon());
      else if(w==="two")out.push(m[7]+" ",cardBackIcon(),cardBackIcon());
      else if(w==="that many extra cards")out.push(m[7]+" that many extra ",cardBackIcon());
      else out.push(m[7]+" ",cardBackIcon()," "+w)}
    else{const cap=document.createElement("em");cap.className="boon-max";cap.textContent=m[4];out.push(document.createElement("br"),cap)}
  }
  out.push(text.slice(at));
  // an icon keeps any punctuation right after it on its own line (no stray comma at the start of a line)
  const parts=out.filter(x=>x!=="");
  // a pair of suits ("Hearth/Boon") stays together on one line
  for(let k=1;k<parts.length-1;k++)if(parts[k]==="/"&&typeof parts[k-1]!=="string"&&typeof parts[k+1]!=="string"){const pair=node("span","icon-keep");pair.append(parts[k-1],"/",parts[k+1]);parts.splice(k-1,3,pair)}
  for(let k=0;k<parts.length-1;k++){
    const next=parts[k+1];
    if(typeof parts[k]!=="string"&&typeof next==="string"&&/^[,.;:]/.test(next)){const keep=node("span","icon-keep");keep.append(parts[k],next[0]);parts.splice(k,2,keep,next.slice(1))}
  }
  return parts.filter(x=>x!=="");
}
// an element whose text gets the same icons
function iconText(tag,text){const n=node(tag,"");n.append(...ruleNodes(text));return n}
function mini(c,playedValue=value(c)){
  const tile=node("span","mini",ranks[c%13]);tile.append(suitIcon(suit(c)));tile.setAttribute("aria-label",cardName(c));
  if(playedValue!==value(c))tile.append(node("small","played-value"," ("+playedValue+")"));
  return tile;
}
const act=(label,fn,cls="")=>{const b=node("button","act "+cls,label);b.onclick=fn;return b};
// onDismiss runs when the dialog closes any way other than one of its own actions (the X, Escape, a click outside)
function modal(title,body,onDismiss=null){el("modalTitle").textContent=title;el("modalBody").replaceChildren(body);el("modal").onDismiss=onDismiss;if(!el("modal").open)el("modal").showModal()}
el("modal").addEventListener("close",()=>{const f=el("modal").onDismiss;el("modal").onDismiss=null;f?.()});
const closeModalQuietly=()=>{el("modal").onDismiss=null;el("modal").close()};
const suitOrder=[2,0,1,3];
const suitGist=["Shapes the deal","Sets off chain reactions","Builds scoring combos","Pays off at the end"];
const suitDetail=[
  "Powers that bend the start of a tale: drawing extra cards, adding to the Tribute, trading with your rival or the prophecy, and nudging a card’s boasting value.",
  "Powers that fire when you stash or enshrine a card, or boast a fifteen, pair, run, 31 or the prophecy’s rank: draw cards, reserve cards from the top of the deck for your stash, and swap enshrined cards.",
  "Each Quest names a set of ranks, like 3 · 5 · 7. Gather them to score the 💎 shown on the card."+(S.fairyRace?" A Quest is free to stash and enshrine"+(S.oneQuest?".":", and a myth holds up to three."):""),
  "At game end, each Boon scores "+boonRate+"💎 per match"+(S.boonsV3?" (the 2 scores 5💎)":"")+(S.boonCap?", up to "+boonCap+"💎.":".")];
const suitLore=["Hearth shapes the deal, prophecy, and tale.","Abyss triggers powers when you stash, enshrine, or boast.","Quest adds scoring combos during tales and the Toast.","Boon awards 💎 when the story ends."];
const sortedCards=cards=>[...cards].sort((a,b)=>suitOrder.indexOf(suit(a))-suitOrder.indexOf(suit(b))||rank(a)-rank(b));
// the suits that deal an extra card while enshrined (Hearth; and Abyss in newer games)
const dealsExtra=c=>S.hearthDeal&&(suit(c)===0||suit(c)===1&&S.abyssDeal);
function face(c,o,displayOnly){
  // once the Tribute has its two cards, the rest of the hand rests until one is taken back
  const full=decision&&!decision.watch&&(decision.n||1)>1&&selected.length>=decision.n&&o&&!selected.includes(o.id);
  const playable=Boolean(o)&&!full;
  const b=node("button","card"+([0,3].includes(suit(c))?" red":"")+(!playable&&!displayOnly?" ineligible":""));
  b.dataset.card=c;b.dataset.suit=suit(c);
  const f=node("span","face",ranks[c%13]);f.append(suitIcon(suit(c)));
  const power=node("span","power");power.append(...ruleNodes(rule(c)));
  // a Boon's text in one block, so it can sit in the middle of the card
  if(suit(c)===3){const text=node("span","boon-text");text.append(...power.childNodes);power.append(text);power.classList.add("boon-power")}
  // Hearth and Abyss text too, centered top to bottom but still left-aligned
  if(suit(c)<2){const text=node("span","rule-text");text.append(...power.childNodes);power.append(text);power.classList.add("rule-power")}
  if(suit(c)===2){
    power.classList.add("quest-power");
    power.replaceChildren(node("strong","quest-combo",questPairs[c%13].map(n=>ranks[n-1]).join(" · ")),node("span","",questAward(c)+"💎"));
  }
  const header=node("span","card-header");
  const family=node("span","family",suits[suit(c)]);
  // the Hearth suit's own trait, as reminder text beside the suit name: enshrined, it deals you one extra card each tale
  if(dealsExtra(c)){const trait=node("span","suit-trait","+");trait.append(cardBackIcon());trait.title=suits[suit(c)]+": while enshrined, you are dealt a card each tale.";family.append(trait)}
  header.append(f,family);
  const corner=node("span","corner-index",ranks[c%13]);corner.append(suitIcon(suit(c)));corner.setAttribute("aria-hidden","true");
  b.append(header,power,node("span","price","Enshrine · "+inscriptionPrice(c)),corner);
  b.setAttribute("aria-description",rule(c).replace(/([^.])$/,"$1.")+(dealsExtra(c)?" While enshrined, you are dealt a card each tale.":"")+" Cost to enshrine "+inscriptionPrice(c)+"."+(!playable&&!displayOnly?" Unavailable for this play.":""));
  b.setAttribute("aria-label",cardName(c)+(!playable&&!displayOnly?", unavailable":"")+(o?", "+(selected.includes(o.id)?"selected":"choose"):""));
  if(o && playable){b.onclick=()=>pick(o);b.classList.toggle("selected",selected.includes(o.id));b.setAttribute("aria-pressed",String(selected.includes(o.id)))}
  else b.disabled=true;
  if(o?.source && o.v!=null){
    b.dataset.pegValue=o.v;
    if(!decision?.watch){
      const hits=taleHits(0,c,o.v),pts=hits.reduce((n,h)=>n+h[1],0);
      const text=pts?pts+"💎 · "+hits.map(h=>hitLabel(h)+(hits.length>1?" "+h[1]+"💎":"")).join(", "):"No combo";
      b.dataset.preview=text;b.append(node("span","peg-preview"+(pts?" scores":""),text));
    }
  }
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
  if(S.autoNextFromRound===Infinity){
    S.autoNextFromRound=S.round+1;
    persist();
  }
  if(S.cheapPricesFromRound===Infinity){S.cheapPricesFromRound=S.round+1;persist()}
  if(S.enshrineStashFromRound===Infinity){
    S.enshrineStashFromRound=S.round+(S.phase==="Toast"||S.phase==="Round end"?1:0);
    persist();
  }
  if(S.stashBreaksFromRound===Infinity){
    S.stashBreaksFromRound=S.round+(S.phase==="Toast"||S.phase==="Round end"?1:0);
    persist();
  }
  if(S.tributeStashFromRound===Infinity){
    S.tributeStashFromRound=S.round+(S.phase==="Toast"||S.phase==="Round end"?1:0);
    persist();
  }
  if(S.stashCountsFromRound===Infinity){
    S.stashCountsFromRound=S.round+(S.phase==="Toast"||S.phase==="Round end"?1:0);
    persist();
  }
  if(autoStash!=null&&d.combo&&!d.watch&&d.options.some(o=>o.id===autoStash)){
    const c=autoStash;autoStash=null;decision=d;selected=[];syncBoard();
    return new Promise(r=>{resolver=r;submit([c])});
  }
  autoStash=null;
  if(d.autoNext&&!d.watch){decision=d;selected=[];syncBoard();render();return new Promise(r=>{resolver=r;setTimeout(()=>{if(decision===d)submit(["next"])},1400/speed())})}
  decision=d;selected=[];syncBoard();render();Tutorial?.ask(d);
  return new Promise(r=>resolver=r);
}
// When a combo card is picked for stashing, remember the scoring area as it looked, so the card can fly from there.
let stashSnapshot=null;
let tributeSnapshot=null;
// where the card you enshrine stood in the offering, so it can fly from there into your shrine
let enshrineSnapshot=null;
function submit(ids,sure){if(!resolver)return;
  // warn before a stash that would break other combos
  const risky=!sure&&decision?.combo&&ids.length===1&&decision.options.find(o=>o.id===ids[0])?.breaks;
  if(risky?.length){
    const box=node("div","break-warning"),list=node("ul");
    for(const b of risky)list.append(node("li","",b.label+" · "+b.pts+"💎"));
    const lost=risky.reduce((n,b)=>n+b.pts,0);
    box.append(node("p","","Stashing "+name(ids[0])+" breaks "+(risky.length>1?"these combos":"this combo")+":"),list,node("p","break-lost","You lose "+lost+"💎"));
    const row=node("div","break-actions");
    const keep=()=>{if(decision?.options.some(o=>o.id==="back"))submit(["back"]);else render()};
    row.append(act("Stash anyway",()=>{closeModalQuietly();submit(ids,true)},"primary"),act("Keep it",()=>el("modal").close()));
    box.append(row);modal("Break a combo?",box,keep);return;
  }if(decision?.shrine){const c=decision.target??decision.options.find(o=>o.id===ids[0])?.c,b=c!=null&&(document.querySelector('.shrine-altar .altar-card[data-card="'+c+'"]')||document.querySelector('.offering-panel .card[data-card="'+c+'"]'));if(b)enshrineSnapshot={c,rect:b.getBoundingClientRect()}}
  if(decision?.title==="Choose your discards")tributeSnapshot=ids.map(id=>{const b=document.querySelector('#hand .card[data-card="'+id+'"]');return b&&{c:id,rect:b.getBoundingClientRect(),node:b.cloneNode(true)}}).filter(Boolean);if(decision?.combo)stashSnapshot=Array.from(el("cardStage").querySelectorAll(".card"),x=>({c:Number(x.dataset.card),rect:x.getBoundingClientRect(),node:x.cloneNode(true)}));Tutorial?.done();const done=resolver;resolver=null;decision=null;selected=[];render();done([...ids])}
// while the rival acts, the action box says nothing: their moves on the table speak for themselves
function actionsBoxIdle(idle){document.querySelector(".arena .actionbox")?.classList.toggle("idle",idle)}
const GRAIL='<svg class="grail-cup" viewBox="0 0 24 26" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 7h20v2l-1 4-2 3-3 2h-8l-3-2-2-3-1-4z" fill="#e8b830"/><path d="M15 9h6l-1 4-2 3-3 2h-1z" fill="#b8801c"/><path d="M4 9h2v4H5z" fill="#fff0a0"/><path d="M1 6h22v2H1z" fill="#ffd864"/><path d="M1 7h22v1H1z" fill="#c98f22"/><path d="M7 11h2v2H7z" fill="#e0304a"/><path d="M11 12h2v2h-2z" fill="#3a7cff"/><path d="M15 11h2v2h-2z" fill="#2fbf6a"/><path d="M7 11h1v1H7zM11 12h1v1h-1zM15 11h1v1h-1z" fill="#fff"/><path d="M10 18h4v4h-4z" fill="#d9a52a"/><path d="M9 19h6v1H9z" fill="#ffd864"/><path d="M11 19h2v1h-2z" fill="#b04ad8"/><path d="M6 22h12v2H6z" fill="#e8b830"/><path d="M5 24h14v1H5z" fill="#a8701a"/><path d="M7 22h3v1H7z" fill="#fff0a0"/></svg>';
let autoStash=null;
function pick(o){
  if(!decision)return;
  autoStash=o.stashCard??null;
  if(o.c!=null && !o.source)playSound("pick");
  if(decision.n===1){submit([o.id]);return}
  if(selected.includes(o.id))selected=selected.filter(id=>id!==o.id);
  else if(selected.length<decision.n)selected.push(o.id);
  if(decision.shrine&&refreshOffering())return;
  render();
}
// Paying for a shrine card: update the open panel in place rather than rebuilding it, so it doesn't flicker
function refreshOffering(){
  const panel=document.querySelector("#cardStage .offering-panel");
  if(!panel||!decision?.shrine||decision.watch)return false;
  const need=decision.n||1,left=need-selected.length,full=left<=0;
  for(const b of panel.querySelectorAll(".table-cards .card")){
    const o=decision.options.find(x=>x.c===Number(b.dataset.card));if(!o)continue;
    const on=selected.includes(o.id),off=full&&!on;
    b.disabled=off;b.classList.toggle("ineligible",off);b.classList.toggle("selected",on);b.setAttribute("aria-pressed",String(on));
    b.setAttribute("aria-label",cardName(o.c)+(off?", unavailable":", "+(on?"selected":"choose")));
    b.onclick=off?null:()=>pick(o);
  }
  panel.querySelectorAll(".altar-pips i").forEach((pip,k)=>pip.className=k<selected.length?"paid":"");
  panel.querySelector(".altar-cost")?.classList.toggle("paid",full);
  const btn=panel.querySelector(".shrine-confirm");
  if(btn){btn.textContent=full?"Pay for myth":"Pay "+left+" more card"+(left===1?"":"s");btn.disabled=left!==0}
  return true;
}
let boardShown=0,boardBack=0;
const boardPct=v=>(WIN+v)/(2*WIN)*100; // 0% = rival’s end at the top, 100% = yours at the bottom
// ── Fairy road: the only score marker. A pixel world of its own, the full height of the table: two villages
// joined by a dirt road of stepping stones (one per point, 50 each side of the middle stone) that fords a river.
// A fairy flits from stone to stone, one per point, turning to watch whichever village is telling.
// The clearing is painted as a full-width backdrop (see style.css); point it at the same image the arena uses.
document.documentElement.style.setProperty("--clearing-img","url(\""+el("clearing").src+"\")");
// The bonfire is an animated sprite laid exactly over the fire painted in the backdrop (same crop, scale and filter).
const LANTERNS=[[290,104,46],[575,43,40],[968,45,40],[1218,106,46],[175,297,50],[182,513,50],[226,611,46],[92,656,50],[1283,486,50],[205,152,34],[1300,145,34]];
// keep the grail and the firefly clear of words and buttons: if a spot overlaps the action box or the Toast panel,
// step just outside it (whichever side is nearest)
function uiBoxes(){
  const out=[];
  for(const e of document.querySelectorAll(".arena .actionbox,.arena.active-toast .scoring-seat")){
    const r=e.getBoundingClientRect(),c=getComputedStyle(e);
    if(r.width>4&&r.height>4&&c.visibility!=="hidden"&&c.display!=="contents"&&+c.opacity>.05)out.push(r);
  }
  return out;
}
function dodge(x,y,w,h,pad=6){
  for(let k=0;k<3;k++){
    const hit=uiBoxes().find(r=>x<r.right+pad&&x+w>r.left-pad&&y<r.bottom+pad&&y+h>r.top-pad);
    if(!hit)break;
    const moves=[[hit.left-pad-w-x,0],[hit.right+pad-x,0],[0,hit.top-pad-h-y],[0,hit.bottom+pad-y]].sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
    x+=moves[0][0];y+=moves[0][1];
  }
  return [x,y];
}
// the Tribute grail stands on the ground beside the dealing storyteller, following them as they move
(function placePot(){
  const pot=el("tributePot"),arena=el("arena"),who=typeof S==="object"?S.dealer:0;
  const img=document.querySelector(who===1?".performer-rival img":".performer-you img");
  if(pot&&arena&&img){
    const A=arena.getBoundingClientRect(),r=img.getBoundingClientRect(),w=pot.offsetWidth,h=pot.offsetHeight;
    if(r.width){const x=who===1?r.left-w-2:r.right+2,y=r.bottom-h;/* always right beside its owner: panels and words simply draw over it */pot.style.left=(x-A.left)+"px";pot.style.top=(y-A.top)+"px"}
  }
  requestAnimationFrame(placePot);
})();
function placeFire(){
  const arena=el("arena"),fire=el("fireSprite");if(!arena||!fire)return;
  const A=arena.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,col=parseFloat(getComputedStyle(arena).marginRight)||0;
  const bw=vw+col,s=Math.max(bw/1500,vh/750),left=-col+(bw-1500*s)/2,top=(vh-750*s)/2;
  const sway=el("sceneSway");if(sway)Object.assign(sway.style,{left:left+"px",top:top+"px",width:1500*s+"px",height:750*s+"px"});
  for(const f of [fire,el("fireFront")])if(f)Object.assign(f.style,{left:(left+700*s-A.left)+"px",top:(top+250*s-A.top)+"px",width:100*s+"px",height:130*s+"px"});
  // warm halos around the painted lanterns (image coordinates), each breathing on its own rhythm
  if(!placeFire.glows)placeFire.glows=LANTERNS.map(([x,y,r],i)=>{const g=document.createElement("i");g.className="lantern-glow";g.style.setProperty("--d",(-(i*.37)%1.9)+"s");g.style.setProperty("--t",(1.6+(i%4)*.35)+"s");arena.insertBefore(g,fire);return g});
  placeFire.glows.forEach((g,i)=>{const [x,y,r]=LANTERNS[i],R=r*s;Object.assign(g.style,{left:(left+x*s-A.left-R)+"px",top:(top+y*s-A.top-R)+"px",width:R*2+"px",height:R*2+"px"})});
}
window.addEventListener("resize",placeFire);requestAnimationFrame(placeFire);
// (race-to-121 rules) the adventure map stands in for the fairy's minimap
const Minimap=S.raceTo?Adventure.asMinimap():(()=>{
  const map=el("minimap"),canvas=map.querySelector(".mm-scene"),water=map.querySelector(".mm-water"),gob=map.querySelector(".mm-gob"),img=gob.querySelector(".mm-body img:not(.mm-torch)"),torchImg=gob.querySelector(".mm-torch"),gobBody=gob.querySelector(".mm-body"),emote=gob.querySelector(".mm-emote"),tally=gob.querySelector(".mm-tally");
  const PX=2; // one scene pixel is 2 screen pixels
  const rnd=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)};
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  // Road as cubic Bézier segments in % of the map: rival's village at the top, yours at the bottom, the ford in the middle.
  const ROAD=[[50,12.5],[80,13],[82,22],[62,28],[38,34],[30,42],[48,47],[54,50],[52,53],[52,53],[70,58],[78,66],[60,72],[40,78],[24,84],[50,87.5]];
  let W=0,H=0,w=0,h=0,samples=[],total=0,riverY=0,torches=[];
  const palaceAt=[{x:0,y:0},{x:0,y:0}],homeShown=[0,0],residents=[[],[]];
  function layout(){
    const r=map.getBoundingClientRect();W=r.width;H=r.height;w=Math.ceil(W/PX);h=Math.ceil(H/PX);riverY=h*.5;samples=[];total=0;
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
  function at(v){
    v=Math.max(-WIN,Math.min(WIN,v)); // past the palace she simply stays there
    const want=(v+WIN)/(2*WIN)*total;let lo=0,hi=samples.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(samples[mid].d<want)lo=mid+1;else hi=mid}
    return [samples[lo].x,samples[lo].y];
  }
  // river banks in scene pixels
  const bank=(x,side)=>riverY+side*(h*.032+Math.sin(x/7)*1.6+Math.sin(x/17+1)*1.4);
  const inRiver=(x,y,pad=0)=>y>bank(x,-1)-pad&&y<bank(x,1)+pad;
  function paintScene(){
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext("2d"),im=g.createImageData(w,h),buf=im.data,glowMask=new Uint8Array(w*h);
    const put=(x,y,c,emit)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)return;const [r,gg,b]=typeof c==="string"?hex(c):c,i=(y*w+x)*4;buf[i]=r;buf[i+1]=gg;buf[i+2]=b;buf[i+3]=255;glowMask[y*w+x]=emit?1:0};
    const get=(x,y)=>{const i=(y*w+x)*4;return [buf[i],buf[i+1],buf[i+2]]};
    const shade=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)return;const [r,gg,b]=get(x,y);put(x,y,[r*k|0,gg*k|0,b*k|0])};
    const lights=[],light=(x,y,r,c)=>lights.push([x,y,r,c]);
    const lamps=[];
    // distance from the road centre line (the road runs on past each end stone into its village)
    const dist=new Float32Array(w*h).fill(99);
    const lanes=[];for(const p of [samples[0],samples.at(-1)]){const up=p===samples[0];for(let k=0;k<h*.1;k+=1.5)lanes.push({x:p.x,y:p.y+(up?-k:k)*PX})}
    for(const p of [...samples.filter((_,i)=>i%2===0),...lanes]){const cx=p.x/PX,cy=p.y/PX;
      for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){const x=Math.round(cx+dx),y=Math.round(cy+dy);if(x<0||y<0||x>=w||y>=h)continue;const d=Math.hypot(x-cx,y-cy);if(d<dist[y*w+x])dist[y*w+x]=d}}
    const free=(x,y,r)=>x>=0&&y>=0&&x<w&&y<h&&dist[(y|0)*w+(x|0)]>r&&!inRiver(x,y,r*.6);
    // meadow: the clearing's olive greens, with worn earthy patches and tufts
    const GR=["#34501f","#415f24","#4f6f2a","#5e8030","#709338","#86a842"],DIRT=["#6e5434","#86663e","#9a7848"];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const n=Math.sin(x/9+Math.sin(y/13))*.5+Math.sin(y/7+x/23)*.5,light2=n+rnd(x,y)*.55+(1-y/h)*.1,worn=Math.sin(x/11+3)*Math.sin(y/9+1)+rnd(x,y,3)*.35;
      if(worn>.82){put(x,y,DIRT[Math.min(2,Math.floor((worn-.82)*9+rnd(x,y,4)))]);continue}
      put(x,y,GR[Math.max(0,Math.min(5,Math.floor(2.2+light2*1.2)))]);
    }
    for(let k=0;k<w*h/16;k++){const x=rnd(k,1,3)*w|0,y=rnd(k,2,3)*h|0;put(x,y,"#2c461a");put(x-1,y-1,"#9cba52");put(x+1,y-1,"#8aac48")}
    // the river: deep pond blues with drifting ripple lines, mossy boulders along both banks, lily pads
    const WATER=["#1a2a60","#22387a","#2c4a90","#3a62aa"];
    for(let x=0;x<w;x++){const t=bank(x,-1),b=bank(x,1);
      for(let y=Math.floor(t);y<=Math.ceil(b);y++){if(y<t||y>b)continue;
        const e=Math.min(y-t,b-y)/((b-t)/2);let c=WATER[Math.min(3,Math.floor((1-e)*3.2))];
        if(((y-t+Math.sin(x/6)*1.6)%5+5)%5<.9&&rnd(x,y,6)>.35)c="#5a86c4";
        put(x,y,c);
      }}
    const BOULDER=[".omo.","omMMo","omMmo",".ooo."],BPAL={o:"#2a2c26",m:"#6f6e62",M:"#a8a690"};
    for(const side of [-1,1])for(let x=-2;x<w;x+=3+(rnd(x,side,2)*3|0)){
      const y=Math.round(bank(x,side))-(side<0?2:1);
      BOULDER.forEach((row,j)=>[...row].forEach((ch,i)=>{if(BPAL[ch])put(x+i,y+j,BPAL[ch])}));
      if(rnd(x,side,5)>.35){put(x+1,y,"#5f8a34");put(x+2,y,"#7aa63e");put(x+3,y,"#5f8a34")} // moss
    }
    for(let k=0;k<7;k++){const x=rnd(k,11,1)*w|0,y=Math.round(riverY+(rnd(k,12,1)-.5)*h*.03);if(dist[y*w+x]<10)continue;
      for(const [dx,dy] of [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[1,-1]])put(x+dx,y+dy,dy<0?"#4f9a44":"#3a7a34");if(k%2)put(x+1,y,"#f6a8d8")}
    // dirt road: a dark worn rim, warm packed earth, wheel ruts, pebbles
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=dist[y*w+x];if(d>6.6||inRiver(x,y,1))continue;
      if(d>5.6){shade(x,y,.6);continue}
      if(d>4.7){put(x,y,"#6e4c2c");continue}
      const n=rnd(x,y,5);put(x,y,n>.95?"#d8b888":n>.88?"#8a6640":Math.abs(d-2.7)<.5?"#b89060":"#a47c4e");}
    // an arched timber bridge over the river, lit by a lantern at each end
    {
      let along=0,prev=null,first=null,last=null;const span=[];
      for(let i=0;i<samples.length;i++){const p=samples[i];if(inRiver(p.x/PX,p.y/PX,5))span.push(i)}
      const n=span.length;
      span.forEach((i,k)=>{
        const p=samples[i],x=p.x/PX,y=p.y/PX,q=samples[Math.min(samples.length-1,i+3)],tx=q.x-p.x,ty=q.y-p.y,l=Math.hypot(tx,ty)||1,nx=-ty/l,ny=tx/l;
        if(prev)along+=Math.hypot(x-prev[0],y-prev[1]);prev=[x,y];if(!first)first=[x,y,nx,ny];last=[x,y,nx,ny];
        const arch=Math.sin(k/Math.max(1,n-1)*Math.PI); // planks rise toward the middle: lighter there
        for(let o=10;o<=12;o++)shade(x+nx*o+1,y+ny*o+2,.5);
        for(let o=-9;o<=9;o++){
          const ax=x+nx*o,ay=y+ny*o,a=Math.abs(o);
          if(a===9){put(ax,ay,"#1e1008");continue}
          if(a===8){put(ax,ay,Math.floor(along/6)%2===0?"#d8a868":"#6a4222");continue}
          if(a===7){put(ax,ay,"#3a2412");continue}
          const seam=(along%3)<.7,base=arch>.6?["#c08a50","#b07c46"]:arch>.3?["#a8743f","#98683a"]:["#8a5c32","#7a5030"];
          put(ax,ay,seam?"#4e3018":base[Math.floor(along/3)%2]);
        }
      });
      for(const e of [first,last])if(e){const [x,y,nx,ny]=e;for(const o of [-11,11])lamps.push([Math.round(x+nx*o),Math.round(y+ny*o+(e===first?-1:3))])}
    }
    // flower clusters in the clearing's colours
    const FL=["#b48ad8","#f4f0ff","#ffd84a","#f28ac8","#9fd0ff"];
    for(let k=0;k<0;k++){const x=rnd(k,4,1)*w|0,y=rnd(k,5,1)*h|0;if(!free(x,y,8))continue; // flowers removed
      const c=FL[k%5];put(x,y,c);put(x+2,y+1,c);put(x+1,y+2,c);put(x-1,y+2,c);put(x+1,y+1,"#ffe08a")}
    // mossy rocks, stumps, and glowing mushrooms by the water
    const ROCK=[".ooo.","oMMmo","oMmmo",".ooo.","~~~~~"],STUMP=[".oooo.","oTttTo","oTttTo","oBBBBo",".oooo."];
    const sprite=(rows,pal,x,y)=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch])put(x+i,y+j,pal[ch],pal.emit&&pal.emit.includes(ch));else if(ch==="~")shade(x+i,y+j,.7)}));
    for(let k=0;k<26;k++){const x=rnd(k,6,2)*(w-6)|0,y=rnd(k,7,2)*(h-6)|0;if(!free(x+2,y+2,9))continue;
      if(k%4===3)sprite(STUMP,{o:"#2a1a10",T:"#a8784a",t:"#d4a874",B:"#6a4426"},x,y);else{sprite(ROCK,{o:"#2a2c26",M:"#a8a690",m:"#6f6e62"},x,y);put(x+1,y,"#5f8a34");put(x+2,y,"#7aa63e")}}
    const SHROOM=[".cCc..cc.","cCCCc.cCc",".sws..ss.","..s...s.."],spal={c:"#4fc8e8",C:"#bff4ff",s:"#e8f0f0",w:"#ffffff",emit:"cCw"};
    for(let k=0;k<6;k++){const side=k%2?1:-1,x=(rnd(k,13,4)*(w-10))|0,y=Math.round(bank(x,side)+side*(side>0?6:10));
      if(!free(x+4,y+2,8))continue;sprite(SHROOM,spal,x,y);light(x+4,y+1,13,[.25,.65,.8])}
    // trees: teal, pink blossom and green crowns lit from the upper left, with dark rims and soft shadows
    const LEAVES={
      teal:["#0b2229","#103640","#174e58","#1f6872","#2b878c","#47a8a2","#7cd0be"],
      pink:["#2e1034","#4a1650","#6e2474","#9a389c","#c458c0","#e684dc","#ffc2f2"],
      green:["#152d14","#1d3f1c","#285823","#36722c","#4a8f36","#68ad48","#94cc66"]};
    const crown=(cx,cy,r,seed,L)=>{
      for(let y=-r-1;y<=r+1;y++)for(let x=-r-1;x<=r+1;x++){
        const edge=r+Math.sin(Math.atan2(y,x)*6+seed)*.9,d=Math.hypot(x,y);if(d>edge+.6)continue;
        if(d>edge-.4){put(cx+x,cy+y,L[0]);continue}
        const nx=x/r,ny=y/r,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),lt=(-nx*.55-ny*.65+nz*.55)*.9+.25+(rnd(cx+x,cy+y,seed)-.5)*.4;
        put(cx+x,cy+y,L[Math.max(1,Math.min(6,Math.round(1+lt*5)))]);
      }
    };
    const shadow=(cx,cy,rx,ry)=>{for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if((x*x)/(rx*rx)+(y*y)/(ry*ry)<=1)shade(cx+x,cy+y,.62)};
    const spots=[];
    for(let k=0;k<80;k++){const x=rnd(k,8,4)*(w-14)|0,y=rnd(k,9,4)*(h-16)|0;
      if(!free(x+7,y+10,12)||inRiver(x+7,y+12,9)||y<h*.14||y>h*.8)continue;
      if(spots.some(([a,b])=>Math.abs(a-x)<13&&Math.abs(b-y)<12))continue;spots.push([x,y]);}
    spots.sort((a,b)=>a[1]-b[1]).forEach(([x,y],k)=>{
      const seed=k*1.7,L=LEAVES.green;
      if(k%5===4){shadow(x+8,y+13,6,2);crown(x+7,y+10,4,seed,L);return}
      shadow(x+9,y+18,8,3);
      for(let ty=0;ty<6;ty++){put(x+6,y+12+ty,"#3a2414");put(x+7,y+12+ty,"#6b4227");put(x+8,y+12+ty,"#4e2f1a")}
      crown(x+7,y+7,6,seed,L);crown(x+3,y+9,3,seed+1,L);crown(x+11,y+9,3,seed+2,L);
      if(L===LEAVES.pink)for(let b=0;b<6;b++)put(x+3+rnd(k,b,9)*9,y+3+rnd(k,b,10)*8,"#ffe0f8");
    });
    // cottages in the clearing's style: striped awning roofs, timber frames, plaster, glowing windows, flower boxes
    const house=(x0,y0,R,Rw,Rd,Rwd)=>{
      for(let x=1;x<24;x++)for(let y=19;y<22;y++)shade(x0+x+1,y0+y,.58);
      for(let y=-3;y<6;y++)for(let x=16;x<18;x++)put(x0+x,y0+y,y===-3?"#3a3632":x===16?"#8a8478":"#6a645a"); // chimney
      for(let y=10;y<20;y++)for(let x=3;x<=20;x++){
        let c=x===3||x===20?"#2a1810":x===4||x===19||y===10||y===16?"#6b4427":x>14?"#d2bc92":"#e8d6ae";
        if(y===19)c=x%3?"#8a8478":"#5e5a50";
        put(x0+x,y0+y,c);
      }
      for(const wx of [6,15]){
        for(let y=11;y<16;y++)for(let x=wx-1;x<wx+4;x++)put(x0+x,y0+y,"#2a1810");
        for(let y=12;y<15;y++)for(let x=wx;x<wx+3;x++)put(x0+x,y0+y,x===wx+1||y===13?"#a0581e":"#ffd96a",true);
        for(let x=wx-1;x<wx+4;x++)put(x0+x,y0+16,(x+y0)%2?"#f06ab4":"#4f8a2c");
        light(x0+wx+1,y0+13,10,[.6,.42,.2]);
      }
      for(let y=13;y<19;y++)for(let x=10;x<14;x++){if(y===13&&(x===10||x===13))continue;put(x0+x,y0+y,x===10?"#3a2212":x===13?"#4e2c16":"#7a4a26")}
      put(x0+12,y0+16,"#ffd56b");
      for(let r=0;r<10;r++){const half=2+r*1.05,y=y0+r,lo=Math.ceil(12-half),hi=Math.floor(12+half);
        for(let x=lo;x<=hi;x++){
          if(r===9){put(x0+x,y,"#2a1810");continue}
          if(x===lo||x===hi||r===0){put(x0+x,y,"#1e1010");continue}
          const stripe=Math.floor((x+100)/3)%2,right=x>12+half*.35;
          put(x0+x,y,stripe?(right?Rd:R):(right?Rwd:Rw));
        }}
    };
    const stall=(x0,y0,R,Rw)=>{ // a little market stall with a striped awning and lit goods
      for(let y=0;y<4;y++)for(let x=0;x<14;x++)put(x0+x,y0+y,y===3?"#2a1810":Math.floor(x/2)%2?R:Rw);
      for(let y=4;y<10;y++){put(x0+1,y0+y,"#5a3418");put(x0+12,y0+y,"#5a3418")}
      for(let x=1;x<13;x++){put(x0+x,y0+8,"#8a5a33");put(x0+x,y0+9,"#6b4427")}
      for(let x=2;x<12;x+=2)put(x0+x,y0+7,["#e85a3a","#ffd84a","#9ad65c","#f28ac8","#ffb03a"][x/2%5|0]);
      for(let x=0;x<14;x++)shade(x0+x+1,y0+10,.6);
      put(x0+3,y0+4,"#ffd96a",true);light(x0+3,y0+5,10,[.6,.42,.2]);
    };
    const banner=(x0,y0)=>{
      for(let y=0;y<12;y++)put(x0,y0+y,y===0?"#d9a632":"#4a2e18");
      for(let y=1;y<8;y++)for(let x=1;x<5;x++)put(x0+x,y0+y,y===7&&x%2?"#000000":x===4?"#4a2a6a":"#6a3a8a");
      put(x0+2,y0+3,"#e8c060");put(x0+3,y0+3,"#e8c060");put(x0+2,y0+4,"#e8c060");put(x0+3,y0+5,"#e8c060");
    };
    // the fairy palace at the end of each road: a pearly keep with three towers, glowing arched windows and pennants
    const palace=(cx,base,flag,top)=>{
      const O="#2a1830",LIGHT="#f4ecff",MID="#d4c4f2",SH="#a08cd0",ROOF=["#ffb4e4","#f07ac8","#b8449a"],GOLD="#f2c14e";
      for(let x=-14;x<=14;x++)for(let k=1;k<3;k++)shade(cx+x+1,base+k,.55);
      const wall=(x0,x1,y0,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)put(cx+x,y,x===x0||x===x1||y===y0?O:x<=x0+1?LIGHT:x>=x1-1?SH:MID)};
      const cone=(x,apex,h)=>{for(let k=0;k<h;k++){const half=Math.floor(k*.42)+(k>0?1:0);for(let d=-half;d<=half;d++)put(cx+x+d,apex+k,Math.abs(d)===half?O:d<0?ROOF[0]:d===0?ROOF[1]:ROOF[2])}put(cx+x,apex-1,GOLD);put(cx+x,apex-2,GOLD);put(cx+x+1,apex-2,flag);put(cx+x+2,apex-2,flag);put(cx+x+1,apex-1,flag)};
      const win=(x,y,h)=>{for(let k=0;k<h;k++){put(cx+x,y+k,"#ffd96a",true);put(cx+x+1,y+k,k===0?O:"#ffe9a0",true)}put(cx+x,y-1,O);put(cx+x+1,y-1,O)};
      wall(-13,-8,base-17,base);wall(8,13,base-17,base);wall(-8,8,base-12,base);wall(-3,3,base-21,base-12);
      cone(-10,base-25,9);cone(11,base-25,9);cone(0,base-32,12);
      for(let x=-8;x<=8;x+=2)put(cx+x,base-13,O); // crenellations
      win(-11,base-13,3);win(10,base-13,3);win(-6,base-9,3);win(5,base-9,3);win(-1,base-18,3);
      for(let y=base-5;y<=base;y++)for(let x=-2;x<=2;x++)put(cx+x,y,(y===base-5&&Math.abs(x)===2)?MID:Math.abs(x)===2?O:"#6a3a8a");
      put(cx,base-3,GOLD);
      for(const [dx,dy] of [[-15,-20],[15,-18],[-6,-29],[7,-27],[-16,-6],[16,-4]])put(cx+dx,base+dy,"#fff6c0",true);
      light(cx,base-10,22,[.75,.45,.75]);
      palaceAt[top?1:0]={x:cx*PX,y:(base-14)*PX};
    };
    const village=(top,roofs)=>{
      const [R,Rw,Rd,Rwd]=roofs,cx=Math.round(samples[top?0:samples.length-1].x/PX);
      const fenceY=top?Math.round(samples[0].y/PX)-6:Math.round(samples.at(-1).y/PX)+6;
      for(let x=0;x<w;x++){if(Math.abs(x-cx)<6)continue;put(x,fenceY,"#9a6c40");put(x,fenceY+2,"#6e4a2a");if(x%5===0)for(let d=-1;d<=3;d++)put(x,fenceY+d,d===-1?"#c89a5a":"#4a2e18")}
      lamps.push([cx-8,fenceY+(top?4:-1)],[cx+8,fenceY+(top?4:-1)]);
      const tag=map.querySelector(top?".mm-end-rival":".mm-end-you");tag.style.top=(fenceY*PX-(top?22:-8))+"px";tag.style.bottom="auto";tag.style.left=Math.round((cx+(top?-22:22))*PX)+"px";
      const by=top?2:h-22,sy=top?by+14:by-12;
      if(top){house(1,sy,R,Rw,Rd,Rwd);house(w-25,sy,R,Rw,Rd,Rwd);stall(w-16,sy+21,R,Rw);banner(1,sy+18);palace(cx,fenceY-3,R,top)}
      else{stall(1,sy-12,R,Rw);banner(w-6,sy-14);house(1,sy,R,Rw,Rd,Rwd);house(w-25,sy,R,Rw,Rd,Rwd);palace(cx,fenceY+33,R,top)}
    };
    village(true,["#3e6ec8","#e4ecf8","#2a4c94","#b8c4dc"]);
    village(false,["#c8402e","#f4e6d6","#8e2a1c","#d4bfae"]);
    // lantern posts along the road on alternating sides
    {
      let next=total*.07;
      for(let k=0;k<samples.length;k++){const p=samples[k];if(p.d<next)continue;
        const q=samples[Math.min(samples.length-1,k+4)],tx=q.x-p.x,ty=q.y-p.y,l=Math.hypot(tx,ty)||1,side=lamps.length%2?1:-1;
        const x=Math.round(p.x/PX+(-ty/l)*side*9),y=Math.round(p.y/PX+(tx/l)*side*9);
        if(!inRiver(x,y,8)&&x>2&&x<w-3)lamps.push([x,y]);
        next+=total/9;
      }
    }
    torches=lamps;
    for(const [x,y] of lamps)light(x,y-9,32,[1,.66,.3]);
    // evening light: dusky blue everywhere, warm pools around lanterns and windows, emissive pixels untouched
    const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;if(glowMask[y*w+x])continue;
      let lr=0,lg=0,lb=0;
      for(const [lx,ly,r,c] of lights){const dx=x-lx,dy=(y-ly)*1.15;if(Math.abs(dx)>r||Math.abs(dy)>r)continue;const f=1-Math.hypot(dx,dy)/r;if(f>0){const ff=f*f*.6+f*.4;lr+=c[0]*ff;lg+=c[1]*ff;lb+=c[2]*ff}}
      const jit=(BAYER[y&3][x&3]/16-.5)*.04;
      const kr=.56+Math.min(1,lr*1.05)+jit,kg=.58+Math.min(.95,lg*1.05)+jit,kb=.8+Math.min(.6,lb*.7)+jit;
      buf[i]=Math.min(255,buf[i]*kr+8);buf[i+1]=Math.min(255,buf[i+1]*kg+6);buf[i+2]=Math.min(255,buf[i+2]*kb+22);
    }
    // lantern posts (drawn after the light so they stay crisp): post, arm, a glowing lantern
    for(const [x,y] of lamps){
      for(let d=0;d<10;d++){put(x,y-d,d<2?"#2a1810":"#4a2e18");put(x+1,y-d,"#6b4427")}
      put(x+1,y-10,"#6b4427");put(x+2,y-10,"#4a2e18");put(x+3,y-10,"#4a2e18");
      for(let d=0;d<5;d++)for(let e=0;e<3;e++)put(x+2+e,y-9+d,d===0||d===4?"#2a1810":e===1?"#fff3b0":"#ffc24a",!(d===0||d===4));
      shade(x-1,y+1,.5);shade(x,y+1,.5);shade(x+1,y+1,.5);
    }
    // signposts every 10 stones: a little board with the distance in pixel digits, trimmed in its village's colour
    {
      const DIG={"0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111"};
      for(let v=-WIN;v<=WIN;v+=10){if(!v)continue;
        const k=samples.findIndex(p=>p.d>=(v+WIN)/(2*WIN)*total),p=samples[Math.max(0,k)],q=samples[Math.min(samples.length-1,Math.max(0,k)+4)];
        const tx=q.x-p.x,ty=q.y-p.y,l=Math.hypot(tx,ty)||1,nx=-ty/l,ny=tx/l,side=(v/10)%2?1:-1;
        let x=Math.round(p.x/PX+nx*side*10),y=Math.round(p.y/PX+ny*side*10);
        const label=String(Math.abs(v)),bw=label.length*4+3,trim=v<0?"#d0702a":"#3e6ec8"; // (rival’s side orange, yours blue)
        x=Math.max(1,Math.min(w-bw-1,x-(bw>>1)));
        for(let d=0;d<5;d++){put(x+(bw>>1),y+3+d,"#4a2e18");put(x+(bw>>1)+1,y+3+d,"#6b4427")}
        for(let i2=0;i2<bw;i2++)shade(x+i2+1,y+8,.55);
        for(let yy=-6;yy<3;yy++)for(let xx=0;xx<bw;xx++){
          const edge=yy===-6||yy===2||xx===0||xx===bw-1;
          put(x+xx,y+yy,edge?(yy===2?"#2a1810":trim):yy===-5?"#e8c48a":"#c89a5a");
        }
        [...label].forEach((ch,n)=>{const bits=DIG[ch];for(let b=0;b<15;b++)if(bits[b]==="1")put(x+2+n*4+b%3,y-4+Math.floor(b/3),"#2a1408")});
      }
    }
    // stepping stones: 101 crisp pebbles; warm where a lantern reaches, cool in the dusk
    for(let v=-WIN;v<=WIN;v++){
      const [sx,sy]=at(v),x=Math.round(sx/PX),y=Math.round(sy/PX);
      const STONE=v===0?[".ooo.","oYYyo","oYyyo",".ooo."]:v%5===0?[".ooo.","oLLmo","oLmmo",".ooo."]:[".oo.","oLmo",".oo."];
      const lit=lamps.some(([tx,ty])=>Math.hypot(tx-x,ty-y)<17);
      const pal=lit?{o:"#2a1c10",L:v%25===0?"#ffe6b8":"#f0cf9c",m:"#a8805a",Y:"#ffe08a",y:"#d39c2c"}:{o:"#1e1a24",L:v%25===0?"#d0c8dc":"#aca6bc",m:"#6e6a80",Y:"#ffe08a",y:"#c08a2a"};
      const sw=STONE[0].length,sh=STONE.length;
      sprite(STONE,pal,x-(sw>>1),y-(sh>>1));
    }
    g.putImageData(im,0,0);
  }
  // the living layer: a few slow river glints, fireflies drifting, lanterns breathing
  let sparkle=0;
  const flies=[...Array(14)].map((_,k)=>({x:rnd(k,1,20),y:rnd(k,2,20),p:rnd(k,3,20)*6.28}));
  function paintWater(){
    water.width=w;water.height=h;const g=water.getContext("2d");g.clearRect(0,0,w,h);sparkle++;
    for(let x=0;x<w;x++){const t=bank(x,-1),b=bank(x,1);
      for(let y=Math.ceil(t)+1;y<b-1;y++){const n=rnd(x,y,Math.floor(sparkle/6)%5);
        if(n>.996){g.fillStyle="#d8c49c55";g.fillRect(x,y,1,1)}else if(n>.989){g.fillStyle="#7fa0d444";g.fillRect(x,y,2,1)}}}
    for(const f of flies){
      const tt=sparkle*.05+f.p,x=(f.x*w+Math.sin(tt)*6)|0,y=(f.y*h+Math.cos(tt*.7)*5)|0,on=Math.sin(tt*2.3)>-.2;
      if(!on)continue;g.fillStyle="#fff6a088";g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);g.fillStyle="#fffbd0";g.fillRect(x,y,1,1);
    }
    for(const [x,y] of torches){if(rnd(x,y,sparkle%4)>.6){g.fillStyle="#fff8d0";g.fillRect(x+3,y-8,1,2)}}
  }
  // the fairy: pink hair, teal dress, a twinkling wand, and fluttering glassy wings drawn behind her
  const FAIRY={"front": ["......oooo........", "....ookhhkoo......", "...okhHHhhhko.....", "..okhHhhhhhhko....", "..khHhhhhhhhhk....", ".okhhssssssshko...", ".okhsesssssesko...", ".okhsEssssEsskho..", ".kh.sbsssssbs.hk..", ".kh..sssmsss..hk..", ".hk...osssso..kh..", "..h...oDLLDo...h..", "......oDLLDo......", ".....oDdLddDo..g..", "....osDddddDso.w..", "...os.DdddddD.sw..", "....oDdddddddDow..", "...oDdLdddLdddDo..", "..oDddddddddddddo.", "..oDdLddLddLddLDo.", "...ooooooooooooo..", "......os...so.....", "......oS...So.....", "......oo...oo....."], "back": ["......oooo........", "....ookhhkoo......", "...okhHHhhhko.....", "..okhHhhhhhhko....", "..khHhhhhhhhhk....", ".okhhhhhhhhhhko...", ".okhhhhhhhhhhko...", ".okhhkhhhhkhhkho..", ".kh.hhhhhhhhh.hk..", ".kh..hhhhhhh..hk..", ".hk...osssso..kh..", "..h...oDLLDo...h..", "......oDLLDo......", ".....oDdLddDo..g..", "....osDddddDso.w..", "...os.DdddddD.sw..", "....oDdddddddDow..", "...oDdLdddLdddDo..", "..oDddddddddddddo.", "..oDdLddLddLddLDo.", "...ooooooooooooo..", "......os...so.....", "......oS...So.....", "......oo...oo....."], "wing": ["..oooo..........oooo..", ".oWWWWo........oWWWWo.", "oWwwwWWo......oWWwwwWo", "oWwvwwWWo....oWWwwvwWo", "oWwwvwwWWo..oWWwwvwwWo", ".oWwwwwWWo..oWWwwwwWo.", "..oWWWWWWo..oWWWWWWo..", "...ooWWWo....oWWWoo...", "...oWwwWo....oWwwWo...", "..oWwvwWo....oWwvwWo..", "..oWwwWo......oWwwWo..", "...oooo........oooo..."]};
  const pal={"o": "#2a1530", "k": "#b04c8e", "h": "#f39ad4", "H": "#ffd6ee", "s": "#ffdcc4", "S": "#e8a888", "e": "#2a1530", "E": "#7a4ad0", "b": "#ff8fb0", "m": "#c8506a", "D": "#1d8a86", "d": "#36c2b4", "L": "#a6f2e2", "g": "#fff6a0", "w": "#f4e0b0"},wpal={"o": "#7fd8f0", "W": "#c8f2ff", "w": "#ecfbff", "v": "#9fe0f8"};
  const art=(rows,p=pal)=>{
    const c=document.createElement("canvas");c.width=Math.max(...rows.map(r=>r.length));c.height=rows.length;
    const g=c.getContext("2d");rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(p[ch]){g.fillStyle=p[ch];g.fillRect(x,y,1,1)}}));
    return c.toDataURL();
  };
  const SPR={front:art(FAIRY.front),back:art(FAIRY.back)};SPR.side=SPR.front;
  torchImg.src=art(FAIRY.wing,wpal);
  const flicker=()=>{};
  let shown=0,hopping=false,airborne=false,stones=[],backUntil=0;
  function layStones(){
    stones.forEach(s=>s.remove());stones=[];
    for(let v=-WIN;v<=WIN;v++){const [x,y]=at(v),stone=node("i","mm-stone");stone.dataset.v=v;stone.style.left=x+"px";stone.style.top=y+"px";map.insertBefore(stone,gob);stones.push(stone)}
  }
  const badge=el("boardReadout");
  // once she lands at a castle (and stays there), she stands on the palace itself, glowing, and the badge shows the bonus
  const parkedSide=()=>!hopping&&S.castleEndgame&&S.landing&&lockedCastle()&&S.fairyLocked!=null?S.fairyLocked:null;
  const badgeAt=v=>{const side=parkedSide(),k=+badge.dataset.k||3,[x,y]=side!=null?[palaceAt[side].x,palaceAt[side].y]:at(v),bw=badge.width*k,bh=badge.height*k;badge.style.left=Math.max(6,Math.min(W-bw-6,x-bw/2))+"px";badge.style.top=(side===1?y+22:Math.max(6,y-62-bh))+"px"};
  const place=v=>{
    const side=parkedSide();
    if(side!=null){if(!gob.classList.contains("landed")){gob.classList.add("landed");void gob.offsetWidth}gob.style.left=palaceAt[side].x+"px";gob.style.top=palaceAt[side].y+"px";badgeAt(v);return}
    gob.classList.remove("landed");
    const [x,y]=at(v);gob.style.left=x+"px";gob.style.top=y+"px";badgeAt(v)};
  function watching(){
    if(S.phase==="Toast"&&S.countOwner!=null)return S.countOwner;
    if(S.phase==="Pegging")return S.turn;
    if(typeof decision!=="undefined"&&decision&&!decision.watch)return 0;
    return S.turn??0;
  }
  function face(){
    const who=watching(),[x,y]=at(shown);
    map.dataset.watching=who?"rival":"you";
    // she faces the screen; she only turns her back while heading toward the rival's palace
    const view=Date.now()<backUntil?"back":"front";
    img.src=SPR[view];gobBody.style.scale="1 1";gobBody.dataset.view=view;
  }
  let timer=0;
  function build(){
    layout();if(!total)return;paintScene();paintWater();layStones();if(!hopping)place(shown);face();
    clearInterval(timer);if(!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)timer=setInterval(()=>{paintWater();flicker()},280);
  }
  build();
  if(typeof ResizeObserver!=="undefined"){let last="";new ResizeObserver(()=>{const r=map.getBoundingClientRect(),k=Math.round(r.width)+"x"+Math.round(r.height);if(k!==last){last=k;build()}}).observe(map)}
  // fairies who have reached a palace live there, hovering beside it
  function paintResidents(){
    for(const side of [0,1]){
      while(residents[side].length<homeShown[side]){const r=document.createElement("img");r.className="mm-resident";r.alt="";r.src=SPR.front;map.insertBefore(r,gob);residents[side].push(r)}
      while(residents[side].length>homeShown[side])residents[side].pop().remove();
      residents[side].forEach((r,k)=>{const p=palaceAt[side];r.style.left=(p.x+(k?18:-18))+"px";r.style.top=(p.y-(k?6:2))+"px";r.style.animationDelay=(-k*.7-side*.3)+"s"});
    }
  }
  function paint(){if(!total)return;if(!hopping)place(shown);face();paintResidents()}
  // she flies to her village's palace and stays; a new fairy appears on the middle stone
  async function homecoming(side){
    const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,[x0,y0]=at(shown),p=palaceAt[side];
    if(side===1){backUntil=Date.now()+1150;face()}
    if(!reduce&&gob.animate)await gob.animate([{translate:"0 0",scale:"1",opacity:1},{translate:(p.x-x0)*.5+"px "+((p.y-y0)*.5-30)+"px",scale:"1.15",opacity:1,offset:.5},{translate:(p.x-x0)+"px "+(p.y-y0)+"px",scale:".5",opacity:.2}],{duration:1100,easing:"ease-in-out"}).finished.catch(()=>{});
    homeShown[side]=S.fairies[side];paintResidents();
    const r=residents[side].at(-1);r?.animate?.([{scale:"0",filter:"brightness(3)"},{scale:"1.4",filter:"brightness(2)",offset:.5},{scale:"1",filter:"none"}],{duration:700,easing:"ease-out"});
    playSound("full");
    shown=0;place(0);face();score(0);
    if(!reduce&&gob.animate)await gob.animate([{scale:"0",opacity:0},{scale:"1.25",opacity:1,offset:.6},{scale:"1",opacity:1}],{duration:650,easing:"ease-out"}).finished.catch(()=>{});
  }
  async function settle(to,player){
    if(shown===to){paint();return}
    const clamp=v=>Math.max(-WIN,Math.min(WIN,v));
    const from=clamp(shown),dest=clamp(to);
    if(dest<from){backUntil=Date.now()+650/speed();setTimeout(face,680/speed())}
    if(from!==dest&&!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches){
      const duration=S.phase==="Toast"?100:Math.min(900,260+Math.abs(dest-from)*50); // Toast scoring: a quick 0.1s hop
      let elapsed=0,last=performance.now();
      hopping=true;face();
      await new Promise(resolve=>{
        function move(now){
          elapsed+=(now-last)*speed();last=now;
          const t=Math.min(1,elapsed/duration);
          place(from+(dest-from)*t);
          if(t<1)requestAnimationFrame(move);else resolve();
        }
        requestAnimationFrame(move);
      });
      hopping=false;
    }
    shown=to;place(to);face();score(to);
    const stone=stones[to+WIN];if(stone){stone.classList.remove("lit");void stone.offsetWidth;stone.classList.add("lit")}
    emote.className="mm-emote "+(player?"rival":"you");void emote.offsetWidth;emote.classList.add("show");
  }
  // The score badge: a 3×5 pixel font on a dark plate that travels beside the goblin.
  const FONT={"0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001111",
    "+":"000010111010000","-":"000000111000000"," ":"000000000000000","Y":"101101010010010","O":"111101101101111","U":"101101101101111","R":"110101110101101","I":"111010010010111","V":"101101101101010","A":"010101111101101","L":"100100100100111","E":"111100110100111","N":"101111111101101","T":"111010010010010","D":"110101101101110"};
  Object.assign(FONT,{"B":"110101110101110","S":"011100010001110","◆":"000111111010000"}); // ◆ is the 💎, drawn in cyan
  function score(v){
    const side=parkedSide(),text=side!=null?(castleAward?castleAward+"◆ BONUS":"LANDED"):v===0?"TIED":leadShort(v).toUpperCase(),cw=text.length*4+3,ch=9;
    badge.width=cw;badge.height=ch;const g=badge.getContext("2d");
    const col=side!=null?(side?"#ffb877":"#a8cfff"):v>0?"#a8cfff":v<0?"#ffb877":"#f3e6c8"; // (blue is you, orange your rival)
    if(side!=null)v=side?-1:1; // the plate takes the lander's color
    g.fillStyle="#1a0f08";g.fillRect(1,0,cw-2,ch);g.fillRect(0,1,cw,ch-2);
    g.fillStyle=v>0?"#2a3f6a":v<0?"#6a4014":"#4a3a2a";g.fillRect(1,1,cw-2,ch-2);
    g.fillStyle="#1a0f08";g.fillRect(2,2,cw-4,ch-4);
    g.fillStyle=col;
    [...text].forEach((c,k)=>{const bits=FONT[c]||FONT[" "];g.fillStyle=c==="◆"?"#8fe3ff":col;for(let i=0;i<15;i++)if(bits[i]==="1")g.fillRect(2+k*4+i%3,2+Math.floor(i/3),1,1)});
    const k=Math.max(2,Math.min(3,Math.floor((W-12)/cw)));badge.dataset.k=k;badge.style.width=cw*k+"px";badge.style.height=ch*k+"px";badgeAt(v);
  }
  // Where score sparks should fly: the goblin's middle, in viewport coordinates.
  function target(){const r=img.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}
  return {paint,settle,target,score,homecoming,fairySrc:()=>SPR.front,sync(v){shown=v;homeShown[0]=S.fairies[0];homeShown[1]=S.fairies[1];if(S.over&&S.phase==="Game over"&&Math.max(...S.fairies)>=(S.fairiesToWin??2))homeShown[S.fairies[0]>S.fairies[1]?0:1]--; /* the winning fairy is the one on the road, at the palace */paint()}};
})();
const leadText=v=>v===0?"Even":(v>0?"You lead by ":"Rival leads by ")+Math.abs(v);
const leadShort=v=>v===0?"Even":(v>0?"You +":"Rival +")+Math.abs(v);
function paintBoard(){
  if(S.castleEndgame&&S.landing){
    for(const i of [0,1]){
      const teller=document.querySelector(i?".performer-rival":".performer-you");
      let badge=teller.querySelector(".teller-score");
      const still=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if(!badge){
        badge=node("span","teller-score");teller.append(badge);
        // sudden death begins: the counter launches up out of the storyteller and settles beside them
        if(!still)badge.animate([{transform:"translate(-70%,60%) scale(.2)",opacity:0},{transform:"translate(0,-28%) scale(1.3)",opacity:1,offset:.6},{transform:"none"}],{duration:760,easing:"cubic-bezier(.2,.8,.3,1.2)",delay:i*140,fill:"backwards"});
      }
      const points=currentScore(i),previous=badge.dataset.points;
      if(previous!==String(points)){
        badge.dataset.points=points;
        badge.textContent=(i?"Rival ":"You ")+points+"💎";
        if(previous!=null&&!still)
          badge.animate([{transform:"translateY(-5px) scale(1.18)"},{transform:"none"}],{duration:S.phase==="Toast"?100:420});
      }
    }
  }
  if(S.raceTo){Adventure.paint();return}
  const board=el("minimap");
  board.dataset.leader=boardShown>0?"you":boardShown<0?"rival":"even";
  Minimap.score(boardShown);
  board.setAttribute("aria-label","Score: "+leadText(boardShown)+". "+(S.castleEndgame?(S.landEnshrine?"A castle landing gives that storyteller a free enshrine phase: they may enshrine any stashed cards their myth has room for, paying nothing. ":"A castle landing earns "+castleAward+" points. ")+(S.fairyRace?"Every monomyth (a myth with all four suits) "+(S.monoAtEnd?"adds 25 to the final score; it never moves the fairy.":"earns 25 and moves the fairy.")+" Only the castle starts the Faerie Finale: "+(suddenTales()===1?"one more tale.":"two more tales."):(freeFairy()?"Every monomyth (a myth with all four suits) earns 50.":"The first monomyth (a myth with all four suits) earns 50.")+" Either starts two more tales."):S.twoFairies?"Reach "+WIN+" to win a fairy; the first to "+(S.fairiesToWin===1?"one fairy":"two fairies")+" wins. Fairies: you "+S.fairies[0]+", rival "+S.fairies[1]+".":"The first to lead by "+WIN+" wins.")+"");
  Minimap.paint();
}
function syncBoard(){S.fairyQueue.length=0;if(boardShown!==S.lead){boardBack=boardShown;boardShown=S.lead}Minimap.sync(S.lead);paintBoard()}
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
  el("forecast").textContent=card?.dataset.preview||"";
}
for(const event of ["pointerover","focusin"])document.addEventListener(event,e=>previewCard(e.target));
for(const event of ["pointerout","focusout"])document.addEventListener(event,e=>previewCard(e.relatedTarget));
const liftable=".hand-slot,.stash-rack .card";
document.addEventListener("pointerover",e=>{
  const slot=e.target.closest?.(liftable);
  if(slot&&!slot.closest(".rival-rack,.rival-shrine")&&(slot.matches(".card:enabled")||slot.querySelector(".card:enabled"))&&slot!==e.relatedTarget?.closest?.(liftable)&&!slot.matches(".ineligible")&&!slot.querySelector(".ineligible"))playSound("lift");
});
// The Faerie Finale's fairies: each glides along a rounded path that hugs the edge of the table, on a gentle wave
// in and out from the edge, leaning softly the way she flies. Each has her own speed, direction and rhythm.
function flyFinaleFairies(fx){
  if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
  // speed in px per second; the wave's length and depth in px
  const kinds=[{speed:95,dir:1,wavelength:340,depth:30,phase:0},{speed:78,dir:-1,wavelength:420,depth:24,phase:900},{speed:112,dir:1,wavelength:300,depth:34,phase:1800},{speed:70,dir:-1,wavelength:380,depth:26,phase:2700}];
  const fairies=[...fx.querySelectorAll(".final-fairy")].map((el,k)=>({el,...kinds[k%kinds.length],last:null,tilt:0}));
  // a point (and its outward direction) at distance d along a rounded rectangle, evenly paced
  function along(d,L,T,Rt,B,r){
    const w=Rt-L-2*r,h=B-T-2*r,q=Math.PI*r/2,P=2*w+2*h+4*q;d=((d%P)+P)%P;
    const segs=[[w,u=>[L+r+u,T,0,-1]],[q,u=>{const a=-Math.PI/2+u/r;return [Rt-r+r*Math.cos(a),T+r+r*Math.sin(a),Math.cos(a),Math.sin(a)]}],
      [h,u=>[Rt,T+r+u,1,0]],[q,u=>{const a=u/r;return [Rt-r+r*Math.cos(a),B-r+r*Math.sin(a),Math.cos(a),Math.sin(a)]}],
      [w,u=>[Rt-r-u,B,0,1]],[q,u=>{const a=Math.PI/2+u/r;return [L+r+r*Math.cos(a),B-r+r*Math.sin(a),Math.cos(a),Math.sin(a)]}],
      [h,u=>[L,B-r-u,-1,0]],[q,u=>{const a=Math.PI+u/r;return [L+r+r*Math.cos(a),T+r+r*Math.sin(a),Math.cos(a),Math.sin(a)]}]];
    for(const [n,f] of segs){if(d<=n)return f(d);d-=n}
    return segs[0][1](0);
  }
  const t0=performance.now();
  (function frame(now){
    if(!fx.isConnected)return;
    requestAnimationFrame(frame);
    if(!el("arena").classList.contains("final-tale"))return;
    const W=fx.clientWidth,H=fx.clientHeight,t=(now-t0)/1000;if(!W||!H)return;
    const r=Math.min(140,W/4,H/4);
    for(const f of fairies){
      const d=f.phase+f.dir*f.speed*t;
      const [px,py,nx,ny]=along(d,38,44,W-38,H-44,r);
      // a smooth wave in from the edge and back out as she travels, plus a slow breathing drift
      const wave=f.depth*(1+Math.sin(2*Math.PI*d/f.wavelength))/2+10*(1+Math.sin(.4*t+f.phase))/2;
      const x=px-nx*wave,y=py-ny*wave;
      // she leans a little toward where she is going, eased so it never snaps
      const want=f.last?Math.max(-12,Math.min(12,(x-f.last[0])*4)):0;f.tilt+=(want-f.tilt)*.05;f.last=[x,y];
      f.el.style.transform="translate("+(x-15)+"px,"+(y-20)+"px) rotate("+f.tilt.toFixed(1)+"deg)";
    }
  })(t0);
}
function renderTable(){
  el("arena").classList.toggle("toasting",["Toast","Round end","Game over"].includes(S.phase));
  const lastOne=(S.final||S.lastTale!=null&&S.round>=S.lastTale)&&S.phase!=="Game over";
  const sudden=S.castleEndgame&&S.landing&&S.phase!=="Game over";
  const remaining=S.lastTale-S.round;
  el("roundtag").textContent=sudden?"Faerie Finale · "+(remaining===2?"Two tales to follow":remaining===1?"Tale 1 of 2":"Final tale"):(lastOne?"Final tale · ":"Tale ")+String(S.round).padStart(2,"0");
  el("roundtag").classList.toggle("final",!!sudden||lastOne);
  {const A=el("arena");A.classList.toggle("final-tale",!!sudden||lastOne);
  if((sudden||lastOne)&&!S.raceTo&&!A.querySelector(".sudden-fx")){const fx=node("div","sudden-fx");fx.setAttribute("aria-hidden","true");fx.append(node("i","sudden-embers"),node("i","sudden-embers e2"));
    // the fairy final: a few fairies loop around the edge of the table
    for(let k=0;k<4;k++){const f=node("span","final-fairy f"+k),bob=node("span","final-fairy-bob"),wings=document.createElement("img"),body=document.createElement("img");
      wings.className="final-fairy-wings";wings.alt="";wings.src=document.querySelector("#minimap .mm-torch")?.src||"";body.alt="";body.src=Minimap.fairySrc();bob.append(wings,body);f.append(bob);fx.append(f)}
    A.append(fx);flyFinaleFairies(fx)}}
  const backs=el("backs");backs.replaceChildren();
  let rivalCount=S.p[1].hand.length;
  // while the rival counts their hand, it is laid face up at the top, where their hand lives
  const rivalShowing=S.phase==="Toast"&&S.countOwner===1&&!S.countCrib;
  // the rival's hand is never shown face up: while they toast it, the hand row is simply hidden (their combos show in the Toast)
  backs.classList.remove("face-up");
  el("arena").classList.toggle("rival-counting",rivalShowing);
  backs.closest(".rival")?.classList.toggle("toasting",rivalShowing);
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
  const pot=el("tributePot");
  // the rival's Tribute sits beside the rival's hand; yours stays by the fire
  // the Tribute is a jewelled golden grail, its cards sticking out, set beside the storyteller it belongs to
  // the grail has its own layer (so the Toast panel never hides it) and follows the dealer about; see placePot
  const arenaEl=el("arena");if(pot.parentElement!==arenaEl)arenaEl.append(pot);
  pot.setAttribute("aria-label",own(S.dealer)+" Tribute, "+S.crib.length+" cards");pot.title=own(S.dealer)+" Tribute";
  const fan=node("div","grail-cards");
  if(!arena.classList.contains("tribute-toast"))S.crib.forEach((c,k)=>{const b=node("i","back");b.style.setProperty("--k",k-(S.crib.length-1)/2);fan.append(b)});
  pot.replaceChildren(fan);pot.insertAdjacentHTML("beforeend",GRAIL);
  document.querySelector(".hand-dock").style.setProperty("--hand-half",(el("hand").offsetWidth/2||300)+"px");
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
  handEl.classList.toggle("long-hand",hand.length>7);handEl.style.setProperty("--n",hand.length); // (before the cards are measured below)
  // Remember where each card sat, so cards set aside for the Tribute glide to their new place (FLIP).
  const before=new Map([...handEl.children].map(s=>[s.dataset.card,s.getBoundingClientRect().left]));
  let firstAside=true;
  const slots=sortedCards(hand).map(c=>{
    const slot=node("div","hand-slot");slot.dataset.card=c;
    const card=face(c,options.find(o=>o.c===c&&o.zone==="hand"),!decision?.peg);
    slot.append(card);
    slot.onclick=e=>{if(e.target===slot&&!card.disabled)card.click()};
    return slot;
  });
  // Cards chosen for the Tribute leave the hand: they move to its right end, past a clear gap.
  for(const slot of slots)if(slot.querySelector(".tribute-choice")){slot.classList.add("set-aside");if(firstAside){slot.classList.add("first-aside");firstAside=false}}
  handEl.replaceChildren(...slots.filter(s=>!s.classList.contains("set-aside")),...slots.filter(s=>s.classList.contains("set-aside")));
  if(!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)for(const slot of slots){
    const was=before.get(slot.dataset.card);if(was==null||!slot.animate)continue;
    const dx=was-slot.getBoundingClientRect().left;
    if(Math.abs(dx)>1)slot.animate([{translate:dx+"px 0"},{translate:"0 0"}],{duration:280,easing:"cubic-bezier(.3,.7,.3,1)"});
  }
  paintBoard();
  updateAside();
  renderCenter(options);
  el("phase").textContent=S.phase==="Deal"?"The deal":S.phase;
  const toastHead=S.phase==="Toast"&&S.countOwner!=null?own(S.countOwner)+(S.countCrib?" Tribute Toast":" Toast"):null;
  el("prompt").textContent=toastHead||(decision?.title==="Choose your discards"?own(S.dealer)+" Tribute":decision?.title||(S.phase==="Game over"?S.log.at(-1):""));
  actionsBoxIdle(!decision&&S.phase!=="Game over");
  el("help").textContent=decision?.help||(S.phase==="Game over"?(Math.abs(S.lead)===WIN?"The marker reached the end of the board.":"Final scores include both storytellers’ Boons."):"");
  const actions=el("actions");actions.replaceChildren();
  actions.closest(".actionbox")?.classList.toggle("go-only",!!decision?.goOnly&&!decision.watch);
  const stashAsk=decision?.title==="Add card from stash?"&&!decision.watch;
  actions.closest(".actionbox")?.classList.toggle("pegging",S.phase==="Pegging"&&!stashAsk); // the stash question keeps its header
  actions.closest(".actionbox")?.classList.toggle("stash-ask",stashAsk);
  el("arena").classList.toggle("stash-ask",stashAsk); // the playable stash cards wiggle
  if(S.phase==="Game over")return;
  if(!decision||decision.watch)return;
  for(const o of options){
    // (a card already out of the hand, like one being trimmed, is offered as a button)
    if(o.g||o.scoreFor!=null||o.c!=null&&!(o.zone==="hand"&&!hand.includes(o.c)))continue;
    if(o.zone==="hand"&&hand.includes(o.c))continue;
    if(o.zone==="stash"&&decision.peg)continue;
    const b=act(o.label,()=>pick(o),o.g?"combo":(o.id==="all"||o.id==="next"||o.id==="score"?"primary":o.id==="build"?"enshrine-btn":""));
    if(o.id==="build"){b.textContent="";b.append(node("span","enshrine-label","✦ "+o.label+" ✦"))} // the glorious one
    if(o.id==="end"&&(o.label==="No thanks"||!options.some(x=>x.source||x.adjust!=null||x.id==="blind")))b.classList.add("primary","suggested");
    if(o.source && o.v!=null)b.dataset.pegValue=o.v;
    if(o.disabled){b.disabled=true;b.classList.add("too-costly")} // (no debt) a stash you can't afford yet
    {const ability=o.ability??(decision.ability!=null&&o.id!==false?decision.ability:null);
     if(ability!=null&&suit(ability)===0){b.classList.add("hearth-btn");b.prepend(suitIcon(0))}}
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
// after a hand card, your stash cards glow: tap one to keep boasting, or anywhere else to finish
function finishBoast(){const o=decision&&!decision.watch&&decision.peg&&decision.options.find(x=>x.label==="No thanks");if(o){pick(o);return true}return false}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&finishBoast())e.preventDefault()});
const stampedOnce=new WeakSet(); // Toast combos whose Scored/Stashed stamp has already landed
// the Toast always shows every combo still on the table, even between choices
let lastToast=null;
const liveDecision=()=>decision;
function renderCenter(options){
  if(S.phase!=="Toast"||S.countOwner==null)lastToast=null;
  else if(liveDecision()?.count)lastToast={owner:S.countOwner,crib:S.countCrib,options:liveDecision().options};
  const held=!liveDecision()&&lastToast&&lastToast.owner===S.countOwner&&lastToast.crib===S.countCrib;
  if(held)options=lastToast.options;
  const decision=held?{options,count:true,watch:true,title:""}:liveDecision();
  const stage=el("cardStage"),groups=options.filter(o=>o.g);
  const onTable=decision?.shrine||decision?.count||decision?.combo;
  const asking=decision?.why!=null&&!decision.watch;
  const owner=decision?.watch?1:0;
  const source=decision?.shrine?(owner?"#rivalStash":"#stash"):"#hand";
  const origins=new Map(Array.from(document.querySelectorAll(source+" .card"),b=>[Number(b.dataset.card),b.getBoundingClientRect()]));
  // the prophecy flies in from the cart to every combo that uses it
  // the rival's cards come down from their hand at the top; Tribute cards come out of the grail
  if(S.phase==="Toast"&&S.countOwner!=null){
    origins.clear();
    if(S.countCrib){const g=el("tributePot").getBoundingClientRect();if(g.width)for(const c of S.countCards)origins.set(c,g)}
    else if(S.countOwner===1)for(const b of document.querySelectorAll("#backs .card"))origins.set(Number(b.dataset.card),b.getBoundingClientRect());
    else for(const b of document.querySelectorAll("#hand .card"))origins.set(Number(b.dataset.card),b.getBoundingClientRect());
  }
  const cut=document.querySelector("#cutCard .card");if(cut&&S.prophecy!=null&&!origins.has(S.prophecy))origins.set(S.prophecy,cut.getBoundingClientRect());
  const alreadyShown=new Set(Array.from(stage.querySelectorAll(".card"),b=>Number(b.dataset.card)));
  const cardsFor=(parent,ids,choice)=>{
    for(const c of ids){
      const o=typeof choice==="function"?choice(c):choice;
      const card=face(c,decision?.watch?null:o,true);
      if(decision?.combo&&o&&!decision.watch)card.append(node("strong","stash-choice","Stash ("+(o.cost??decision.combo.pts)+"💎)"));
      // say why a combo card can't be stashed: the seer guards the prophecy; reserved cards are already in the stash
      if(S.phase==="Toast"&&c===S.prophecy){
        card.classList.add("guarded");card.append(node("strong","card-tag","Prophecy"));
        const guard=document.createElement("img");guard.className="seer-guard";guard.alt="The seer guards the prophecy";guard.src=document.querySelector(".oracle-sprite").src;card.append(guard);
      }else if(S.phase==="Toast"&&S.marked.includes(c))card.append(node("strong","card-tag",S.countOwner?"In their stash":"In your stash"));
      parent.append(card);
    }
  };
  // remember where each Toast combo was, so moves and the panel's size change can glide (FLIP)
  const prevGroups=new Map(Array.from(stage.querySelectorAll(".toast-group[data-key]"),x=>[x.dataset.key,x.getBoundingClientRect()]));
  const prevStageH=stage.getBoundingClientRect().height;
  stage.replaceChildren();
  const toastList=S.phase==="Toast"&&S.countOwner!=null&&S.toastAll?.length?S.toastAll:null;
  if((groups.length||toastList)&&!decision?.room){
    // combos still to decide come first; handled ones shrink and settle at the bottom, in the order they were handled
    const all=toastList||groups.map(o=>o.g),handled=[...(S.toastDone?.keys()||[])].filter(g=>all.includes(g));
    const keyOf=g=>g.label+":"+g.ids.join("-");
    for(const g of [...all.filter(g=>!S.toastDone?.has(g)),...handled]){
      const done=S.toastDone?.get(g);
      if(done&&g===handled[0]&&handled.length<all.length)stage.append(node("div","toast-break"));
      if(done){
        // already handled: it stays where it was, stamped with what happened
        const group=node("div","toast-group done done-"+done.toLowerCase()),row=node("div","table-cards");group.dataset.key=keyOf(g);
        group.append(node("strong","",g.label+" "+g.pts+"💎"),row);cardsFor(row,g.ids,null);
        const stamp=node("span","done-stamp",done);if(!stampedOnce.has(g)){stamp.classList.add("fresh");stampedOnce.add(g)}
        group.append(stamp);stage.append(group);continue;
      }
      const o=groups.find(x=>x.g===g);if(!o)continue;
      const group=node("div","toast-group"),row=node("div","table-cards");group.dataset.key=keyOf(g);
      group.append(node("strong","",o.g.label+" "+o.g.pts+"💎"),row);
      const stashable=!decision?.watch&&(!S.countCrib||S.round>=S.tributeStashFromRound);
      cardsFor(row,o.g.ids,c=>stashable&&o.eligible.includes(c)&&canSpend(0,stashCost(c,o.g))?{...o,stashCard:c,cost:stashCost(c,o.g)}:null);
      for(const card of row.querySelectorAll(".card")){const c=Number(card.dataset.card);if(stashable&&o.eligible.includes(c)){card.classList.add("stashable");card.append(node("strong","stash-choice","Stash ("+stashCost(c,o.g)+"💎)"));if(!canSpend(0,stashCost(c,o.g))){card.classList.add("too-costly");card.title="Stashing this costs "+stashCost(c,o.g)+"💎: more than you have"}}}
      if(decision&&!decision.watch){
        const direct=options.find(option=>option.scoreFor===o.id);
        group.append(act(direct.label,()=>pick(direct),"primary"));
      }
      stage.append(group);
    }
    if(!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches){
      for(const el2 of stage.querySelectorAll(".toast-group[data-key]")){
        const was=prevGroups.get(el2.dataset.key);if(!was)continue;
        const now=el2.getBoundingClientRect();if(!now.width)continue;
        const dx=was.left-now.left,dy=was.top-now.top,k=was.width/now.width;
        if(Math.abs(dx)>1||Math.abs(dy)>1||Math.abs(k-1)>.02)el2.animate([{transformOrigin:"0 0",transform:"translate("+dx+"px,"+dy+"px) scale("+k+")"},{transformOrigin:"0 0",transform:"none"}],{duration:380,easing:"cubic-bezier(.3,.8,.3,1)"});
      }
      const newH=stage.getBoundingClientRect().height;
      if(prevStageH>0&&Math.abs(newH-prevStageH)>2)stage.animate([{height:prevStageH+"px"},{height:newH+"px"}],{duration:380,easing:"cubic-bezier(.3,.8,.3,1)"});
    }
  }else if(decision?.shrine){
    // enshrining: a little ceremony. The chosen card stands apart on a glowing altar ("Pay for myth", with what's left to pay);
    // the payment cards and the confirm button sit together right beside it
    const target=decision.target,need=decision.n||1,left=need-selected.length;
    const panel=node("div","offering-panel"+(stage.dataset.offering?" steady":""));
    panel.append(node("h3","offering-title",decision.free?"Free enshrine":target!=null?"Enshrine "+cardName(target):"Enshrine"));
    if(!decision.watch)panel.append(node("p","offering-help",decision.free?"Your fairy reached the castle! Tap stashed cards to enshrine them for free, as many as your myth has room for. Press Done when you’re finished.":target!=null
      ?(need===1?"Tap one stash card to pay. It is discarded, and "+cardName(target)+" joins your myth."
        :"Tap "+need+" stash cards to pay (tap again to put one back), then press Pay for myth. Paid cards are discarded, and "+cardName(target)+" joins your myth.")
      :"Choose a stashed card to add to your myth. Its price is its Enshrine number: discard that many of your other stashed cards to pay."));
    // (choosing which card) what a myth is for, and where yours stands
    if(!decision.watch&&target==null&&!decision.free){
      const story=S.p[owner].story,have=suitOrder.filter(s=>story.some(c=>suit(c)===s)),missing=4-have.length;
      const info=node("div","offering-info");
      info.append(node("p","","Your myth holds one card of each suit, for the rest of the game. Enshrined Hearth and Abyss powers work for you every tale, a Quest scores whenever you gather its ranks, and Boons pay at the end. Fill all four suits for the Monomyth bonus: +25💎 at the end."));
      const status=node("p","offering-status");status.append(node("span","myth-label","Your myth:"));
      for(const s of suitOrder){const tag=node("span","myth-suit"+(have.includes(s)?" have":""));tag.append(suitIcon(s),document.createTextNode(suits[s]+(have.includes(s)?" ✓":"")));status.append(tag)}
      status.append(node("span","myth-left",missing?missing+" more for the Monomyth":"Monomyth complete!"));
      info.append(status);panel.append(info);
    }
    const body=node("div","offering-body"),row=node("div","table-cards");
    if(target!=null){
      const altar=node("div","shrine-altar"),tc=face(target,null,true);tc.classList.add("altar-card");
      const pips=node("span","altar-pips");for(let k=0;k<need;k++)pips.append(node("i",k<selected.length?"paid":""));
      altar.append(tc,node("span","altar-cost"+(left<=0?" paid":""),"Price · "+need+" card"+(need===1?"":"s")),pips);
      body.append(altar);
    }
    cardsFor(row,sortedCards(S.p[owner].stash).filter(c=>c!==target),c=>options.find(o=>o.c===c));
    // (choosing which card) each stashed card says what it costs, or why it can't join your myth now
    if(!decision.watch&&target==null&&!decision.free)for(const b of row.querySelectorAll(".card")){
      const c=Number(b.dataset.card),o=options.find(x=>x.c===c),price=inscriptionPrice(c);
      const why=o?(price?"Costs "+price+" card"+(price===1?"":"s"):"Free"):!canAddToShrine(owner,c)?"Myth has its "+suits[suit(c)]:"Needs "+price+" other card"+(price===1?"":"s");
      b.append(node("span","offer-note"+(o?"":" off"),why));
    }
    body.append(row);panel.append(body);
    if(target!=null&&need>1&&!decision.watch){const b=act(left>0?"Pay "+left+" more card"+(left===1?"":"s"):"Pay for myth",()=>submit(selected),"primary shrine-confirm");b.disabled=selected.length!==need;panel.append(b)}
    stage.append(panel);
  }else if(asking){
    // an ability's question: the card that asks stands large at the left; its question, the cards and the buttons are beside it
    const key=decision.why+decision.title,n=decision.n||1,picks=options.filter(o=>o.c!=null),shown=picks.filter(o=>o.zone!=="hand"||!S.p[0].hand.includes(o.c));
    const panel=node("div","offering-panel ability-panel"+(stage.dataset.ability===key?" steady":""));stage.dataset.ability=key;
    const title=decision.room?decision.title:picks.length?"Select "+(n>1?n+" cards":"a card")+(shown.length?"":" from your hand"):decision.title;
    panel.setAttribute("role","group");panel.setAttribute("aria-label",cardName(decision.why)+": "+title);
    const source=node("div","ability-source");source.append(node("span","altar-cost",decision.room?"New card":"Your "+cardName(decision.why)),face(decision.why,null,true));
    const main=node("div","ability-main"),row=node("div","table-cards"+(shown.length+(decision.show?.length||0)>4?" many":""));
    main.append(node("h3","offering-title",title));if(decision.help)main.append(node("p","offering-help",decision.help));
    for(const s of decision.show||[]){const card=face(s.c,null,true);card.classList.add("ability-shown");card.append(node("strong","card-tag",s.tag));row.append(card)}
    if(decision.show?.length&&shown.length)row.append(node("span","ability-arrow","⇄"));
    for(const o of shown){const card=face(o.c,o,true),tag=o.v!=null?"Play as "+o.v:o.tag;if(tag)card.append(node("strong","card-tag",tag));row.append(card)}
    if(row.childElementCount)main.append(row);
    const buttons=node("div","ability-actions");
    for(const o of options.filter(o=>o.c==null))buttons.append(act(o.label,()=>pick(o),o.id===false?"":"primary"));
    if(n>1){const b=act("Confirm cards · "+selected.length+"/"+n,()=>submit(selected),"primary");b.disabled=selected.length!==n;buttons.append(b)}
    if(buttons.childElementCount)main.append(buttons);
    panel.append(source,main);stage.append(panel);
  }else if(decision?.combo){
    const row=node("div","table-cards");
    cardsFor(row,decision.combo?.ids||sortedCards(S.p[owner].stash),c=>options.find(o=>o.c===c));stage.append(row);
  }else{
    for(const o of options.filter(o=>o.c!=null && !["hand","stash"].includes(o.zone))){
      const card=face(o.c,o,true);
      if(o.v!=null)card.append(node("strong","","Play as "+o.v));
      stage.append(card);
    }
  }
  // while it sits in a combo, the prophecy is no longer shown on the cart
  el("cutCard").classList.toggle("in-combo",S.phase==="Toast"&&S.prophecy!=null&&!!stage.querySelector('.card[data-card="'+S.prophecy+'"]'));
  el("arena").classList.toggle("central-choice",stage.childElementCount>0);
  el("arena").classList.toggle("offering",Boolean(decision?.shrine));
  el("arena").classList.toggle("ability-ask",asking);if(!asking)delete stage.dataset.ability;
  if(decision?.shrine)stage.dataset.offering="1";else delete stage.dataset.offering;
  el("arena").classList.toggle("tribute-glow",S.phase==="Toast"&&S.countOwner!=null&&!!S.countCrib);
  let veil=document.querySelector(".offering-veil");
  if(!veil){veil=node("div","offering-veil");veil.setAttribute("aria-hidden","true");veil.append(node("i","offering-rays"));el("arena").append(veil)}
  if(!onTable||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
  if(origins.size&&stage.childElementCount&&!autoPlay&&!replaying())playSound("slide");
  // cards travel from their place in the hand into the scoring area, once, when they first appear there
  let k=0;
  // Toast: every combo card is dealt out of one stack (your hand, the rival's hand, or the grail), one after another
  let stack=null;
  if(S.phase==="Toast"&&groups.length&&origins.size){
    const rs=[...origins.values()].filter(r=>r.width);
    if(rs.length){const l=Math.min(...rs.map(r=>r.left)),r=Math.max(...rs.map(r=>r.right)),t=Math.min(...rs.map(r=>r.top)),b=Math.max(...rs.map(r=>r.bottom)),w=rs[0].width,h=rs[0].height;stack={left:(l+r)/2-w/2,top:(t+b)/2-h/2,width:w,height:h}}
  }
  for(const card of stage.querySelectorAll(".card")){
    const id=Number(card.dataset.card);if(alreadyShown.has(id))continue;
    const from=stack||origins.get(id),to=card.getBoundingClientRect();
    if(!from?.width||!to.width)continue;
    card.style.transformOrigin="0 0";
    const start="translate("+(from.left-to.left)+"px,"+(from.top-to.top)+"px) scale("+(from.width/to.width)+")";
    if(stack){
      if(k&&!autoPlay&&!replaying())playSound("deal",k*.11);
      card.animate?.([{transform:start,opacity:0},{transform:start,opacity:1,offset:.08},{transform:"none",opacity:1}],{duration:480,delay:k*110,easing:"cubic-bezier(.3,.7,.25,1)",fill:"backwards"});
    }else card.animate?.([{transform:start},{transform:"none"}],{duration:520,delay:k*45,easing:"cubic-bezier(.3,.7,.25,1)",fill:"backwards"});
    k++;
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
// an empty myth is a ring: four arcs in the suit colours, each with an arrowhead pointing clockwise (the monomyth is a cycle)
const MYTH_RING=[[2,"#c8d9b6","#2f4a26"],[3,"#eed089","#5a4315"],[1,"#bdabcd","#453850"],[0,"#ebc08e","#5b3416"]]; // clockwise from the top: Quest, Boon, Abyss, Hearth
function mythRing(){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),C=60,Rr=44,W=13;
  svg.setAttribute("viewBox","0 0 120 120");svg.setAttribute("class","myth-ring");svg.setAttribute("role","img");
  svg.setAttribute("aria-label","Empty myth: "+MYTH_RING.map(([s])=>suits[s]).join(", then ")+", around the circle");
  const at=(deg,r=Rr)=>{const t=deg*Math.PI/180;return [C+r*Math.sin(t),C-r*Math.cos(t)]},xy=p=>p.map(n=>n.toFixed(2)).join(" ");
  MYTH_RING.forEach(([s,fill,ink],k)=>{
    const a=k*90+7,b=k*90+77,tip=k*90+87; // arc, then the arrowhead out to the next quarter's gap
    const arc=document.createElementNS(ns,"path");
    arc.setAttribute("d","M "+xy(at(a))+" A "+Rr+" "+Rr+" 0 0 1 "+xy(at(b)));
    arc.setAttribute("fill","none");arc.setAttribute("stroke",fill);arc.setAttribute("stroke-width",W);
    const head=document.createElementNS(ns,"path");
    head.setAttribute("d","M "+xy(at(b,Rr+W*.95))+" L "+xy(at(tip))+" L "+xy(at(b,Rr-W*.95))+" Z");
    head.setAttribute("fill",fill);head.setAttribute("stroke",fill);head.setAttribute("stroke-linejoin","round");head.setAttribute("stroke-width","1.5");
    const [x,y]=at(k*90+42),icon=document.createElementNS(ns,"use"),title=document.createElementNS(ns,"title");
    icon.setAttribute("href","#symbol-"+s);icon.setAttribute("x",(x-6.5).toFixed(2));icon.setAttribute("y",(y-6.5).toFixed(2));icon.setAttribute("width","13");icon.setAttribute("height","13");icon.setAttribute("color",ink);
    const g=document.createElementNS(ns,"g");g.setAttribute("class","myth-arc myth-arc-"+s);title.textContent=suits[s];
    g.append(title,arc,head,icon);svg.append(g);
  });
  return svg;
}
function updateAside(){
  for(const [owner,p] of S.p.entries()){
    // (one Quest per myth: four equal slots in a square, not a three-Quest strip on top)
    const grid=node("div","storygrid"+(S.oneQuest?" one-quest":""));
    for(const s of suitOrder){
      const cell=node("div","shrine shrine-"+s),label=node("span","shrine-name",suits[s]);
      label.prepend(suitIcon(s));
      const cards=node("div","shrine-cards");
      for(const c of sortedCards(p.story.filter(c=>suit(c)===s))){
        const option=owner===0?decision?.options.find(o=>o.zone==="story"&&o.c===c):null;
        cards.append(face(c,option,true));
      }
      cell.append(label,cards);grid.append(cell);
    }
    el(owner?"rivalTableau":"tableau").replaceChildren(p.story.length?grid:mythRing());
  }
  fitShrines();
  // cards chosen for stashing during a Toast show in the stash right away
  const pendingStash=i=>S.phase==="Toast"&&S.countOwner===i?S.marked.filter(c=>!S.p[i].stash.includes(c)):[];
  const stash=[...S.p[0].stash,...pendingStash(0)];
  el("stashnum").textContent=stash.length+(S.stashMax!=null?"/"+S.stashMax:"");
  el("stash").replaceChildren(...sortedCards(stash).map(c=>face(c,decision?.options.find(o=>o.zone==="stash"&&o.c===c),!decision?.peg)));
  if(!stash.length)el("stash").append(node("span","empty","Empty stash"));
  const rivalCards=[...S.p[1].stash,...pendingStash(1)],rivalStash=el("rivalStash");rivalStash.replaceChildren(...sortedCards(rivalCards).map(c=>face(c,null,true)));
  if(!rivalCards.length)rivalStash.append(node("span","empty","Empty stash"));
  fitStashes();

}
function finishGame(){if(autoPlay){autoPlay=false;persist()}decision=null;syncBoard();render();showWinner()}
// ── the winner screen: rays and dimming like the Tribute, a big announcement, the winning margin counting up
function flyFairyAtEdges(fairy){
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let flight=null,previous=-1;
  function fly(){
    if(motion.matches||!fairy.isConnected)return;
    const edges=[0,1,2,3].filter(edge=>edge!==previous);
    previous=edges[Math.floor(Math.random()*edges.length)];
    // The scaled sprite is centered horizontally on its anchor, with its top at 8px.
    const halfTravel=Math.max(0,innerWidth/2-34),height=Math.max(0,innerHeight-84);
    const x=previous===1?halfTravel:previous===3?-halfTravel:(Math.random()*2-1)*halfTravel;
    const y=previous===0?0:previous===2?height:Math.random()*height;
    const fromX=parseFloat(fairy.dataset.x)||0,fromY=parseFloat(fairy.dataset.y)||0;
    const tilt=x>=fromX?9:-9;
    const frames=[
      {translate:fromX+"px "+fromY+"px",rotate:"0deg"},
      {translate:(fromX+x)/2+"px "+Math.max(0,(fromY+y)/2-32)+"px",rotate:tilt+"deg"},
      {translate:x+"px "+y+"px",rotate:"0deg"}
    ];
    flight=fairy.animate(frames,{duration:Math.max(3000,Math.hypot(x-fromX,y-fromY)*12),easing:"ease-in-out"});
    flight.id="winner-fairy-flight";
    flight.onfinish=()=>{
      fairy.dataset.x=x;fairy.dataset.y=y;fairy.style.translate=x+"px "+y+"px";
      fly();
    };
  }
  motion.addEventListener("change",()=>{
    flight?.cancel();fairy.style.translate="none";delete fairy.dataset.x;delete fairy.dataset.y;
    fly();
  });
  fly();
}
function showWinner(){
  const arena=el("arena");arena.querySelector(".winner-screen")?.remove();
  // a fairy win: the fairy went the whole way (the lead resets to 0 when she arrives), so the margin is the full WIN
  const need=S.fairiesToWin??2,fairyWin=Math.max(...S.fairies)>=need;
  const lead=fairyWin?(S.fairies[0]>=need?WIN:-WIN):S.castleEndgame&&S.landing?currentScore(0)-currentScore(1):S.lead,you=lead>0,tie=lead===0;
  const why=S.raceTo?(S.raceEnd===1?"Your rival":"You")+" reached the Dragon’s Hoard":S.fairyEnd!=null&&!fairyWin?"The fairy reached "+(S.fairyEnd?"your rival’s":"your")+" palace":fairyWin?"The fairy reached "+(you?"your":"your rival’s")+" palace":S.shrineEnd!=null?"Monomyth":fairyWin?"The fairy reached "+(you?"your":"your rival’s")+" palace":"The story is told";
  const panel=node("dialog","winner-screen"+(tie?" winner-tie":you?" winner-you":" winner-rival"));
  const count=node("span","winner-count","0");
  // the fairy flutters in to celebrate
  const fairy=node("span","winner-fairy"),wings=document.createElement("img"),body=document.createElement("img");
  wings.className="winner-wings";wings.alt="";wings.src=document.querySelector("#minimap .mm-torch")?.src||"";body.alt="";body.src=Minimap.fairySrc();fairy.append(wings,body);
  fairy.setAttribute("aria-hidden","true");
  fairy.setAttribute("popover","manual");
  if(S.raceTo)fairy.style.display="none"; // (race-to-121 rules) no fairy: the heroes cheer on the map instead
  document.body.append(fairy);
  // (race rules) no kicker above the headline
  if(!S.raceTo)panel.append(node("small","winner-why",why));
  panel.append(node("h2","",tie?"A tie!":you?"You win!":"Your rival wins!"));
  if(fairyWin)fairy.classList.add("winner-fairy-win");
  if(!tie&&!fairyWin){const line=node("p","winner-margin","by ");line.append(count,document.createTextNode("💎"));panel.append(line)}
  // the final score, always: both totals count up
  const board=node("div","winner-scores"),tallies=[];
  const table=node("table","score-breakdown");
  table.setAttribute("aria-label","Final score breakdown");
  const head=table.createTHead().insertRow();
  // the fairy who began the Faerie Finale perches above her storyteller's column, holding up the Faerie bonus
  const landerFairy=()=>{const perch=node("span","winner-myth-fairy"),bob=node("span","winner-myth-fairy-bob"),wings=document.createElement("img"),body=document.createElement("img");
    wings.className="winner-myth-fairy-wings";wings.alt="";wings.src=document.querySelector("#minimap .mm-torch")?.src||"";body.alt="";body.src=Minimap.fairySrc();bob.append(wings,body);
    const n=S.freeEnshrined||0,tag=node("span","winner-boon-tag winner-castle-tag"+(S.landEnshrine?" winner-free-tag":""),S.landEnshrine?"Free enshrine":"+"+castleAward+"💎");if(S.landEnshrine&&n)tag.append(node("b","","×"+n));tag.setAttribute("aria-label",S.landEnshrine?"Free enshrine phase: "+n+" card"+(n===1?"":"s")+" enshrined":"Faerie bonus: "+castleAward+" points");
    perch.append(bob,tag);return perch};
  ["Score source","You","Rival"].forEach((title,k)=>{const th=node("th",["","col-you","col-rival"][k],title);
    // the fairy stands centred over the name, her bonus held across her lower half
    if(k&&S.castleEndgame&&S.fairyEnd===k-1){th.classList.add("winner-lander-col");const stack=node("span","winner-lander-stack");stack.append(landerFairy(),node("span","winner-lander-name",title));th.replaceChildren(stack)}
    head.append(th)});
  const bodyRows=table.createTBody();
  // each row: its name on the scoring page, then the score sources it adds up (Heels count as Boasting)
  for(const [name,...keys] of [["Fairy track"],["Faerie bonus","Castle landing"],["Castle overshoot"],["Boasting","Pegging","Heels"],["Quest"],["Toast","Hand"],["Tribute"],["Stash costs"],["Debt collected","Debt"],["Enshrine bonus"],["Monomyth"],["Boons"]].map(r=>r.length>1?r:[r[0],r[0]])){
    if(!scoreSources.some(sources=>keys.some(k=>k in sources)))continue;
    if(name==="Faerie bonus"&&S.landEnshrine)continue; // (new games: the landing earns a free enshrine phase, not points)
    const row=bodyRows.insertRow();row.append(node("th","",name));
    for(const sources of scoreSources)row.insertCell().textContent=String(keys.reduce((n,k)=>n+(sources[k]||0),0));
    tip(row,breakdownTip(keys[0],keys));
  }
  const footer=table.createTFoot().insertRow();footer.append(node("th","","Final score"));
  tip(footer,S.castleEndgame&&S.landing&&lockedCastle()?"The sum of the rows: every 💎 scored after the Faerie Finale began, castle bonuses included. Before the Faerie Finale, 💎 only move the fairy.":S.castleEndgame&&S.landing?"The sum of the rows: where the fairy stood when the Faerie Finale began, plus every 💎 scored from then on. Before the Faerie Finale, 💎 only move the fairy.":"The sum of the rows above.");
  for(const sources of scoreSources){
    const total=Object.values(sources).reduce((sum,n)=>sum+n,0);
    const cell=footer.insertCell();cell.textContent="0";tallies.push([cell,total]);
  }
  // the winner's column is highlighted, top to bottom, with a crown by their name
  if(!tie){const k=you?1:2;for(const r of table.rows)r.cells[k]?.classList.add("win-col");table.tHead.rows[0].cells[k].append(node("span","win-crown"," 👑"))}
  const details=node("div","winner-details"),scores=node("div","winner-scoring"),shrines=node("div","winner-shrines");
  // one floating tooltip for the whole panel: hover, tap or focus a row to see how its numbers were made
  const tipBox=node("div","breakdown-tip");tipBox.setAttribute("role","tooltip");tipBox.id="breakdownTip";tipBox.hidden=true;panel.append(tipBox);
  function tip(row,text){
    row.classList.add("has-tip");row.tabIndex=0;row.setAttribute("aria-describedby","breakdownTip");
    const show=()=>{tipBox.textContent=text;tipBox.hidden=false;
      const p=panel.getBoundingClientRect(),r=row.getBoundingClientRect(),w=tipBox.offsetWidth,h=tipBox.offsetHeight;
      const left=Math.max(8,Math.min(p.width-w-8,r.left-p.left+(r.width-w)/2));
      let top=r.bottom-p.top+6;if(top+h>p.height-8)top=r.top-p.top-h-6;
      tipBox.style.left=left+"px";tipBox.style.top=Math.max(8,top)+"px"};
    const hide=()=>{tipBox.hidden=true};
    row.addEventListener("pointerenter",show);row.addEventListener("focus",show);
    row.addEventListener("pointerleave",hide);row.addEventListener("blur",hide);
  }
  board.append(table);scores.append(board);details.append(scores);{const chart=taleChart(tip);if(chart)details.append(chart)}panel.append(details);
  {const t0=performance.now(),dur=1400/speed();const still=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
   (function tick(t){const e=still?1:1-Math.pow(1-Math.max(0,Math.min(1,(t-t0)/dur)),3);for(const [v,n] of tallies)v.textContent=Math.round(n*e)+"💎";if(e<1)requestAnimationFrame(tick)})(t0)}
  // Show each storyteller’s full shrine at the end of the game.
  for(const [who,player] of S.p.entries()){
    if(!player.story.length)continue;
    const complete=S.shrineLastTale?S.shrineDone[who]:S.shrineEnd===who;
    const shrine=node("div","winner-shrine");
    // the heading, with the monomyth bonus (all four suits) beside it
    const head=node("div","winner-shrine-head");head.append(node("span","winner-shrine-label",(who?"Your rival’s":"Your")+" myth"));shrine.append(head);
    const row=node("div","winner-shrine-cards");
    // each Boon wears a little alert at its right with what it paid
    sortedCards(player.story).forEach((c,k)=>{
      const card=face(c,null,true),paid=suit(c)===3&&(S.boonPaid?.[who]||[]).find(b=>b.c===c);
      card.style.animationDelay=k*.12+"s";
      // Quests after the first tuck in close behind it, fanned like a hand, to keep each myth on one row
      if(suit(c)===2&&k>0&&suit(sortedCards(player.story)[k-1])===2)card.classList.add("quest-tuck");
      tip(card,mythCardTip(who,c));
      if(!paid){row.append(card);return}
      const slot=node("span","winner-shrine-slot"),tag=node("span","winner-boon-tag"+(paid.n?"":" zero"),"+"+paid.n+"💎");
      tag.style.animationDelay=k*.12+.45+"s";tag.setAttribute("aria-label",cardName(c)+" paid "+paid.n+" points");
      slot.append(card,tag);row.append(slot);
    });
    // the four-suit bonus gets the same kind of alert, at the end of the row
    if(complete){const n=player.story.length,bonus=node("span","winner-boon-tag winner-shrine-bonus","+"+shrineAward(who)+"💎");
      bonus.prepend(node("small","","Monomyth bonus"));bonus.style.animationDelay=n*.12+.6+"s";bonus.setAttribute("aria-label","Monomyth bonus: "+shrineAward(who)+" points");head.append(bonus)}
    shrine.append(row);shrines.append(shrine);
  }
  if(shrines.childElementCount)details.append(shrines);
  const newGame=act(Tutorial?"Play for real":"New game",restart,"primary winner-new");
  newGame.autofocus=true;
  panel.append(newGame);
  // autoplay: the next game starts by itself after 5 seconds (turning autoplay off stops the countdown)
  if(watchBots){
    const note=node("small","winner-next","");panel.append(note);
    let left=5;
    const tick=()=>{
      if(!watchBots||!panel.isConnected){note.remove();return}
      if(left<=0){restart();return}
      note.textContent="Next game in "+left+"…";left--;setTimeout(tick,1000);
    };tick();
  }
  panel.setAttribute("aria-label","Game over");
  panel.setAttribute("closedby","none");
  panel.addEventListener("cancel",event=>event.preventDefault());
  if(el("modal").open)el("modal").close();
  arena.append(panel);arena.classList.add("winning");panel.showModal();fairy.showPopover?.();flyFairyAtEdges(fairy);
  const n=Math.abs(lead),t0=performance.now(),dur=Math.min(1800,300+n*60)/speed();
  if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)count.textContent=n;
  else (function tick(t){const k=Math.max(0,Math.min(1,(t-t0)/dur)),e=1-Math.pow(1-k,3);count.textContent=Math.round(n*e);if(k<1)requestAnimationFrame(tick);else{count.classList.add("landed");if(!autoPlay)playSound("award")}})(t0);
}
// What a score-breakdown row means, then how each side's number was made.
function breakdownTip(label,keys=[label]){
  const sudden=S.castleEndgame&&S.landing;
  const about={
    "Fairy track":"The fairy’s lead when the Faerie Finale began. Before the Faerie Finale, 💎 only move the fairy.",
    "Castle landing":lockedCastle()?castleAward+"💎 when the fairy touches your castle. She stays there.":castleAward+"💎 each time a fairy reaches a castle (once per side).",
    "Castle overshoot":"💎 scored past the castle as the fairy landed.",
    "Pegging":"Combos made as cards are played in a tale.",
    "Quest":"Enshrined Quests completed as cards are played.",
    "Heels":"2💎 to the dealer when the prophecy is a Jack.",
    "Boasting":"Combos made as cards are played in a tale, plus 2💎 to the dealer when the prophecy is a Jack.",
    "Hand":"Combos counted in your own Toast.",
    "Tribute":"Combos in the Tribute, counted by that tale’s dealer.",
    "Stash costs":"Each stashed card costs its Enshrine price."+(S.debtToRival?" A score never drops below 0: what you can’t pay goes to your rival.":""),
    "Debt":"💎 your rival couldn’t pay for their stashes, paid to you instead.",
    "Monomyth":S.fairyRace?shrineAward(0)+"💎 for a monomyth: a myth holding all four suits. "+(S.monoAtEnd?"Added at the end of the game"+(S.raceTo?".":"; it never moves the fairy.")+"":"Before the Faerie Finale it moves the fairy."):"The bonus for a monomyth: a myth holding one card of each suit."+(lockedCastle()?" It doesn’t move the fairy.":""),
    "Enshrine bonus":"3💎 from the 8 of Abyss for each card enshrined while it was in the myth.",
    "Boons":"Each enshrined Boon: "+boonRate+"💎 per match"+(S.boonsV3?" (the 2: 5💎)":"")+(S.boonCap?", up to "+boonCap+"💎":"")+"."
  }[keys.length>1&&keys.includes("Heels")?"Boasting":label]||"";
  const lines=[about+(sudden&&!["Fairy track","Castle landing","Castle overshoot","Boons"].includes(label)?" Counted from the start of the Faerie Finale.":"")];
  for(const i of [0,1]){
    const items=[],track=S.landing?.track?.[i];
    if(label==="Fairy track")items.push(track==null?(scoreSources[i][label]?"The fairy reached this side’s palace":"The fairy was not on this side"):track>0?"Lead when the Faerie Finale began":"Behind or even when the Faerie Finale began");
    if(label==="Castle landing"&&track&&S.fairyEnd===i)items.push("Fairy landed, starting the Faerie Finale: "+track+"💎");
    if(label==="Castle overshoot"&&scoreSources[i][label])items.push("Past the castle: "+scoreSources[i][label]+"💎");
    const counts=new Map();
    for(const {why,n} of keys.flatMap(k=>scoreItems[i][k]||[])){const k=JSON.stringify([why,n]);counts.set(k,(counts.get(k)||0)+1)}
    for(const [k,times] of counts){const [why,n]=JSON.parse(k);items.push(hitLabel([why,n])+(times>1?" ×"+times+": "+times*n:": "+n)+"💎")}
    lines.push((i?"Rival":"You")+" · "+keys.reduce((n,k)=>n+(scoreSources[i][k]||0),0)+"💎"+(items.length?"\n  "+items.join("\n  "):""));
  }
  return lines.join("\n");
}
function restart(){if(Tutorial){setTutorial(false);return}try{localStorage.removeItem(KEY)}catch{}location.reload()}
el("quickSimBtn").onclick=()=>{try{sessionStorage.setItem("monomyth.quicksim","1")}catch{}restart()};
el("closeModal").onclick=()=>el("modal").close();
el("modal").onclick=e=>{if(e.target===el("modal"))el("modal").close()};
// (winner screen) a myth card's tip: how many times it triggered over the game, and what that earned
function mythCardTip(who,c){
  const t=S.fired?.[who]?.[c]||{},times=n=>n+(n===1?" time":" times"),lines=[cardName(c)];
  if(t.dealt)lines.push("Dealt "+(who?"your rival ":"you ")+t.dealt+" extra card"+(t.dealt===1?"":"s"));
  if(t.fired)lines.push("Ability triggered "+times(t.fired));
  if(t.scored)lines.push("Quest completed "+times(t.scored)+" · "+(t.pts||0)+"💎");
  if(t.paid&&suit(c)===3)lines.push("Paid "+(t.pts||0)+"💎 at the end");
  if(lines.length===1)lines.push("Never triggered");
  return lines.join("\n");
}
// Points per tale (winner screen, race rules): each tale's net 💎 for you and your rival side by side, then the game-end
// bonuses. Hover, tap or focus a tale to see where its points came from. (Bars: blue you, orange your rival, validated on
// the panel's dark surface; a hidden table carries the same numbers.)
function taleChart(tip){
  const log=S.taleLog||[];if(!S.raceTo||!log.length)return null;
  const LABEL={Pegging:"Boasting",Heels:"Boasting",Hand:"Toast",Debt:"Debt collected"};
  const groups=[];let prev={score:[0,0],src:[{},{}]};
  const push=(label,cur,title)=>{
    const pts=[0,1].map(i=>cur.score[i]-prev.score[i]);
    const why=[0,1].map(i=>{const m={};for(const k of new Set([...Object.keys(cur.src[i]),...Object.keys(prev.src[i])])){const n=(cur.src[i][k]||0)-(prev.src[i][k]||0),l=LABEL[k]||k;if(n)m[l]=(m[l]||0)+n}
      return Object.entries(m).filter(([,n])=>n).map(([k,n])=>k+" "+(n>0?"+":"−")+Math.abs(n)).join(", ")||"nothing"});
    groups.push({label,title,pts,why,dealer:cur.dealer});prev=cur};
  for(const t of log)push(String(t.tale),t,"Tale "+t.tale);
  const COL=["#5f9cf5","#dd7a2c"],WHO=["You","Rival"],sign=n=>(n<0?"−":"+")+Math.abs(n);
  const W=560,H=182,L=30,R=6,T=20,B=34,vals=groups.flatMap(g=>g.pts);
  const step=Math.max(...vals)-Math.min(0,...vals)>60?20:10,top=Math.max(step,Math.ceil(Math.max(...vals)/step)*step),bot=Math.min(0,Math.floor(Math.min(...vals)/step)*step);
  const y=v=>T+(top-v)/(top-bot)*(H-T-B),gw=(W-L-R)/groups.length,bw=Math.max(4,Math.min(16,gw*.34));
  const ns="http://www.w3.org/2000/svg",svgEl=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e};
  const svg=svgEl("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":"Points per tale. "+groups.map(g=>g.title+": you "+sign(g.pts[0])+", rival "+sign(g.pts[1])).join("; ")});
  for(let v=bot;v<=top;v+=step){svg.append(svgEl("line",{x1:L,x2:W-R,y1:y(v),y2:y(v),class:v===0?"tc-zero":"tc-grid"}));const t=svgEl("text",{x:L-6,y:y(v)+4,class:"tc-tick","text-anchor":"end"});t.textContent=v;svg.append(t)}
  const bar=(x,v)=>{const y0=y(0),y1=y(v),h=Math.abs(y1-y0);if(h<.5)return null;const r=Math.min(4,bw/2,h),up=v>0,t=up?y1:y0,b=up?y0:y1;
    // rounded at the data end, square on the baseline
    return svgEl("path",{d:up?"M"+x+","+b+"V"+(t+r)+"Q"+x+","+t+" "+(x+r)+","+t+"H"+(x+bw-r)+"Q"+(x+bw)+","+t+" "+(x+bw)+","+(t+r)+"V"+b+"Z"
      :"M"+x+","+t+"V"+(b-r)+"Q"+x+","+b+" "+(x+r)+","+b+"H"+(x+bw-r)+"Q"+(x+bw)+","+b+" "+(x+bw)+","+(b-r)+"V"+t+"Z"})};
  const every=groups.length>16?2:1;
  groups.forEach((g,k)=>{
    const cx=L+gw*(k+.5);
    g.pts.forEach((v,i)=>{const x=cx+(i?1:-1-bw),b=bar(x,v);if(b){b.setAttribute("fill",COL[i]);svg.append(b)}
      // each bar's value just past its end (above, or below a loss), in text ink
      if(v){const t=svgEl("text",{x:x+bw/2,y:v>0?y(v)-4:y(v)+11,class:"tc-val","text-anchor":"middle"});t.textContent=v<0?"−"+Math.abs(v):v;svg.append(t)}});
    if(k%every===0||g.label==="End"){const t=svgEl("text",{x:cx,y:H-6,class:"tc-tale"+(g.label==="End"?" tc-end":""),"text-anchor":"middle"});t.textContent=g.label;svg.append(t)}
    const hit=svgEl("rect",{x:L+gw*k,y:T,width:gw,height:H-T-B,class:"tc-hit"});svg.append(hit);
    tip(hit,g.title+"\nYou "+sign(g.pts[0])+": "+g.why[0]+"\nRival "+sign(g.pts[1])+": "+g.why[1]);
  });
  const box=node("div","tale-chart"),head=node("div","tale-chart-head"),legend=node("div","tale-chart-legend");
  WHO.forEach((w,i)=>{const s=node("span","");const sw=node("i","");sw.style.background=COL[i];s.append(sw,document.createTextNode(w));legend.append(s)});
  head.append(node("h4","","Points per tale"),legend);
  const table=node("table","tale-chart-table");const hr=table.createTHead().insertRow();for(const h of ["Tale","You","Rival"])hr.append(node("th","",h));
  for(const g of groups){const r=table.insertRow();r.insertCell().textContent=g.label;r.insertCell().textContent=sign(g.pts[0]);r.insertCell().textContent=sign(g.pts[1])}
  box.append(head,svg,table);return box;
}
// (phones) the toolbar folds into a ☰ Menu: tap to open, and it closes after a choice or a tap elsewhere
{const tools=el("gameTools"),menu=el("menuBtn");
  const setOpen=open=>{tools.classList.toggle("open",open);menu.setAttribute("aria-expanded",String(open))};
  menu.onclick=e=>{e.stopPropagation();setOpen(!tools.classList.contains("open"))};
  tools.addEventListener("click",e=>{if(e.target!==menu&&e.target.closest("button"))setOpen(false)});
  document.addEventListener("click",e=>{if(!tools.contains(e.target))setOpen(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")setOpen(false)});}
el("newBtn").onclick=()=>{
  const box=node("div","newgame-box"),fairy=node("span","newgame-fairy"),body=document.createElement("img");
  body.alt="";body.src=Minimap.fairySrc();fairy.append(body);fairy.setAttribute("aria-hidden","true");
  const row=node("div","newgame-actions");
  row.append(act("✨ Start a new tale",restart,"primary"),act("Keep playing",()=>el("modal").close()));
  box.append(fairy,node("p","newgame-ask","Shuffle up a fresh story?"),node("p","newgame-note",(S.raceTo?"The heroes head home to the village":"The fairy flies back to the middle of the road")+" and the deck is shuffled anew. This tale will be set aside."),row);
  modal("A new tale",box);
};
// ── Autoplay: watch two AIs play it out, with a running tale count and clock
(function(){
  const rates=[1,3,7,15,300],stats=el("autoStats");let started=null,timer=0;
  const fmt=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
  const tick=()=>{if(!started)return;stats.textContent="Tale "+Math.max(1,S.round)+" · "+fmt(Date.now()-started)+(S.phase==="Game over"?" · done":"");if(S.phase==="Game over"){clearInterval(timer);timer=0;console.log("[autoplay] game finished:",S.round,"tales in",fmt(Date.now()-started))}};
  const start=()=>{started=Date.now();stats.hidden=false;clearInterval(timer);timer=setInterval(tick,1000);tick()};
  const showRate=()=>rates.forEach(rate=>el("auto"+rate).setAttribute("aria-pressed",String(autoplayRate===rate)));
  showRate();stats.hidden=!watchBots;if(watchBots)start();
  for(const rate of rates)el("auto"+rate).onclick=()=>{
    const wasPlaying=watchBots;
    autoplayRate=autoplayRate===rate?0:rate;
    watchBots=autoplayRate>0;
    localStorage.setItem("monomyth.autoplay",autoplayRate===1?"1x":String(autoplayRate));
    showRate();
    if(watchBots){
      if(wasPlaying)return;
      start();
      // take over a decision that's already waiting for you
      if(resolver&&decision&&!decision.watch){const n=decision.n||1;submit([...decision.options].filter(o=>!o.disabled).sort((a,b)=>b.weight-a.weight).slice(0,n).map(x=>x.id))}
    }else{clearInterval(timer);timer=0;started=null;stats.hidden=true}
  };
})();
el("rulesBtn").onclick=()=>{
  const cards=node("div","reference-deck");
  const guide=node("div","suit-guide");
  for(const s of suitOrder){
    const row=node("div","suit-row suit-row-"+s),name=node("strong","",suits[s]);name.prepend(suitIcon(s));
    row.append(name,node("em","",suitGist[s]),iconText("p",suitDetail[s]));guide.append(row);
  }
  for(const c of sortedCards(Array.from({length:52},(_,i)=>i)))cards.append(face(c,null,true));
  // every way to gain (or spend) 💎: cribbage scoring first, then what the cards add, then the big bonuses
  const sources=node("div","point-sources");sources.append(node("strong","","Sources of 💎"));
  const table=node("table","points-chart"),head=node("tr","");
  for(const h of ["Score","💎","When"])head.append(node("th","",h));
  table.append(node("thead",""),node("tbody",""));table.tHead.append(head);
  for(const [group,rows] of [
    ["Cribbage",[
      ["Fifteen","2","Boasting, Toast, Tribute"],
      ["Thirty-one","2","Pegging"],
      ["Pair","2","Boasting, Toast, Tribute"],
      ["Three of a kind","6","Boasting, Toast, Tribute"],
      ["Four of a kind","12","Boasting, Toast, Tribute"],
      ["Run","1 per card","Boasting, Toast, Tribute"],
      ["Flush","1 per card","Toast (a Tribute flush must match the prophecy)"],
      ["Jack of the prophecy’s suit","1","Toast, Tribute"],
      ["Go or last card","1","Pegging"],
      ["Heels: the prophecy is a Jack","2","Deal (to the dealer)"]]],
    ["Cards",[
      ["Quest: its ranks played in a row or gathered",S.fairyRace?"4–8 (on the card)":"4–12 (on the card)","Boasting, Toast, Tribute"],
      ["Boon: each match",(S.boonsV3?"10 (5 for the 2)":"10")+(S.boonCap?", up to "+boonCap+" per Boon":""),"Game end"],
      ["Stashing a card"+(S.stashMax!=null?" (a stash holds "+S.stashMax+"; a fifth replaces one)":""),S.fairyRace?"0, −1 or −2 (its Enshrine price)":"−1 or −2 (its Enshrine price)","Toast"]]],
    [S.raceTo?"Myth and the road":"Myth and fairy",[
      ...(S.raceTo?[
      ["Monomyth (all four suits)",String(shrineAward(0)),"Each storyteller can earn it. Added to the final score at the end of the game"],
      ["Reaching "+S.raceTo+"💎 (the Dragon’s Hoard)","Last tale","The tale in which someone reaches "+S.raceTo+"💎 is the last one. Then each monomyth and Boon is added, and the higher total wins"]]:S.fairyRace?[
      ["Monomyth (all four suits)",String(shrineAward(0)),(S.monoAtEnd?"Each storyteller can earn it. Added to the final score at the end of the game; it never moves the fairy":"Each storyteller can earn it. Before the Faerie Finale it moves the fairy; it never starts the Faerie Finale")],
      ["Fairy reaches the castle (lead by "+WIN+"💎)",S.landEnshrine?"Free enshrine":String(castleAward),"Starts the Faerie Finale: "+(suddenTales()===1?"one more tale":"two more tales")+"."+(S.landEnshrine?" Its storyteller may enshrine any stashed cards their myth has room for, free.":"")+" She stays there"],
      ["The Faerie Finale","Every 💎 counts","Only 💎 scored after it begins count toward the final score. Before it, 💎 only move the fairy"]]:freeFairy()?[
      ["Monomyth (all four suits)","50","The first one starts the Faerie Finale: two more tales"+(lockedCastle()?". The bonus doesn’t move the fairy":"")],
      ["Fairy reaches the castle (lead by "+WIN+"💎)",String(castleAward),lockedCastle()?"Before the Faerie Finale, starts it. In the Faerie Finale she keeps flying until she touches a castle, then stays there":"The first landing starts the Faerie Finale; in the Faerie Finale the fairy keeps flying and each side can still earn this once"],
      ["The Faerie Finale","Every 💎 counts",lockedCastle()?"Only 💎 scored after it begins count toward the final score. Before it, 💎 only move the fairy":"Before it, 💎 only move the fairy"]]:[
      ["First monomyth","50","Starts the Faerie Finale: two more tales"],
      ["A later monomyth","10",""],
      ["Fairy reaches the castle (lead by "+WIN+"💎)",String(castleAward),"Two more tales"]])]]
  ]){
    const g=node("tr","points-group"),cell=node("th","",group);cell.colSpan=3;g.append(cell);table.tBodies[0].append(g);
    for(const [what,pts,when] of rows){const r=node("tr","");r.append(iconText("td",what),node("td","points-value",pts),node("td","",when));table.tBodies[0].append(r)}
  }
  sources.append(table);
  const wrap=node("div","reference");wrap.append(iconText("p",S.fairyRace&&!S.oneQuest?"Each myth can hold up to three Quests and one each of Hearth, Abyss, and Boon.":replayAt<S.oneBoonFromMove?"Each myth can hold one Hearth, one Abyss, one Quest, and any number of Boons.":"Each myth can hold one card of each suit: one Hearth, one Abyss, one Quest, and one Boon."),(S.fairyRace&&replayAt>=S.handCapFromMove?node("p","","Drawing: a card you draw goes into your hand, and a card drawn during the Toast waits for the next tale. "+(S.hearthDeal?"Each "+(S.abyssDeal?"Hearth and Abyss":"Hearth")+" in your myth deals you a card every tale. ":"")+"Extra cards are a choice, not a bigger hand: "+(S.dealStash===true?"before boasting, keep "+(S.playKeep??4)+(S.stashOne?": you may stash one extra card for its Enshrine price":": stash each extra card for its Enshrine price")+(S.noDebt?" (paid from 💎 you already have)":S.debtToRival?" (what you can’t pay goes to your rival)":"")+(S.stashOne?" and discard the rest.":", as in the Toast, or discard it."):(S.playKeep??4)>=5?"before boasting, discard down to "+S.playKeep+".":"before you pick your Tribute discards, discard down to 6 (plus any you owe the Tribute), and before play, down to 4.")+" A Tribute with more than 4 cards is trimmed to 4 by its owner."+(replayAt>=S.toastFourFromMove?" Your Toast counts "+S.toastKeep+" cards: if you played more (stash plays included), choose the "+S.toastKeep+" to keep and discard the rest.":replayAt>=S.stashToastFromMove?" A card played from your stash scores while boasting, but it isn’t counted in your Toast.":"")):node("p","","Drawing: a card you draw during the Toast goes into your hand for the next tale, on top of the normal 6-card deal. A card drawn at the deal or while boasting joins the hand you’re playing now.")),sources,guide,cards);
  modal("Card reference",wrap);
};
// ── How to play: the quick rules, shown on a first visit (before the cards are dealt) and from the toolbar
const SEEN_RULES="monomyth.rules-seen";
function howToPlay(onClose=null){
  const box=node("div","howto"),list=node("ol","howto-twists");
  const twist=(title,text)=>{const li=node("li","");li.append(node("strong","",title),node("p","",text));list.append(li)};
  twist("Stash cards for later","When you count your hand, you can stash cards from it to use in later hands."+(S.stashMax!=null?" Your stash holds "+S.stashMax+"; a fifth card replaces one.":""));
  twist("Build cards for powerful effects","Hit exactly 31 while pegging and you can build a stashed card. Its power is yours while it stays built.");
  const bonus=node("div","howto-bonus"),icons=node("span","howto-suits");
  for(const s of suitOrder)icons.append(suitIcon(s));
  bonus.append(icons,node("p","","Build a card of each suit for a "+shrineAward(0)+"💎 monomyth bonus"+(S.monoAtEnd?", added at the end of the game.":".")));
  const words=node("section","howto-words"),terms=node("ul","");
  for(const [term,meaning] of [["💎","points"],["Boast","to peg"],["Toast","counting hands"],["Tribute","the crib"],["Prophecy","the starter card"],["Enshrine","to build a card"],["Myth","your built cards"],["Tale","one full hand"]]){
    const li=node("li","");li.append(node("b","",term),document.createTextNode(" – "+meaning));terms.append(li)}
  words.append(node("h3","","Glossary"),terms);
  const row=node("div","newgame-actions");
  row.append(act(onClose?"Start playing":"Back to the game",()=>el("modal").close(),"primary"),...(Tutorial?[]:[act("Play the tutorial",()=>{try{localStorage.setItem(SEEN_RULES,"1")}catch{}setTutorial(true)})]),act("See all the cards",()=>{el("modalTitle").removeAttribute("aria-label");el("rulesBtn").onclick();el("modal").onDismiss=onClose}));
  box.append(node("p","howto-lead","It’s just cribbage, with two twists:"),list,bonus);
  if(S.raceTo){const end=node("p","howto-end");end.append(node("b","","The game ends at "+S.raceTo+"💎. "),document.createTextNode("Finish that tale, add the monomyth and Boon bonuses, and the higher total wins."));box.append(end)}
  box.append(words,row);
  modal("Monomyth · Cribbage of Heroes",box,onClose);
  // the title as a storybook sign: the name in gold between the suits, with a ribbon under it
  const sign=node("span","howto-sign"),name=node("span","howto-name"),side=ss=>{const x=node("span","howto-suits");for(const s of ss)x.append(suitIcon(s));return x};
  sign.setAttribute("aria-hidden","true");
  name.append(side([2,0]),node("b","","Monomyth"),side([1,3]));sign.append(name,node("span","howto-ribbon","Cribbage of Heroes"));
  el("modalTitle").replaceChildren(sign);el("modalTitle").setAttribute("aria-label","Monomyth · Cribbage of Heroes");
  el("modal").addEventListener("close",()=>el("modalTitle").removeAttribute("aria-label"),{once:true});
}
el("howBtn").onclick=()=>howToPlay();
if(Tutorial)el("tutorialBtn").textContent="Exit tutorial";
el("tutorialBtn").onclick=()=>setTutorial(!Tutorial);
// resolves once the welcome is closed (at once for anyone who has seen it, and when the AIs are playing)
function welcome(){
  let seen=false;try{seen=!!localStorage.getItem(SEEN_RULES)}catch{}
  if(seen||Tutorial||autoPlay||watchBots)return Promise.resolve();
  return new Promise(done=>howToPlay(()=>{try{localStorage.setItem(SEEN_RULES,"1")}catch{}done()}));
}
// ── Turn firefly: a little glowing firefly that hovers by whoever's turn it is, and flies across when the turn passes
const Turnfly=(()=>{
  const fly=document.createElement("div");fly.className="turnfly";fly.setAttribute("aria-hidden","true");
  fly.innerHTML='<svg viewBox="0 0 16 14" width="32" height="28" shape-rendering="crispEdges"><g class="tf-wings"><path d="M3 2h4v1h1v3H6V5H4V4H3z" fill="#eaf6ffcc"/><path d="M13 2H9v1H8v3h2V5h2V4h1z" fill="#eaf6ffcc"/></g><path d="M6 6h4v2H6z" fill="#5a3a22"/><path d="M7 5h2v1H7z" fill="#3a2414"/><path d="M6 8h4v3H6z" fill="#ffe066"/><path d="M7 11h2v1H7z" fill="#fff6b0"/><path d="M7 8h1v1H7z" fill="#fffbe0"/><path d="M6 4h1v1H6zM9 4h1v1H9z" fill="#3a2414"/></svg>';
  document.body.append(fly);
  let owner=null,timer=0,pos=null,flying=false;
  // between flights it keeps up with its target (the rival storyteller walks about)
  (function follow(){
    if(owner!==null&&!flying&&pos){const t=target(owner);if(t){const dx=t[0]-pos[0],dy=t[1]-pos[1],d=Math.hypot(dx,dy),k=d>0?Math.min(.12,9/d):0;if(d>.5){pos=[pos[0]+dx*Math.max(k,Math.min(1,.5/d)),pos[1]+dy*Math.max(k,Math.min(1,.5/d))];fly.style.translate=pos[0]+"px "+pos[1]+"px"}}}
    requestAnimationFrame(follow);
  })();
  // the firefly never leaves the screen: if its spot is off-screen it goes to the call to action instead,
  // or, when there's nothing to press, to the most interesting thing happening (the latest card in play, then the count)
  const bounds=()=>{const m=document.getElementById(S.raceTo?"adventure":"minimap")?.getBoundingClientRect(),right=m?.width&&m.left>innerWidth/2?m.left:innerWidth;return {l:30,t:30,r:right-30,b:innerHeight-30}};
  const onScreen=p=>{const b=bounds();return p[0]>=b.l&&p[0]<=b.r&&p[1]>=b.t&&p[1]<=b.b};
  const seen=e=>{const r=e?.getBoundingClientRect();return r&&r.width>4&&r.height>4&&getComputedStyle(e).visibility!=="hidden"&&onScreen([r.left+r.width/2,r.top+r.height/2])?r:null};
  function interesting(){
    for(const b of document.querySelectorAll(".arena #actions button:enabled,.arena #cardStage button:not(.card):enabled")){const r=seen(b);if(r)return [r.left-30,r.top+r.height/2]}
    const played=[...document.querySelectorAll("#cardStage .card")].map(seen).filter(Boolean).at(-1);if(played)return [played.right+24,played.top+22];
    const m=seen(document.getElementById("meter"));if(m)return [m.left-24,m.top+22];
    const a=document.getElementById("arena").getBoundingClientRect();return [a.left+a.width/2,a.top+a.height/2];
  }
  const clampIn=p=>{const b=bounds();return [Math.min(b.r,Math.max(b.l,p[0])),Math.min(b.b,Math.max(b.t,p[1]))]};
  const target=who=>{let t=rawTarget(who);if(!t||!onScreen(t))t=interesting();const [x,y]=dodge(t[0]-24,t[1]-21,48,42);return clampIn([x+24,y+21])};
  const rawTarget=who=>{
    // hover just beside the visible cards (the hand row itself spans the whole width)
    if(who===1){const r=document.querySelector(".performer-rival img")?.getBoundingClientRect();if(r?.width)return [r.right+14,r.top+r.height*.28]}
    const cards=[...document.querySelectorAll(who===0?"#hand .card":"#backs .back")].map(c=>c.getBoundingClientRect()).filter(r=>r.width);
    const box=cards.length?{left:Math.min(...cards.map(r=>r.left)),right:Math.max(...cards.map(r=>r.right)),top:Math.min(...cards.map(r=>r.top)),bottom:Math.max(...cards.map(r=>r.bottom))}:(who===0?el("hand"):el("backs"))?.getBoundingClientRect();
    if(!box||box.right-box.left<=0)return null;
    return who===0?[box.left-28,box.top+18]:[box.right+28,(box.top+box.bottom)/2];
  };
  const reducedMotion=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function place(p){pos=p;fly.style.translate=p[0]+"px "+p[1]+"px"}
  // one flight at a time: each starts from where the firefly actually is, so it never jumps
  let queue=Promise.resolve();
  const enqueue=job=>(queue=queue.then(job).catch(()=>{}));
  async function flyTo(who){
    const t=target(who);fly.dataset.who=who;
    if(!t)return;
    if(!pos||reducedMotion()||!fly.classList.contains("shown")){fly.classList.add("shown");place(t);return}
    const [x0,y0]=pos,[x1,y1]=t;
    if(Math.hypot(x1-x0,y1-y0)<40)return; // close enough: it just drifts over
    const mid=clampIn([(x0+x1)/2+(x1>x0?-60:60),Math.max(90,(y0+y1)/2-90)]);
    flying=true;fly.classList.add("traveling");
    await fly.animate([{translate:x0+"px "+y0+"px"},{translate:mid[0]+"px "+mid[1]+"px",offset:.5},{translate:x1+"px "+y1+"px"}],{duration:1100,easing:"ease-in-out",fill:"forwards"}).finished.catch(()=>{});
    fly.getAnimations().forEach(x=>{if(x.effect?.getKeyframes?.().some(k=>k.translate))x.cancel()});
    place(t);flying=false; // lands where the arc ends, then drifts to wherever the target has moved
    setTimeout(()=>{if(!flying)fly.classList.remove("traveling")},350/speed());
  }
  // the game waits for this before handing the turn over
  function ready(who){
    if(autoPlay||replaying())return Promise.resolve();
    return enqueue(async()=>{if(owner===who&&fly.classList.contains("shown"))return;owner=who;await flyTo(who)});
  }
  function update(){
    const live=S.phase!=="Game over"&&S.round>0&&!document.querySelector(".round-banner");
    if(!live){fly.classList.remove("shown");clearTimeout(timer);if(document.querySelector(".round-banner"))timer=setTimeout(update,400/speed());return}
    if(fly.classList.contains("shown")||flying)return;
    if(pos){fly.classList.add("shown");return} // reappears where it was; the next turn change flies it on
    const who=decision&&!decision.watch?0:1,t=target(who);
    if(t){owner=who;fly.dataset.who=who;fly.classList.add("shown");place(t)}
  }
  window.addEventListener("resize",()=>{if(owner!==null&&!flying){const t=target(owner);if(t)place(t)}});
  // between tales the firefly carries the Tribute grail across to the new dealer
  function carry(pot,from,to){return enqueue(()=>carryNow(pot,from,to))}
  async function carryNow(pot,from,to){
    const ghost=pot.cloneNode(true);ghost.removeAttribute("id");ghost.classList.add("grail-ghost");
    Object.assign(ghost.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
    document.body.append(ghost);pot.style.visibility="hidden";
    const grip=r=>[r.left+r.width/2,r.top-10]; // hovering just above the cup's rim
    const [ax,ay]=grip(from),[bx,by]=grip(to);
    flying=true;fly.classList.add("shown","traveling");
    const start=pos||[ax,ay-80];
    await fly.animate([{translate:start[0]+"px "+start[1]+"px"},{translate:ax+"px "+ay+"px"}],{duration:650,easing:"ease-in-out",fill:"forwards"}).finished.catch(()=>{});
    playSound("pick");
    const mid=[(ax+bx)/2,Math.max(90,Math.min(ay,by)-110)],dx=to.left-from.left,dy=to.top-from.top,lift=mid[1]-ay;
    await Promise.all([
      fly.animate([{translate:ax+"px "+ay+"px"},{translate:mid[0]+"px "+mid[1]+"px",offset:.5},{translate:bx+"px "+by+"px"}],{duration:1300,easing:"ease-in-out",fill:"forwards"}).finished.catch(()=>{}),
      ghost.animate([{translate:"0 0"},{translate:dx/2+"px "+lift+"px",offset:.5},{translate:dx+"px "+dy+"px"}],{duration:1300,easing:"ease-in-out",fill:"forwards"}).finished.catch(()=>{})
    ]);
    pot.style.visibility="";ghost.remove();playSound("slide");
    fly.getAnimations().forEach(x=>{if(x.effect?.getKeyframes?.().some(k=>k.translate))x.cancel()});place([bx,by]);owner=null;
    flying=false;setTimeout(()=>{if(!flying)fly.classList.remove("traveling")},350/speed());
  }
  return {update,carry,ready};
})();
function render(){renderTable();window.hideArrivals?.();Turnfly.update()}
Tutorial?.start();
persist();welcome().then(run).catch(err=>{console.error(err);el("prompt").textContent="Game interrupted";el("help").textContent="Start a new game to deal again.";el("actions").replaceChildren(act("New game",restart))});


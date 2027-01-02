"use strict";
const player = () => ({score:0,hand:[],show:[],stash:[],story:[],reserved:[],carry:[],used:[],pendingExchanges:[],skip:false});
const S={p:[player(),player()],stashCountsFromRound:1,inscribeOn31FromRound:1,pricesFromRound:1,cheapPricesFromRound:1,circleFromRound:1,doubleQuestFromRound:1,tributeStashFromRound:1,stashBreaksFromRound:1,enshrineStashFromRound:1,autoNextFromRound:1,twoFairies:true,fairiesToWin:1,shrineEndsNow:true,boonPayout:5,boonAI:true,suitLimitFromMove:0,shrinePlanFromMove:0,neutralBoonFromMove:0,boonPlanFromMove:0,oneBoonFromMove:0,boonCap:true,freeFairyFromMove:0,lockedCastleFromMove:0,rushAIFromMove:0,fairyLocked:null,castleClaimed:[false,false],lateLandings:[],fairyLastTale:true,noCap:true,castleEndgame:true,fairyRace:false,shrineSuddenFromMove:0,absolutePointsFromMove:0,firstShrineFromMove:0,firstShrine:null,landing:null,fairyEnd:null,fairyAnnounced:false,shrineEnd:null,shrineLastTale:true,shrineDone:[false,false],shrineBonus:[],lastTale:null,fairies:[0,0],fairyQueue:[],round:0,dealer:1,lead:0,over:false,phase:"Deal",seq:[],crib:[],deck:[],discard:[],prophecy:null,log:[],final:false,turn:0,countOwner:null,countCards:[],marked:[]};
const you = i => i===0?"You":"Your rival";
const own = i => i===0?"Your":"Your rival’s";
const total = ()=>S.seq.reduce((n,x)=>n+x.v,0);
const has=(i,c)=>S.p[i].story.includes(c);
// an enshrined ability that fires gets a moment in the spotlight (purely visual)
const uses=(i,c)=>{if(!has(i,c))return false;fired(i,c);return true};
// (display) every time a myth card does something, tallied for the winner screen's card tips; then its spotlight
function tally(i,c,kind,n=0){const t=((S.fired??=[{},{}])[i][c]??={});t[kind]=(t[kind]||0)+1;if(n)t.pts=(t.pts||0)+n}
function fired(i,c){tally(i,c,"fired");if(typeof spotlight==="function")spotlight(i,c)}
const remove=(a,c)=>{const ix=a.indexOf(c);if(ix<0)throw Error("Card missing: "+c);a.splice(ix,1);return c};
const opt=(id,label,weight=0,extra={})=>({id,label,weight,...extra});
const cardOpt=(c,weight=0,zone="hand")=>opt(c,cardName(c),weight,{c,zone});
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function shuffled(a){for(let j=a.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}
function say(s){S.log.push(s);if(S.log.length>150)S.log.shift()}
const savedAutoplay=localStorage.getItem("monomyth.autoplay");
// ("1x" is normal-speed autoplay; a bare "1" is an old save meaning 7×)
let autoplayRate=savedAutoplay==="1x"?1:savedAutoplay==="3"?3:savedAutoplay==="15"?15:savedAutoplay==="300"||savedAutoplay==="100"?300:["1","7"].includes(savedAutoplay)?7:0;
let watchBots=autoplayRate>0;
const speed=()=>autoplayRate||1;
let arenaEvent=()=>{};
// One marker on a line from your WIN (+WIN) to your rival's WIN (−WIN): the first to lead by WIN wins.
let WIN=50; // the fairy's track under the fairy-race rules: 30 in new games, 40 in older saves (set in ui.js)
// a fairy landing at the castle earns this (games saved before keep 20; set from the save in ui.js)
let castleAward=50;
// Fairy-race rules, locked in for new games (each save keeps the rules it started with; see the flags in ui.js):
// the fairy lands at a lead of 30 (S.track); instead of points, her storyteller gets a free enshrine phase (S.landEnshrine), and only she starts the Faerie Finale, two more tales;
// a monomyth (four-suit myth) adds 25 at the end of the game and never moves the fairy (S.monoAtEnd);
// before pegging everyone discards down to 5 (S.playKeep), and the Toast counts each player's best 5 played cards, stash plays included (S.toastKeep).
// Older saves: track 40, castle 40, the monomyth's 25 moves the fairy.
// Race-to-121 rules, locked in for new games (S.raceTo; the fairy code stays for older saves): no fairy lands (WIN is set out of reach in ui.js);
// every 💎 counts toward the final score. A tale in which someone reaches 121 is the last; then the monomyth bonuses (25 each)
// and Boons (up to 25 each) are added, and the higher total wins. A myth holds one Quest (S.oneQuest). The AI is the thrifty builder (below).
// Quests cost nothing and a shrine holds up to three; the AI stashes more freely. (Tuned by simulation.)
const decided={};
// Free-fairy rules (games saved before keep the old ones until this move): every full shrine earns 50, and in sudden death the fairy keeps flying
const freeFairy=()=>replayAt>=S.freeFairyFromMove;
function shrineAward(i){return S.fairyRace?25:freeFairy()||S.firstShrine===i?50:10}
// Locked-castle rules (games saved before keep the old ones until this move): once the fairy touches a castle she stays there,
// only 💎 scored after sudden death begins count (no head start from the fairy track), and the shrine bonus doesn't move the fairy
const lockedCastle=()=>replayAt>=S.lockedCastleFromMove;
// sudden death lasts two tales (fairy-race games saved before this rule keep one tale until this move)
const suddenTales=()=>S.fairyRace&&replayAt<S.twoTaleFromMove?1:2;
function startSuddenDeath(i){
  // (experiment, S.landEnshrine) the storyteller whose fairy lands gets a free enshrine phase at the start of the next tale
  if(S.landEnshrine&&S.fairyEnd!=null)S.freeEnshrineFor=S.fairyEnd;
  S.landing={scores:S.p.map(p=>p.score),by:i,track:S.fairyEnd==null?(lockedCastle()?[0,0]:[Math.max(0,S.lead),Math.max(0,-S.lead)]):[i===0?castleAward:0,i===1?castleAward:0]};
  // (fairy race; games saved before keep the old rule until this move) a monomyth bonus already paid still counts in the final score
  if(S.fairyRace&&!S.monoAtEnd&&replayAt>=S.monomythScoreFromMove)S.landing.mono=[0,1].map(k=>S.shrineDone[k]&&!S.shrineBonus.includes(k)?shrineAward(k):0);
  S.lastTale=S.round+suddenTales();
}
const scoreSources=[{},{}];
// (display only) each scoring event behind those totals, for the breakdown tooltips
const scoreItems=[{},{}];
function resetSourcesAtLanding(side,overshoot=0){
  for(const i of [0,1])scoreItems[i]={};
  if(S.castleEndgame&&S.fairyEnd==null&&lockedCastle()){for(const i of [0,1])scoreSources[i]={};return}
  for(const i of [0,1])scoreSources[i]={[S.castleEndgame&&S.fairyEnd!=null?"Castle landing":"Fairy track"]:S.landing.track?.[i]??(i===side?WIN:0)};
  if(overshoot)scoreSources[S.landing.by]["Castle overshoot"]=overshoot;
  for(const k of [0,1])if(S.landing.mono?.[k])scoreSources[k]["Monomyth"]=S.landing.mono[k];
}
function score(i,n,why,source="Pegging",items){
  // (display only) a Quest that scores, or a Boon that pays, flies from its shrine in celebration
  if(n>0)for(const it of items||[{why,n}]){const c=S.p[i].story.find(c=>suit(c)===2&&it.why==="Quest "+name(c)||source==="Boons"&&suit(c)===3&&it.why===cardName(c));if(c!=null){tally(i,c,suit(c)===2?"scored":"paid",it.n??n);if(typeof celebrate==="function")celebrate(i,c)}}
  scoreSources[i][source]=(scoreSources[i][source]||0)+n;
  (scoreItems[i][source]??=[]).push(...(items||[{why,n}]));
  S.p[i].score+=n;
  // no cap (new games): the lead keeps counting past the palace; older games cap it at ±WIN
  if(S.castleEndgame && !S.landing && S.phase!=="Game over"){
    S.lead=Math.max(-WIN,Math.min(WIN,S.lead+(i===0?n:-n)));
    if(Math.abs(S.lead)===WIN){
      S.fairyEnd=S.lead>0?0:1;S.castleClaimed[S.fairyEnd]=true;S.fairyLocked=S.fairyEnd;
      startSuddenDeath(S.fairyEnd);resetSourcesAtLanding(S.fairyEnd);
      say(own(S.fairyEnd)+" fairy reached the castle! "+(suddenTales()===1?"One more tale.":"Two more tales."));
    }
  }else if(S.castleEndgame&&S.landing&&S.phase!=="Game over"&&freeFairy()){
    // sudden death: points count in full, and the fairy keeps flying with the lead; reaching a castle still earns the bonus (once per side)
    // (locked-castle rules: a fairy at a castle stays there, and the shrine bonus doesn't move her)
    if(!(lockedCastle()&&(S.fairyLocked!=null||source==="Monomyth"))){
    S.lead=Math.max(-WIN,Math.min(WIN,S.lead+(i===0?n:-n)));
    const side=S.lead>0?0:1;
    if(Math.abs(S.lead)===WIN&&!S.castleClaimed[side]){
      S.castleClaimed[side]=true;S.lateLandings.push(side);if(lockedCastle())S.fairyLocked=side;
      say(own(side)+" fairy reached the castle!");score(side,castleAward,"fairy reached the castle","Castle landing");
    }
    }
  }else if(!S.castleEndgame||!S.landing){
    if(S.noCap)S.lead+=i===0?n:-n;
    else if(!(S.over&&Math.abs(S.lead)===WIN&&S.phase!=="Game over"))S.lead=Math.max(-WIN,Math.min(WIN,S.lead+(i===0?n:-n)));
  } // a fairy at a palace stays put
  if(!S.castleEndgame&&(S.noCap?Math.abs(S.lead)>=WIN&&S.fairyEnd==null:Math.abs(S.lead)===WIN)&&S.phase!=="Game over"){
    // reaching the end of the road wins that side a fairy; the road starts again from the middle. Two fairies win.
    if(S.fairyLastTale){
      // the first fairy to reach a palace starts the final tale (like a full shrine); she stays there while the lead holds
      if(S.fairyEnd==null){const side=S.lead>0?0:1;S.fairyEnd=side;
        // (display) the final score reads: 50 for the fairy, plus what each side scores after she lands (any overshoot counts for the scorer)
        S.landing={scores:[S.p[0].score,S.p[1].score],by:i,over:Math.abs(S.lead)-WIN};if(S.noCap)resetSourcesAtLanding(side,S.landing.over);if(S.lastTale==null)S.lastTale=S.round+1;say(own(side)+" fairy reached the palace!")}
    }else if(S.twoFairies){
      const side=S.lead>0?0:1;S.fairies[side]++;
      say(own(side)+" "+(side?"wins":"win")+" a fairy ("+S.fairies[side]+" of "+S.fairiesToWin+").");
      // the winning fairy stays at the palace (the score is not reset); an earlier fairy goes home and the road starts again
      if(S.fairies[side]>=S.fairiesToWin)S.over=true;else{S.fairyQueue.push(side);S.lead=0}
    }else S.over=true;
  }
  say(own(i)+" "+why+" · "+(n>=0?"+":"")+n);
  if(S.phase==="Toast" && n>=4)arenaEvent(i,"cheer",own(i)+" "+why+" scores "+n+".");
}
function currentScore(i){
  if(S.raceTo)return S.p[i].score; // (race-to-121 rules) every 💎 counts
  const land=S.landing;
  if(land&&(S.castleEndgame||S.noCap)){
    const track=land.track?.[i]??(i===(S.castleEndgame?land.by:S.fairyEnd)?WIN:0);
    const overshoot=!S.castleEndgame&&i===land.by?land.over:0;
    return track+(land.mono?.[i]||0)+S.p[i].score-land.scores[i]+overshoot;
  }
  if(S.castleEndgame&&S.phase!=="Game over")return Math.max(0,i===0?S.lead:-S.lead);
  return S.p[i].score;
}
function canSpend(i,pts){
  // (saves from the brief no-debt rule) a stash is paid from 💎 already scored; (new games) debt is allowed and goes to the rival (payStash)
  if(S.noDebt)return S.p[i].score>=pts;
  if(S.debtToRival)return true;
  let lead=S.lead;
  if(S.castleEndgame&&S.landing){
    if(replayAt>=S.absolutePointsFromMove)return true;
    // Reconstruct the old moving lead for choices already recorded in a save.
    lead+=S.p[0].score-S.landing.scores[0]-(S.p[1].score-S.landing.scores[1]);
  }
  return i===0?lead-pts>-WIN:lead+pts<WIN;
}
function hitLabel([kind,n]){
  if(kind==="shrine")return "Monomyth";
  if(kind==="run")return "Run of "+n;
  if(kind==="set")return ({2:"Pair",6:"Three of a kind",12:"Four of a kind"})[n]||"Set";
  if(kind==="31")return "Thirty-one";
  return kind[0].toUpperCase()+kind.slice(1);
}
// Stashing a card costs its Enshrine price (games saved before this rule paid the combo's value until their next round).
// Paying for a stash. (new games, S.debtToRival) a score never drops below 0: whatever you can't pay from your own 💎 goes to your rival instead.
function payStash(i,price,why){
  if(!price)return;
  if(!S.debtToRival){score(i,-price,why,"Stash costs");return}
  const own=Math.min(price,Math.max(0,S.p[i].score)),debt=price-own;
  if(own)score(i,-own,why,"Stash costs");
  if(debt){score(1-i,debt,you(i)+" paid in debt","Debt");say(you(i)+" went into debt: "+you(1-i).toLowerCase()+" gained "+debt+"💎.")}
}
// (display) the price on a stash button: past your 💎, the rest is shown going to your rival
function priceTag(i,price){if(!price)return " · free";const own=S.debtToRival?Math.min(price,Math.max(0,S.p[i].score)):price,debt=price-own;return (own?" · −"+own:"")+(debt?" · "+(i?"you":"rival")+" +"+debt:"")}
function stashCost(c,g){return S.round>=S.enshrineStashFromRound?inscriptionPrice(c):g.pts}
// (before the first tale is dealt, cards show the first tale's prices)
function inscriptionPrice(c){const round=Math.max(1,S.round);return round<S.pricesFromRound?1:(S.fairyRace?racePrices:round>=S.cheapPricesFromRound?cheapPrices:inscriptionPrices)[suit(c)]}
function canAddToShrine(i,c){
  const s=suit(c);
  // a shrine holds one card of each suit, one Boon included (games saved before keep any number of Boons until this move)
  // (fairy-race rules: up to three Quests)
  if(S.fairyRace&&s===2)return S.p[i].story.filter(card=>suit(card)===2).length<(S.oneQuest?1:3);
  return replayAt<S.suitLimitFromMove||s===3&&replayAt<S.oneBoonFromMove||!S.p[i].story.some(card=>suit(card)===s);
}
function affordableCards(i,stash){return stash.filter(c=>canAddToShrine(i,c)&&inscriptionPrice(c)<stash.length)}
function enshrineShortfall(i,stash){
  if(!stash.length)return "Your stash is empty. You need a card to enshrine and other stashed cards to pay for it.";
  const eligible=stash.filter(c=>canAddToShrine(i,c));
  if(!eligible.length)return "Your myth already holds each of these suits."+(replayAt<S.oneBoonFromMove?" Only Boons can be enshrined more than once.":"");
  const cheapest=eligible.reduce((a,b)=>inscriptionPrice(a)<=inscriptionPrice(b)?a:b);
  const price=inscriptionPrice(cheapest),missing=price+1-stash.length;
  return cardName(cheapest)+" is your cheapest card to enshrine. It costs "+price+" other stash "+(price===1?"card":"cards")+". You need "+missing+" more.";
}
function pull(){if(!S.deck.length)S.deck=shuffled(S.discard.splice(0));return S.deck.pop()}
// src: the myth card that caused the draw ({who,c}); the cards visit it on their way (see "draw" in arena.js)
function draw(i,n,src=null){
  const p=S.p[i];if(p.skip){p.skip=false;say(you(i)+" skipped a draw.");return}
  const dest=S.phase==="Toast"?p.carry:p.hand;
  const cards=[];for(let j=0;j<n;j++){const c=pull();if(c!=null){dest.push(c);cards.push(c)}}
  if(cards.length)return arenaEvent(i,"draw","",{cards,src,later:dest===p.carry});
}
// what all of a player's enshrined Boons would pay at the end, for a given stash and shrine
function boonPay(i,stash,story){const p={...S.p[i],stash,story},rate=boonPlan()?boonRate:S.boonPayout;return story.filter(x=>suit(x)===3).reduce((n,b)=>n+(boonPlan()?boonAward(b,p):rate*boonValue(b,p)),0)}
// the change in that payout if this happens (cards added to / taken from the stash, cards enshrined)
function boonGain(i,{add=[],drop=[],enshrine=[]}={}){
  const p=S.p[i],now=boonPay(i,p.stash,p.story);
  const stash=[...p.stash.filter(x=>!drop.includes(x)&&!enshrine.includes(x)),...add],story=[...p.story,...enshrine];
  return boonPay(i,stash,story)-now;
}
// Boon-aware AI weighs a Boon point at the end a bit below a point now (the end may be far off): 2 weight units per point
const BOON_W=2;
// Older saves replay their original weights until the recorded move boundary.
const legacyBoonWeights=()=>S.neutralBoonFromMove>0&&replayAt<S.neutralBoonFromMove;
// Boon-planning AI: it weighs what its enshrined Boons will pay at the end, at their real rate (games saved before keep the Boon-blind AI until this move, so replays match)
const boonPlan=()=>replayAt>=S.boonPlanFromMove;
// what a Boon would add if it were enshrined, beyond what it pays just by sitting in the stash
function boonPotential(i,c){
  if(suit(c)!==3||!canAddToShrine(i,c))return 0;
  const inStash=S.p[i].stash.includes(c);
  return Math.max(0,boonGain(i,{enshrine:[c]})-(inStash?0:boonGain(i,{add:[c]})));
}
// weight of holding this card in the stash: what it makes the Boons pay now, plus half of a Boon's own promise (it still has to be paid for)
function boonHold(i,c){
  const inStash=S.p[i].stash.includes(c);
  return BOON_W*((inStash?-boonGain(i,{drop:[c]}):boonGain(i,{add:[c]}))+boonPotential(i,c)/2);
}
// The AI plays a balanced game until it leads by RUSH_LEAD before sudden death, then rushes the fairy to the castle:
// it values 💎 scored in tales twice as much and nearly stops stashing and building. (Simulations: this beat every fixed
// strategy tried. Games saved before this AI keep the old one until this move, so replays match.)
const RUSH_LEAD=15;
function rushing(i){return replayAt>=S.rushAIFromMove&&S.castleEndgame&&!S.landing&&(i===0?S.lead:-S.lead)>=RUSH_LEAD}
// (fairy-race rules: until sudden death it stashes more freely, thrift 1.5 instead of 3)
// (race-to-121 rules) the thrifty builder: every 💎 counts, so it pays for a stash only when the card is worth more than its price,
// pegs a little less eagerly and never rushes (by simulation it beat the fairy-race AI 70% of games under these rules)
const aiPeg=i=>S.raceTo?3:rushing(i)?8:4,aiThrift=i=>S.raceTo?4:rushing(i)?20:S.fairyRace&&!S.landing?1.5:3,aiShrine=i=>S.raceTo?1:rushing(i)?0.2:1;
function shrineProgress(i,c){return aiShrine(i)*shrineProgressBase(i,c)}
function shrineProgressBase(i,c){
  if(!S.castleEndgame||replayAt<S.shrinePlanFromMove)return 0;
  const built=new Set(S.p[i].story.map(suit));
  // (fairy-race rules: a second or third Quest is worth a little, about 3💎)
  if(built.has(suit(c)))return S.fairyRace&&suit(c)===2&&S.p[i].story.filter(x=>suit(x)===2).length<3?4*3:0;
  // Pegging values an immediate point at four weight units.
  if(built.size===3)return 4*(S.fairyRace?25:freeFairy()||!S.shrineDone.some(Boolean)?50:10);
  return 4*(built.size+1);
}
function stashPotential(i,cards){
  return cards.reduce((best,c)=>Math.max(best,shrineProgress(i,c)/(1+Math.max(0,inscriptionPrice(c)+1-cards.length))),0);
}
function worthBase(i,c){const p=S.p[i],s=suit(c);return shrineProgress(i,c)+(p.story.some(x=>suit(x)===s)?0:5)+[2,3,2,2][s]+(c===16||c===19?3:0)}
function worth(i,c){
  const p=S.p[i],s=suit(c),base=worthBase(i,c);
  if(boonPlan())return base+boonHold(i,c);
  if(!legacyBoonWeights())return base;
  if(S.boonAI)return base+BOON_W*boonGain(i,{add:p.stash.includes(c)?[]:[c]})+(s===3?Math.min(6,S.boonPayout*boonValue(c,p)):0);
  return base+(s===3?Math.min(5,boonValue(c,p)):0);
}
const best=(opts)=>opts.reduce((a,b)=>b.weight>a.weight?b:a);
// (display) cfg.why: the myth card whose ability is asking, shown large beside the question; cfg.show: other cards to show with it, [{c,tag}]
async function choose(i,title,help,options,cfg={}){
  const n=cfg.n||1;
  // (display only) who is choosing, for the adventure map's highlight
  S.chooser=i;if(S.raceTo&&typeof Adventure!=="undefined"&&!autoPlay&&!replaying())Adventure.paint();
  if(S.over)throw decided;
  if(!options.length)return n===1?null:[];
  let answer;
  const told=typeof Tutorial!=="undefined"?Tutorial?.answer(i,title,options):null; // (tutorial) a scripted choice
  if(told&&i===0){answer=told;historyMoves.push(answer);replayAt++}
  else if(i===1 || autoPlay){
    if(i===1&&!autoPlay&&!replaying())await Turnfly.ready(1); // the firefly reaches the rival before they act
    answer=told || cfg.bot || [...options].sort((a,b)=>b.weight-a.weight).slice(0,n).map(x=>x.id);
    if(autoPlay&&i===0){historyMoves.push(answer);replayAt++} // (quick sim) your side's moves are saved, so the game replays after a reload
    if(i===1 && !autoPlay && !replaying() && (cfg.count||cfg.shrine)){ // (no single-combo view: the Toast always shows every combo)
      decision={title,help,options,n,...cfg,watch:true};render();await pause(cfg.count?950:650);decision=null;
    }
    if(i===1 && !replaying() && !autoPlay && S.phase==="Pegging" && cfg.pace){render();await pause(340)}
  }else if(replaying()){answer=historyMoves[replayAt++]}
  else if(watchBots){
    // autoplay: the same AI plays your side too, at table pace, and its moves are saved like yours
    await Turnfly.ready(0);
    answer=cfg.bot || [...options].sort((a,b)=>b.weight-a.weight).slice(0,n).map(x=>x.id);
    if(cfg.count||cfg.shrine){decision={title,help,options,n,...cfg,watch:true};render();await pause(cfg.count?950:650);decision=null}
    else if(S.phase==="Pegging"&&cfg.pace){render();await pause(340)}
    else await pause(250);
    historyMoves.push(answer);replayAt++;persist();
  }
  else{
    await Turnfly.ready(0); // ...and reaches you before you choose
    answer=await getDecision({title,help,options,n,...cfg});
    historyMoves.push(answer);replayAt++;persist();
  }
  return n===1?answer[0]:answer;
}
async function yes(i,title,help,weight=1,cfg={}){
  return (await choose(i,title,help,[opt(true,"Use ability",weight),opt(false,"Pass",0)],cfg))===true;
}
async function takeCards(i,title,help,list,n,zone="hand",bot,cfg={}){
  if(n<=0)return [];
  if(list.length<=n)return [...list];
  const res=await choose(i,title,help,list.map(c=>cardOpt(c,0,zone)),{n,bot,...cfg});
  return n===1?[res]:res;
}
function reserve(i,n){for(let k=0;k<n;k++){let c=pull();if(c!=null)S.p[i].reserved.push(c)}}
// (new games, S.stashMax) a stash holds at most four cards: stashing a fifth discards one already there
// (cards picked during a Toast join the stash when it ends, so they count already)
const stashFull=i=>S.stashMax!=null&&S.p[i].stash.length+(S.countOwner===i?S.marked.length:0)>=S.stashMax;
// AI: what a full stash loses by taking another card
const stashLoss=i=>stashFull(i)?Math.min(...S.p[i].stash.map(c=>worth(i,c)),...(S.countOwner===i?S.marked.map(c=>worth(i,c)):[])):0;
// Choose the stashed card that makes way for c. Resolves false if the player thinks better of it (only when stashing is their choice).
async function makeRoom(i,c,optional=false){
  const p=S.p[i],marked=S.countOwner===i?S.marked:[];
  const out=await choose(i,"Your stash is full","A stash holds "+S.stashMax+" cards. Choose one to discard for the "+cardName(c)+".",
    [...[...p.stash,...marked].map(x=>cardOpt(x,-worth(i,x),"stash")),...(optional?[opt("cancel","Keep my stash",-1e9)]:[])],{why:c,room:true});
  if(out==="cancel")return false;
  if(p.stash.includes(out))S.discard.push(remove(p.stash,out));else remove(marked,out);
  say(you(i)+" discarded "+cardName(out)+" from a full stash.");return true;
}
async function gainStash(i,c){
  if(S.stashMax!=null&&S.p[i].stash.length>=S.stashMax)await makeRoom(i,c);
  S.p[i].stash.push(c);
  const trigger=[22,18,24,23][suit(c)];
  if(uses(i,trigger)){
    const before=S.p[i].carry.length;
    draw(i,1,{who:i,c:trigger});
    if(S.p[i].carry.length>before)say(you(i)+" earned an extra card for the next tale.");
  }
}
function checkFinal(i){
  const st=S.p[i].story;
  // a shrine of every suit ends the story on the spot: the higher score wins (games saved before this rule finish the tale instead)
  // a shrine of every suit: +10, and one more tale after this one (then the higher score wins)
  if(S.shrineLastTale){
    if(!S.shrineDone[i]&&new Set(st.map(suit)).size===4){
      if(S.castleEndgame&&!S.shrineDone.some(Boolean)&&replayAt>=S.firstShrineFromMove)S.firstShrine=i;
      S.shrineDone[i]=true;S.shrineBonus.push(i);
      if(S.castleEndgame&&!S.landing&&!S.fairyRace&&replayAt>=S.shrineSuddenFromMove){S.shrineEnd=i;startSuddenDeath(i);if(S.firstShrine==null)delete S.landing.track;resetSourcesAtLanding(i)}
      if(!S.castleEndgame&&S.lastTale==null){S.lastTale=S.round+1;S.shrineEnd=i}say("Monomyth!")}
    if(!S.castleEndgame&&!S.final&&st.length>=6&&S.lastTale==null){S.final=true;say(you(i)+" completed a story. This is the final tale.")}
    return;
  }
  if(S.shrineEndsNow&&!S.over&&new Set(st.map(suit)).size===4){S.over=true;S.shrineEnd=i;say("Monomyth!");return}
  if(!S.final&&(st.length>=6||new Set(st.map(suit)).size===4)){S.final=true;say(you(i)+" completed a story. This is the final tale.")}
}
// `back` puts the card back where it came from, if the 3 of Abyss enshrines the prophecy in its place
async function enshrine(i,c,seen=new Set(),back=x=>S.p[i].stash.push(x)){
  const p=S.p[i];
  // (newer games) the 3 of Abyss: the prophecy instead of this card, which goes back where it was. What was paid stays paid.
  if(S.threeInstead&&has(i,15)&&!seen.has(15)&&S.prophecy!=null&&canAddToShrine(i,S.prophecy)&&S.deck.length){
    seen.add(15);
    if(await yes(i,"Enshrine the prophecy instead?","The prophecy joins your myth in place of the "+cardName(c)+", which goes back where it was. The seer reveals a new prophecy.",inscriptionPrice(S.prophecy)>=inscriptionPrice(c)?1:-1,{why:15,show:[{c:S.prophecy,tag:"Prophecy"},{c,tag:"Enshrining"}]})){
      fired(i,15);const old=S.prophecy;S.prophecy=pull();back(c);await enshrine(i,old,seen);return;
    }
  }
  p.story.push(c);say(you(i)+" enshrined "+cardName(c)+".");checkFinal(i);
  const shown=arenaEvent(i,"inscription",you(i)+" enshrined "+cardName(c)+".");
  while(S.shrineBonus.length){const k=S.shrineBonus.shift();await shown;await arenaEvent(k,"shrine-complete",S.castleEndgame&&S.shrineEnd===k?"Faerie Finale · Two more tales":S.lastTale===S.round+1&&S.shrineEnd===k?"One more tale":S.monoAtEnd?"+"+shrineAward(k)+"💎 at the end of the game":"");if(S.monoAtEnd)continue;const points=shrineAward(k);score(k,points,"Monomyth","Monomyth");await arenaEvent(k,"peg-award","",{hits:[["shrine",points]]})}
  if(!S.shrineLastTale&&S.shrineEnd!=null){await shown;await arenaEvent(i,"shrine-complete","");throw decided}
  // An individual trigger resolves once within a single chain of enshrinements.
  // (new games) the 4 of Abyss also triggers on its own enshrinement
  if(c===16&&S.abyssSelf&&!seen.has(16)){seen.add(16);fired(i,16);if(await yes(i,"Draw three cards?","Your 4 of Abyss triggered.",1,{why:16}))await draw(i,3,{who:i,c:16})}
  // (new games) the 3 and K of Abyss trigger on any enshrine; the 7 of Abyss no longer triggers here at all
  // (new games) the 8 of Abyss pays 3💎 for every card you enshrine, itself included
  if(S.abyssV2&&has(i,20)){fired(i,20);score(i,3,"8 of Abyss","Enshrine bonus")}
  const trigs=S.abyssV2?[...(suit(c)===0?[16]:[]),...(suit(c)===3?[25]:[]),15]:[[16,19,25,15][suit(c)]];
  for(const trig of trigs){
  if(!has(i,trig)||seen.has(trig)||trig===15&&S.threeInstead)continue;
  seen.add(trig);fired(i,trig);
  if(trig===16){if(await yes(i,"Draw three cards?","Your 4 of Abyss triggered.",1,{why:16}))await draw(i,3,{who:i,c:16})}
  if(trig===19){if(await yes(i,"Reserve four cards?","Your 7 of Abyss sends them to your stash at the Toast.",1,{why:19}))reserve(i,4)}
  // (new games) the K of Abyss, on enshrining a Boon: your next Tribute scores twice
  if(trig===25 && S.abyssV2 && await yes(i,"Score your next Tribute twice?","Your K of Abyss doubles your next Tribute.",1,{why:25})){p.doubleTribute=true;say(you(i)+" will score "+own(i).toLowerCase()+" next Tribute twice.")}
  if(trig===25 && !S.abyssV2 && p.stash.length && await yes(i,"Bring your stash into hand?",S.abyssV2?"Skip your next draw and draw three cards.":"Skip your next draw and reserve three cards for the Toast.",p.stash.length<3?1:-1,{why:25})){
    // (new games) the K of Abyss draws its three cards now instead of reserving them for the Toast
    p.hand.push(...p.stash.splice(0));p.skip=true;if(S.abyssV2)await draw(i,3,{who:i,c:25});else reserve(i,3);
  }
  if(trig===15 && S.prophecy!=null && canAddToShrine(i,S.prophecy) && S.deck.length && await yes(i,"Enshrine the prophecy?","The prophecy joins your myth for free, and the seer reveals a new one from the deck.",1,{why:15,show:[{c:S.prophecy,tag:"Prophecy"}]})){
    const old=S.prophecy;S.prophecy=pull();await enshrine(i,old,seen);
  }
  }
}
async function build(i){
  const stash=S.p[i].stash,available=affordableCards(i,stash);
  if(!available.length)return;
  const target=await choose(i,"Enshrine","",available.map(c=>{
    // Boon-aware: also count how enshrining it changes what the Boons pay (it leaves the stash, joins the shrine)
    const option=cardOpt(c,boonPlan()?worthBase(i,c)+BOON_W*boonGain(i,{enshrine:[c]}):legacyBoonWeights()&&S.boonAI?worth(i,c)+BOON_W*boonGain(i,{enshrine:[c]}):worth(i,c),"stash");
    option.label+=" · cost "+inscriptionPrice(c);
    return option;
  }),{shrine:true});
  const price=inscriptionPrice(target),others=stash.filter(c=>c!==target);
  const payment=!price?[]:await choose(i,"Enshrine "+cardName(target)+" · "+price+(price===1?" card":" cards"),"",others.map(c=>cardOpt(c,boonPlan()?-worthBase(i,c)+BOON_W*(boonGain(i,{enshrine:[target],drop:[c]})-boonGain(i,{enshrine:[target]})-boonPotential(i,c)/2):legacyBoonWeights()&&S.boonAI?-worth(i,c)+BOON_W*(boonGain(i,{enshrine:[target],drop:[c]})-boonGain(i,{enshrine:[target]})):-worth(i,c),"stash")),{n:price,shrine:true,target});
  const paid=price===1?[payment]:payment;
  for(const c of paid)S.discard.push(remove(stash,c));
  await enshrine(i,remove(stash,target));
}
// (experiment) a free enshrine phase: enshrine any stashed cards the myth has room for, paying nothing
async function freeEnshrine(i){
  const p=S.p[i];let n=0;
  // (experiment, S.landEnshrine==="paid") instead: enshrine as many cards as you can pay for, at the usual prices
  if(S.landEnshrine==="paid"){while(affordableCards(i,p.stash).length&&await yes(i,"Enshrine a card?","Your fairy reached the castle: enshrine as many cards as you can pay for.")){n++;await build(i)}return n}
  for(;;){
    const ok=p.stash.filter(c=>canAddToShrine(i,c));if(!ok.length)break;
    const c=await choose(i,"Free enshrine","Your fairy reached the castle: enshrine stashed cards for free.",[...ok.map(c=>cardOpt(c,1+Math.max(0,worth(i,c))/1000,"stash")),opt("done","Done",0)],{shrine:true,free:true});
    if(c==="done"||c==null)break;
    n++;S.freeEnshrined=n;await enshrine(i,remove(p.stash,c));
  }
  return n;
}
// (fairy race; games saved before keep the old rule until this move) extra cards are a choice, not a bigger hand:
// before the Tribute discards, a hand over 6 (plus any cards owed to the Tribute) is discarded down, and a Tribute over 4 is trimmed by its owner;
// cards drawn after that, before play, are trimmed again so everyone plays at most S.playKeep (4 unless set).
const handCap=()=>S.fairyRace&&replayAt>=S.handCapFromMove;
// (fairy race; games saved before keep the old rule until this move) stash plays score while pegging but sit out the Toast
// (newer games) instead, the hand counted in the Toast is chosen down to 4, and stash plays may be among them
const toastFour=()=>S.fairyRace&&replayAt>=S.toastFourFromMove;
const stashOutOfToast=()=>S.fairyRace&&replayAt>=S.stashToastFromMove&&!toastFour();
// AI: which cards to drop so the best 4-card keep (after its usual Tribute pair) scores most
function keepValue(cards,dealer){const pair=cards.length>4?discardPlan(cards,dealer):[];return groups(cards.filter(c=>!pair.includes(c)),null).reduce((n,g)=>n+g.pts,0)}
function trimPlan(cards,over,value){
  let best=-Infinity,drop=cards.slice(0,over);
  const pick=(start,k,acc)=>{if(!k){const v=value(cards.filter(c=>!acc.includes(c)));if(v>best){best=v;drop=[...acc]}return}
    for(let j=start;j<=cards.length-k;j++){acc.push(cards[j]);pick(j+1,k-1,acc);acc.pop()}};
  pick(0,over,[]);return drop;
}
async function trimHand(i,keep,title,stashable=false){
  const p=S.p[i],over=p.hand.length-keep;if(over<=0)return;
  // (experiment, S.stashOne) only one of the cards trimmed before boasting may be stashed each tale; the rest are discarded
  const one=stashable===true&&S.stashOne,full=!!stashable&&stashFull(i),left=one&&S.trimStashed[i]!==S.round;
  const stashValue=c=>canSpend(i,inscriptionPrice(c))?Math.max(0,worth(i,c)-aiThrift(i)*inscriptionPrice(c)-stashLoss(i)):0;
  const gone=await takeCards(i,title,"You hold "+p.hand.length+" cards. Choose "+over+(stashable==="free"?" to stash.":" to discard.")+(one?left?over===1?" You may stash it instead, for its Enshrine price.":" You may stash one of them, for its Enshrine price.":" You already stashed a card before boasting this tale.":stashable&&stashable!=="free"?" You may stash them instead, for their Enshrine price.":"")+(full?" Your stash is full, so a new card replaces one.":""),p.hand,over,"hand",trimPlan(p.hand,over,stashable
    // (free stash) keep the 5 that would count best in the Toast, plus what the trimmed cards are worth in the stash
    ?one?kept=>groups(kept,S.prophecy,false,p.story).reduce((n,g)=>n+g.pts,0)+(left?Math.max(0,...p.hand.filter(c=>!kept.includes(c)).map(stashValue)):0)/aiThrift(i)
    :kept=>groups(kept,S.prophecy,false,p.story).reduce((n,g)=>n+g.pts,0)+p.hand.filter(c=>!kept.includes(c)).reduce((n,c)=>n+(stashable==="free"?worth(i,c):canSpend(i,inscriptionPrice(c))?Math.max(0,worth(i,c)-aiThrift(i)*inscriptionPrice(c)):0),0)/aiThrift(i)
    :cards=>keepValue(cards,S.dealer===i)));
  let stashed=0;
  if(one){
    for(const c of gone)remove(p.hand,c);
    const can=left?gone.filter(c=>canSpend(i,inscriptionPrice(c))):[],room=p.stash.length<5;
    const pickd=can.length?await choose(i,gone.length===1?"Stash or discard "+cardName(gone[0])+"?":"Stash one card?","Stashing costs its Enshrine price."+(gone.length>1?" The rest are discarded.":""),
      [...can.map(c=>opt(c,"Stash "+(gone.length===1?name(c):cardName(c))+priceTag(i,inscriptionPrice(c)),room&&stashValue(c)>0?stashValue(c):-1,{c,zone:"hand"})),opt("discard",gone.length===1?"Discard":"Discard all",0)]):"discard";
    for(const c of gone)if(c!==pickd)S.discard.push(c);
    if(pickd!=="discard"&&full&&!await makeRoom(i,pickd,true))S.discard.push(pickd);
    else if(pickd!=="discard"){const c=pickd;S.trimStashed[i]=S.round;payStash(i,inscriptionPrice(c),"stash of "+name(c));await gainStash(i,c);stashed++;await arenaEvent(i,"stash-fly","",{c,ids:[c]})}
  }else for(const c of gone){
    remove(p.hand,c);
    // (experiment, S.dealStash) a card trimmed before pegging may go to the stash instead, for its Enshrine price in 💎, as in the Toast
    // (experiment, S.dealStash==="free") every trimmed card is stashed, free
    if(stashable==="free"){await gainStash(i,c);stashed++;await arenaEvent(i,"stash-fly","",{c,ids:[c]});continue}
    const price=inscriptionPrice(c);
    if(stashable&&canSpend(i,price)){
      const keepIt=worth(i,c)-aiThrift(i)*price,room=p.stash.length<5;
      const act=await choose(i,"Stash or discard "+cardName(c)+"?","Stashing costs its Enshrine price.",[opt("stash","Stash "+name(c)+priceTag(i,price),room&&keepIt>0?1:-1,{c,zone:"hand"}),opt("discard","Discard",0)]);
      if(act==="stash"){payStash(i,price,"stash of "+name(c));await gainStash(i,c);stashed++;await arenaEvent(i,"stash-fly","",{c,ids:[c]});continue}
    }
    // (new games, no debt) you still see the stash you can't afford, greyed out, beside Discard
    else if(stashable&&S.noDebt&&i===0)await choose(i,"Stash or discard "+cardName(c)+"?","Stashing it costs "+price+"💎 and you have "+Math.max(0,S.p[i].score)+"💎.",[opt("stash","Stash "+name(c)+" · needs "+price+"💎",-1e9,{c,zone:"hand",disabled:true}),opt("discard","Discard",0)]);
    S.discard.push(c);
  }
  say(you(i)+" trimmed "+over+" down to "+keep+(stashed?", stashing "+stashed:"")+".");
}
function discardPlan(cards,dealer){
  let bestScore=-Infinity,pair=cards.slice(0,2);
  for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
    let kept=cards.filter((_,k)=>k!==i&&k!==j),a=cards[i],b=cards[j];
    let v=groups(kept,null).reduce((n,g)=>n+g.pts,0)+(dealer?1:-1)*(Number(rank(a)===rank(b))*1.6+Number(value(a)+value(b)===15)*1.6+Number(rank(a)===5||rank(b)===5));
    if(v>bestScore){bestScore=v;pair=[a,b]}
  }
  return pair;
}
async function deal(){
  if(S.round)await arenaEvent(S.dealer,"collect");
  // (draws it triggers wait for the coming deal, like draws during the Toast)
  if(S.freeEnshrineFor!=null){const k=S.freeEnshrineFor,was=S.phase;S.freeEnshrineFor=null;S.phase="Toast";await freeEnshrine(k);S.phase=was}
  S.round++;S.dealer=1-S.dealer;S.phase="Deal";S.turn=1-S.dealer;S.seq=[];S.crib=[];S.prophecy=null;S.discard=[];S.countOwner=null;S.marked=[];S.countCards=[];
  await arenaEvent(S.dealer,"round-start","",{round:S.round});
  if(typeof Tutorial!=="undefined")Tutorial?.opening();
  // (new games) each storyteller starts with a random Quest in their stash: a Quest is free to enshrine, so a 31 in the first tale is never wasted
  if(S.round===1&&S.startQuest&&!S.p.some(p=>p.stash.length)){
    for(const p of S.p){const pool=Array.from({length:52},(_,c)=>c).filter(c=>suit(c)===2&&!S.p.some(q=>q.stash.includes(c)));p.stash.push(pool[Math.floor(random()*pool.length)])}
    say("Each storyteller begins with a Quest in their stash: you hold "+cardName(S.p[0].stash[0])+".");
  }
  const locked=new Set(S.p.flatMap(p=>[...p.stash,...p.story,...p.carry]));
  S.deck=shuffled(Array.from({length:52},(_,i)=>i).filter(c=>!locked.has(c)));
  if(typeof Tutorial!=="undefined"&&Tutorial)S.deck=Tutorial.rig(S.deck); // (tutorial) a stacked deck
  if(S.deck.length<13){say("The deck is exhausted. Both stories are scored.");S.final=true;return false}
  for(const p of S.p){p.show=[];p.hand=p.carry.splice(0);p.used=[];p.pendingExchanges=[]}
  for(let j=0;j<6;j++)for(const i of [1-S.dealer,S.dealer])S.p[i].hand.push(pull());
  // (new games) the Hearth is the deal suit: each Hearth in your myth deals you one extra card
  // (newer games) the Abyss does too
  const extras=[]; // shown after the six are dealt: each visits the myth card that dealt it
  if(S.hearthDeal)for(const i of [1-S.dealer,S.dealer])for(const c of S.p[i].story)if(suit(c)===0||suit(c)===1&&S.abyssDeal){const x=pull();if(x!=null){S.p[i].hand.push(x);tally(i,c,"dealt");extras.push({i,c:x,src:c})}}
  await arenaEvent(S.dealer,"deal","",{extras});
  say("Tale "+S.round+" · "+own(S.dealer).toLowerCase()+" Tribute.");
  const extra=[0,0],predict=[null,null];
  for(const i of [1-S.dealer,S.dealer]){
    const p=S.p[i];
    if(uses(i,3)&&await yes(i,"Use the 4 of Hearth?","Both storytellers get dealt two extra cards.",1,{why:3})){const src={who:i,c:3};await Promise.all([draw(i,2,src),draw(1-i,2,src)])}
    // (new games) the 7 of Hearth deals two: keep each whose colour (red Hearth/Boon, black Abyss/Quest; the cards just name the suits) is in your stash, discard the rest
    if(S.sevenColor){
      const red=c=>S.suitSevens?suit(c):suit(c)===0||suit(c)===3; // (new games: the suit itself must match)
      if(uses(i,6)&&await yes(i,"Use the 7 of Hearth?",rule(6),1,{why:6})){
        const cards=[],lost=[];
        for(let k=0;k<2;k++){const c=pull();if(c==null)break;cards.push(c);if(p.stash.some(x=>red(x)===red(c)))p.hand.push(c);else{S.discard.push(c);lost.push(c)}}
        if(cards.length)await arenaEvent(i,"draw","",{cards,lost,src:{who:i,c:6}});
      }
    }else if(uses(i,6)&&await yes(i,"Use the 7 of Hearth?","Get dealt an extra card. Keep it only if its suit is in your stash.",1,{why:6})){
      let c=pull();if(c!=null){if(p.stash.some(x=>suit(x)===suit(c)))p.hand.push(c);else S.deck.unshift(c)}
    }
    if(uses(i,11)){await draw(i,1,{who:i,c:11});if(!S.queenDraw)extra[i]++} // (new games: the Queen of Hearth just draws; saves keep her extra Tribute card)
    if(p.stash.length&&uses(i,12)){
      const c=await choose(i,"Name a stashed rank","Choose a stashed card. You take every card of that rank from your rival’s hand, and they get dealt replacements.",p.stash.map(c=>cardOpt(c,0,"stash")),{why:12});
      const other=S.p[1-i].hand,matching=other.filter(x=>rank(x)===rank(c));
      for(const x of matching)p.hand.push(remove(other,x));await draw(1-i,matching.length,{who:i,c:12});
    }
    // (new games) the A of Hearth adds only to your own Tribute: it doesn't fire on your rival's deal
    if(S.ownTributeAce&&S.dealer!==i){}
    else if(uses(i,0)&&S.fairyRace){
      // fairy-race rules: the extra Tribute cards come from the top of the deck, not your hand; your rival still draws that many
      const n=await choose(i,"Extra Tribute cards?","From the top of the deck. Your rival gets dealt that many extra cards.",[0,1,2].filter(n=>n<=S.deck.length).map(n=>opt(n,String(n),S.dealer===i?n:-n)),{ability:0,why:0});
      const added=[];for(let k=0;k<n;k++){const c=pull();if(c!=null){S.crib.push(c);added.push(c)}}
      if(added.length)await arenaEvent(i,"tribute-in","",{ids:added,fromDeck:true});
      await draw(1-i,n,{who:i,c:0});
    }else if(uses(i,0)){
      let options=[0,1,2].filter(n=>p.hand.length-extra[i]-n>=2);
      extra[i]+=await choose(i,"Extra Tribute cards?","",options.map(n=>opt(n,String(n),S.dealer===i?n:-n)),{ability:0,why:0});
      await draw(1-i,extra[i]-Number(has(i,11)&&!S.queenDraw),{who:i,c:0});
    }
  }
  for(const i of [0,1]){
    // (play hand of 5: just the one discard, before pegging)
    if(handCap()&&(S.playKeep??4)<5&&!S.dealStash){ // (stashing extras: they wait for the stash step before pegging)
    const cap=(S.playKeep??4)+2+extra[i];await trimHand(i,cap,"Discard down to "+cap)}
    const p=S.p[i],n=Math.min(2+extra[i],p.hand.length),bot=n===2?discardPlan(p.hand,S.dealer===i):undefined;
    const tossed=await takeCards(i,"Choose your discards","",p.hand,n,"hand",bot);
    for(const c of tossed)S.crib.push(remove(p.hand,c));
    await arenaEvent(i,"tribute-in","",{ids:tossed}); // the cards fly into the Tribute grail
  }
  for(const i of [1-S.dealer,S.dealer])if(S.p[i].hand.length&&uses(i,5))predict[i]=await choose(i,"Reveal a hand card","Tap a card in your hand to reveal it. If the prophecy matches its suit, draw a card; its rank, draw two.",S.p[i].hand.map(c=>cardOpt(c)),{why:5});
  S.prophecy=pull()??null;S.trimStashed??=[0,0];
  if(S.prophecy!=null){
    say("The prophecy is "+cardName(S.prophecy)+".");
    await arenaEvent(S.dealer,"prophecy","The seer reveals "+cardName(S.prophecy)+".");
    if(rank(S.prophecy)===11){score(S.dealer,2,"heels","Heels");await arenaEvent(S.dealer,"board","",{ids:[S.prophecy]})}
    for(const i of [1-S.dealer,S.dealer]){
      let p=S.p[i],c=predict[i];
      if(c!=null)await draw(i,Number(suit(c)===suit(S.prophecy))+2*Number(rank(c)===rank(S.prophecy)),{who:i,c:5});
      if(p.stash.length&&uses(i,1)&&await yes(i,"Swap the prophecy?","Put one of your stashed cards in the prophecy’s place. The prophecy goes to your stash.",1,{why:1,show:[{c:S.prophecy,tag:"Prophecy"}]})){
        c=await choose(i,"New prophecy","Choose a stashed card to become the new prophecy. The old one goes to your stash.",p.stash.map(x=>cardOpt(x,0,"stash")),{why:1,show:[{c:S.prophecy,tag:"Prophecy"}]});
        remove(p.stash,c);p.stash.push(S.prophecy);S.prophecy=c;
      }
      if(p.stash.length&&uses(i,4)&&await yes(i,"Exchange your hand?","Take one to five cards from your stash as your new hand. Your current hand goes to your stash.",-1,{why:4})){
        let max=Math.min(5,p.stash.length),n=await choose(i,"How many cards?","How many stashed cards will be your new hand?",Array.from({length:max},(_,j)=>opt(j+1,String(j+1),j)),{ability:4,why:4});
        let picked=await takeCards(i,"Choose your new hand","Choose the stashed cards that become your new hand.",p.stash,n,"stash",undefined,{why:4});
        picked.forEach(x=>remove(p.stash,x));p.stash.push(...p.hand);p.hand=picked;
        // (new games) the stash keeps its limit: choose what to discard
        const extra=S.stashMax!=null?p.stash.length-S.stashMax:0;
        if(extra>0)for(const x of await takeCards(i,"Your stash is full","A stash holds "+S.stashMax+" cards. Choose "+extra+" to discard.",p.stash,extra,"stash",[...p.stash].sort((a,b)=>worth(i,a)-worth(i,b)).slice(0,extra),{why:4}))S.discard.push(remove(p.stash,x));
      }
      if(p.hand.length>=2&&S.p[1-i].hand.length>=2&&uses(i,8)&&await yes(i,"Exchange two cards?","Offer two hand cards for two random cards from your rival.",1,{why:8})){
        const offer=await takeCards(i,"Offer two cards","Tap two cards in your hand to give your rival. You get two random cards from theirs.",p.hand,2,"hand",undefined,{why:8});
        let other=S.p[1-i].hand,received=shuffled([...other]).slice(0,2);
        for(const x of received)p.hand.push(remove(other,x));for(const x of offer)other.push(remove(p.hand,x));
      }
      if(S.deck.length&&uses(i,10)&&await yes(i,"Reveal a second prophecy?","See the next card of the deck, then keep either one as the prophecy.",1,{why:10,show:[{c:S.prophecy,tag:"Prophecy"}]})){
        const next=pull(),old=S.prophecy;
        S.prophecy=await choose(i,"Prophecy","Choose which card to keep as the prophecy. The other goes to the bottom of the deck.",[old,next].map(x=>({...cardOpt(x,0,"table"),tag:x===old?"Prophecy":"New card"})),{why:10});
        S.deck.unshift(S.prophecy===old?next:old);
      }
    }
  }
  return true;
}
async function onPeg(i,c,hits){
  const p=S.p[i];
  if(S.abyssV2){
    // (new games) the 2 of Abyss (prophecy's rank) and 7 of Abyss (prophecy's colour) stash the top card of the deck right away
    const red=x=>S.suitSevens?suit(x):suit(x)===0||suit(x)===3; // (new games: the suit itself must match)
    if(S.prophecy!=null&&rank(c)===rank(S.prophecy)&&uses(i,14)){const x=pull();if(x!=null){await gainStash(i,x);say(you(i)+" stashed the top card of the deck (2 of Abyss).")}}
    // (new games) the 7 of Abyss works once per tale
    if(S.prophecy!=null&&red(c)===red(S.prophecy)&&!(S.sevenOnce&&S.p[i].used.includes(19))&&(S.sevenMay?has(i,19)&&(S.deck.length||S.discard.length)&&await yes(i,"Stash the top card of the deck?","Your 7 of Abyss: once per tale, free.",1,{why:19}):true)&&uses(i,19)){if(S.sevenOnce)S.p[i].used.push(19);const x=pull();if(x!=null){await gainStash(i,x);say(you(i)+" stashed the top card of the deck (7 of Abyss).")}}
  }else if(S.prophecy!=null&&rank(c)===rank(S.prophecy)&&uses(i,14)&&await yes(i,"Reserve the top card of the deck?","Your 2 of Abyss adds it to your stash at the Toast.",1,{why:14,show:[{c:S.prophecy,tag:"Prophecy"}]}))reserve(i,1);
  // (fairy-race rules: the A, 5 and 9 of Abyss exchange right away, not on your next 31)
  const onlyOn31=!S.fairyRace&&S.round>=S.inscribeOn31FromRound;
  for(const [kind,ability,targetSuit] of [["run",13,0],["fifteen",17,3],["31",20,1],["set",21,2]]){
    if(ability===20&&S.abyssV2)continue; // (new games: the 8 of Abyss pays on enshrines instead)
    if(!has(i,ability)||!hits.some(h=>h[0]===kind))continue;
    fired(i,ability);
    p.pendingExchanges.push({ability,targetSuit});
    if(onlyOn31 && total()!==31)say(cardName(ability)+" earned an exchange for "+own(i).toLowerCase()+" next 31.");
  }
  if(onlyOn31 && total()!==31)return;
  for(const {ability,targetSuit} of p.pendingExchanges.splice(0)){
    const possible=p.story.filter(x=>suit(x)===targetSuit);
    // (new games) no hand card is discarded to pay for the exchange
    if(!has(i,ability)||!possible.length||(!S.abyssV2&&!p.hand.length)||!S.deck.some(x=>suit(x)===targetSuit))continue;
    fired(i,ability);
    if(!await yes(i,"Exchange an enshrined card?",(S.abyssV2?"":"Discard a hand card. ")+"Return a built "+suits[targetSuit]+" to hand and enshrine the next one from the top of the deck.",-1,{why:ability,show:possible.map(x=>({c:x,tag:"In your myth"}))}))continue;
    if(!S.abyssV2){let cost=await choose(i,"Abyss · discard","Tap a card in your hand to discard.",p.hand.map(x=>cardOpt(x)),{why:ability});S.discard.push(remove(p.hand,cost))}
    let target=await choose(i,"Return an enshrined card","Choose the "+suits[targetSuit]+" that returns to your hand. The top "+suits[targetSuit]+" of the deck takes its place.",possible.map(x=>cardOpt(x,0,"story")),{why:ability});
    p.hand.push(remove(p.story,target));
    const idx=S.deck.map(suit).lastIndexOf(targetSuit);await enshrine(i,S.deck.splice(idx,1)[0],new Set(),x=>S.deck.push(x));
  }
}
async function playPeg(i,c,v,source){
  const p=S.p[i];remove(p[source],c);
  p.show.push(c);
  if(source==="stash" && (S.round<S.stashCountsFromRound||stashOutOfToast()))S.legacyStashPlays.push(c);
  const hits=taleHits(i,c,v);S.seq.push({c,v,i});S.last=i;
  say(you(i)+" played "+name(c)+(source==="stash"?" from stash":"")+" for "+total()+".");
  for(const [label,n] of hits)score(i,n,label,label.startsWith("Quest ")?"Quest":"Pegging");
  const points=hits.reduce((sum,hit)=>sum+hit[1],0);
  const big=total()===31||points>=3;
  await arenaEvent(i,big?"cheer":"play",you(i)+" played "+name(c)+" for "+total()+(points?" (+"+points+")":"")+".",{c,source});
  if(v>0)await arenaEvent(i,"count-rise");
  if(hits.length)await arenaEvent(i,"peg-award","",{hits});
  await onPeg(i,c,hits);
  if(S.round>=S.inscribeOn31FromRound && total()===31 && affordableCards(i,p.stash).length){
    const action=await choose(i,"31!","",[opt("build","Enshrine a card",1),opt("pass","Pass")]);
    if(action==="build")await build(i);
  }else if(total()===31 && S.round>=S.circleFromRound){
    await choose(i,"31! No card to enshrine",enshrineShortfall(i,p.stash),[opt("continue","Enshrine nothing")]);
  }
}
function taleHits(i,c,v){
  const hits=pegScore(S.seq,c,v);
  if(S.round<S.circleFromRound)return hits;
  const played=[...S.seq.map(play=>rank(play.c)),rank(c)];
  for(const quest of S.p[i].story.filter(x=>suit(x)===2)){
    const pattern=questPairs[quest%13], tail=played.slice(-pattern.length);
    if(tail.length===pattern.length&&pattern.every(n=>tail.includes(n)))hits.push(["Quest "+name(quest),questAward(quest)]);
  }
  return hits;
}
function pegOptions(i,source,delta=0){
  return S.p[i][source].flatMap(c=>{
    const v=value(c)+delta;if(v<1||v>10||v+total()>31)return [];
    const pts=taleHits(i,c,v).reduce((n,h)=>n+h[1],0);
    const remaining=source==="stash"?S.p[i].stash.filter(x=>x!==c):S.p[i].stash;
    const ready=S.round>=S.inscribeOn31FromRound&&v+total()===31?affordableCards(i,remaining):[];
    const buildValue=ready.reduce((best,x)=>Math.max(best,shrineProgress(i,x)+(boonPlan()?BOON_W*Math.max(0,boonGain(i,{enshrine:[x]})):0)),0);
    const lostPotential=source==="stash"?stashPotential(i,S.p[i].stash)-stashPotential(i,remaining)+(boonPlan()?boonHold(i,c):0):0;
    return [opt(source+c+(delta?"/"+delta:""),name(c),pts*aiPeg(i)+(ready.length?12:0)+buildValue-lostPotential+(source==="hand"?4:-2)-(total()+v===21?1:0),{c,zone:source,v,source})];
  });
}
async function pegTurn(i){
  const p=S.p[i];let built=false,hand=false,stash=false,played=false;
  while(true){
    let options=[];
    if(!hand)options.push(...pegOptions(i,"hand"));
    if(!stash || S.round>=S.circleFromRound)options.push(...pegOptions(i,"stash"));
    if(S.round<S.inscribeOn31FromRound&&!played&&!built&&p.stash.length>=2&&(replayAt<S.suitLimitFromMove||affordableCards(i,p.stash).length))options.push(opt("build","Enshrine a card",27));
    if(!hand){
      for(const [card,amount] of [[7,1],[9,2]]){
        if(has(i,card)&&!p.used.includes(card)&&[-amount,amount].some(d=>pegOptions(i,"hand",d).length))options.push(opt("adjust"+card,"Use "+cardName(card),Math.max(0,...[-amount,amount].flatMap(d=>pegOptions(i,"hand",d)).filter(o=>total()+o.v===31&&affordableCards(i,p.stash).some(c=>shrineProgress(i,c)>0)).map(o=>o.weight)),{adjust:card,amount,ability:card}));
      }
      if(has(i,2)&&!p.used.includes(2)&&p.hand.length&&S.deck.length&&value(S.deck[S.deck.length-1])+total()<=31)
        options.push(opt("blind","Use 3 of Hearth",0,{ability:2}));
    }
    const must=options.some(o=>o.source==="hand");
    if(!must)options.push(opt("end",played?"No thanks":"Go",hand?2:-1));
    if(played && !options.some(o=>o.id!=="end"))break;
    const forcedGo=options.length===1&&options[0].label==="Go";
    if(forcedGo){
      await choose(i,"Go","",options,{pace:true,peg:true,goOnly:true});
      if(i===1)await arenaEvent(1,"go-pop");
      break;
    }
    const title=hand?"Add card from stash?":"Your boast",help="";
    const picked=await choose(i,title,help,options,{pace:true,peg:true}),a=options.find(o=>o.id===picked);
    if(picked==="end"){if(i===1&&!played)await arenaEvent(1,"go-pop");break}
    if(picked==="build"){await build(i);built=true;continue}
    let action=a;
    if(a.adjust!=null)fired(i,a.adjust);
    if(picked==="blind")fired(i,2);
    if(a.adjust!=null){
      const choices=[-a.amount,a.amount].flatMap(d=>pegOptions(i,"hand",d)).map(o=>({...o,zone:"table",label:name(o.c)+" as "+o.v}));
      const which=await choose(i,"Adjust a boasting value","Choose the card to boast, and its changed value.",choices,{why:a.adjust});
      action=choices.find(o=>o.id===which);p.used.push(a.adjust);
    }
    if(picked==="blind"){
      const old=await choose(i,"Return a hand card","Tap a card in your hand to put on the bottom of the deck. You boast the top card of the deck instead.",p.hand.map(c=>cardOpt(c)),{why:2});
      const c=pull();S.deck.unshift(remove(p.hand,old));p.hand.push(c);p.used.push(2);action={source:"hand",v:value(c),c};
    }
    await playPeg(i,action.c,action.v,action.source);played=true;
    if(action.source==="hand")hand=true;else stash=true;
    if(total()===31||(S.round<S.circleFromRound&&hand&&stash))break;
  }
  return played;
}
async function pegging(){
  if(handCap()){
    // the Tribute holds 4: its owner keeps the best
    if(S.crib.length>4){const over=S.crib.length-4,d=S.dealer,gone=await takeCards(d,"Trim the Tribute","The Tribute holds "+S.crib.length+" cards. Choose "+over+" to discard.",S.crib,over,"tribute",trimPlan(S.crib,over,cards=>groups(cards,null,true).reduce((n,g)=>n+g.pts,0)));
      for(const c of gone)S.discard.push(remove(S.crib,c));say(own(d)+" Tribute was trimmed to 4.")}
    // cards drawn since the Tribute discards (the prophecy's draws) are a choice too: everyone plays 4
    // (new games) a stash trigger that draws during this trim (6, 10, J, Q of Abyss) means trimming again; stashing then can draw again, and so on
    for(const i of [1-S.dealer,S.dealer]){do{await trimHand(i,S.playKeep??4,(S.dealStash==="free"?"Stash down to ":S.dealStash?"Keep ":"Discard down to ")+(S.playKeep??4),S.dealStash==="free"?"free":!!S.dealStash)}while(S.retrim&&S.p[i].hand.length>(S.playKeep??4))}
  }
  S.phase="Pegging";S.legacyStashPlays=[];S.last=null;let i=1-S.dealer,passed=[false,false];
  while(S.p.some(p=>p.hand.length)){
    S.turn=i;
    if(!passed[i]){
      const played=await pegTurn(i);if(!played){passed[i]=true;say(you(i)+" called go.")}
    }
    const finished=S.p.every(p=>!p.hand.length);
    if(total()===31||passed.every(Boolean)||finished){
      if(total()!==31&&S.last!=null){
        const why=finished?"last card":"go";
        score(S.last,1,why);
        await arenaEvent(S.last,"peg-award","",{hits:[[why,1]]});
      }
      i=S.last==null?1-i:1-S.last;S.seq=[];passed=[false,false];S.last=null;
      await arenaEvent(i,"count-reset");
      if(finished)break;
    }else i=1-i;
  }
  // Replay an older count with the rules that produced its recorded choices.
  // (new games, too: a card played from the stash scores while pegging but isn't counted in the Toast)
  if(S.round<S.stashCountsFromRound||stashOutOfToast()){
    for(const p of S.p)p.show=p.show.filter(c=>!S.legacyStashPlays.includes(c));
    S.discard.push(...S.legacyStashPlays);
  }
  S.legacyStashPlays=[];
  // a counted hand of more than S.toastKeep (stash plays included) keeps its best for the Toast; the rest are discarded
  if(toastFour())for(const i of [1-S.dealer,S.dealer]){
    const keep=S.toastKeep??4,p=S.p[i],over=p.show.length-keep;if(over<=0)continue;
    const toastValue=cards=>groups(cards,S.prophecy,false,p.story).reduce((n,g)=>n+g.pts,0);
    const gone=await takeCards(i,"Keep "+keep+" for the Toast","You played "+p.show.length+" cards. Choose "+over+" to discard; the other "+keep+" are counted.",p.show,over,"toast",trimPlan(p.show,over,toastValue));
    for(const c of gone)S.discard.push(remove(p.show,c));
    say(you(i)+" kept "+keep+" cards for the Toast.");
  }
}
async function countHand(i,cards,crib){
  const p=S.p[i];S.countOwner=i;S.countCards=[...cards];S.countCrib=crib;S.marked=[];
  const pending=groups(cards,S.prophecy,crib,crib?[]:p.story);
  // (display only) every combo stays on the table; handled ones are stamped Scored / Stashed / Broken
  S.toastAll=[...pending];S.toastDone=new Map();
  const label=crib?"Tribute":"hand";
  // (new games) a Tribute doubled by the K of Abyss: every combo in it scores twice (the next Tribute you count uses it up)
  const k=crib&&p.doubleTribute?2:1;if(crib)p.doubleTribute=false;if(k===2)say(own(i)+" Tribute scores twice.");
  // The Tribute's owner may stash from its combos too (games saved before this rule keep the old one until the next round).
  const stashable=!crib||S.round>=S.tributeStashFromRound;
  if(!pending.length){await arenaEvent(i,"empty-toast","");say(own(i)+" "+label+" scored zero.");return}
  while(pending.length){
    const opts=pending.map((g,j)=>{
      const eligible=!stashable?[]:g.ids.filter(c=>cards.includes(c)&&!S.marked.includes(c));
      return opt(j,g.label,g.pts,{g,eligible});
    });
    const canStash=opts.filter(o=>o.eligible.some(c=>canSpend(i,stashCost(c,o.g))));
    let aiChoice="all";
    const shrineNeeded=c=>shrineProgress(i,c)>0&&!p.stash.some(x=>suit(x)===suit(c))||boonPlan()&&boonHold(i,c)>=BOON_W*boonRate;
    const room=p.stash.length+S.marked.length<5&&!stashFull(i);
    const candidates=room?canStash:canStash.filter(o=>o.eligible.some(c=>shrineNeeded(c)&&canSpend(i,stashCost(c,o.g))&&(!stashFull(i)||worth(i,c)-aiThrift(i)*stashCost(c,o.g)>stashLoss(i))));
    if(stashable&&candidates.length){
      // stashing a card also breaks every other combo it belongs to (from the round this rule applies)
      const broken=(c,o)=>S.round>=S.stashBreaksFromRound?pending.filter((g,k)=>k!==o.id&&g.ids.includes(c)).reduce((n,g)=>n+g.pts,0):0;
      const value=o=>o.eligible.reduce((m,c)=>Math.max(m,worth(i,c)-aiThrift(i)*stashCost(c,o.g)-aiThrift(i)*broken(c,o)),-1e9)-aiThrift(i)*o.g.pts;
      aiChoice=candidates.sort((a,b)=>value(b)-value(a))[0].id;
    }else if(stashable&&p.stash.length+S.marked.length<4&&pending.length>1)aiChoice=best(opts).id;
    const sum=pending.reduce((n,g)=>n+g.pts,0);
    for(const o of [...opts])opts.push(opt("score-"+o.id,"Score "+o.g.pts*k+"💎",0,{scoreFor:o.id}));
    opts.push(opt("all","Score all "+sum*k+"💎"+(k>1?" (×2)":""),0));
    const j=await choose(i,own(i)+(crib?" Tribute Toast":" Toast"),"",opts,{count:true,bot:[aiChoice]});
    const settle=ids=>arenaEvent(i,"board","",{ids});
    if(j==="all"){pending.forEach(g=>S.toastDone.set(g,"Scored"));score(i,sum*k,label,crib?"Tribute":"Hand",pending.map(g=>({why:g.label+(k>1?" ×2":""),n:g.pts*k})));await settle(pending.flatMap(g=>g.ids));break}
    const direct=opts.find(o=>o.id===j&&o.scoreFor!=null);
    if(direct){const [g]=pending.splice(direct.scoreFor,1);S.toastDone.set(g,"Scored");score(i,g.pts*k,g.label+(k>1?" ×2":""),crib?"Tribute":"Hand");await settle(g.ids);continue}
    const {g,eligible}=opts[j],choices=[opt("score","Score "+g.pts*k+"💎",0)];
    // (display only) which other combos this card would break, so the player can be warned first
    const breaks=c=>S.round>=S.stashBreaksFromRound?pending.filter((x,k)=>k!==j&&x.ids.includes(c)).map(x=>({label:x.label,pts:x.pts})):[];
    for(const c of eligible)if(canSpend(i,stashCost(c,g)))choices.push(opt(c,"Stash "+name(c)+priceTag(i,stashCost(c,g)),worth(i,c)-aiThrift(i)*stashCost(c,g)-stashLoss(i),{c,zone:"count",cost:stashCost(c,g),breaks:breaks(c)}));
    let help="";
    if(stashable&&!eligible.length)help="Every card here is already reserved.";
    else if(stashable&&!eligible.some(c=>canSpend(i,stashCost(c,g))))help="Too costly to stash.";
    if(stashable)choices.push(opt("back","Choose another combo",-100));
    const act=await choose(i,g.label,help,choices,{combo:g});
    if(act==="back")continue;
    if(act==="score"){S.toastDone.set(g,"Scored");score(i,g.pts*k,g.label+(k>1?" ×2":""),crib?"Tribute":"Hand");await settle(g.ids)}
    else{
      if(stashFull(i)&&!await makeRoom(i,act,true))continue;
      // the card goes to the stash at once (shown there while the Toast goes on); the rest of the combo is spent
      pending.splice(j,1);S.marked.push(act);S.toastDone.set(g,"Stashed");
      // a stashed card can't be used again: any other combo it was part of falls apart
      if(S.round>=S.stashBreaksFromRound)for(let k=pending.length-1;k>=0;k--)if(pending[k].ids.includes(act)){say(own(i)+" "+pending[k].label+" broke.");S.toastDone.set(pending[k],"Broken");pending.splice(k,1)}
      await arenaEvent(i,"stash-fly","",{c:act,ids:g.ids});
      payStash(i,stashCost(act,g),"stash of "+name(act));await settle([act]);continue;
    }
    pending.splice(j,1);
  }
  {const kept=S.marked;S.marked=[];for(const c of kept)await gainStash(i,c)}
}
async function countRound(){
  S.phase="Toast";
  await arenaEvent(0,"toast","The villagers gather and raise their cups.");
  for(const i of [1-S.dealer,S.dealer]){
    const p=S.p[i];for(const c of p.reserved.splice(0)){await gainStash(i,c);say(you(i)+" stashed the reserved "+name(c)+".")}
    await countHand(i,p.show,false);
  }
  await countHand(S.dealer,S.crib,true);S.countOwner=null;S.countCards=[];S.marked=[];
}
async function announceFairy(){
  // a fairy that reaches a castle during sudden death: just the bonus, the tales left stay as they are
  while(S.lateLandings.length){const side=S.lateLandings.shift();await arenaEvent(side,"shrine-complete","+"+castleAward+"💎",{title:"The fairy reached "+(side?"your rival’s":"your")+" palace!"})}
  if(S.fairyEnd==null||S.fairyAnnounced)return;S.fairyAnnounced=true;
  await arenaEvent(S.fairyEnd,"shrine-complete",S.castleEndgame?(S.landEnshrine?"Free enshrine":"+"+castleAward+"💎")+" · "+(suddenTales()===1?"One more tale":"Two more tales"):S.lastTale===S.round+1?"One more tale":"",{title:"The fairy reached "+(S.fairyEnd?"your rival’s":"your")+" palace!"});
}
async function run(){
  try{
    while(!S.final&&!S.over){
      if(!await deal())break;
      await pegging();if(S.over)break;await announceFairy();
      await countRound();await announceFairy();
      // (display) each tale's closing scores and sources, for the winner screen's points-per-tale chart
      (S.taleLog??=[]).push({tale:S.round,dealer:S.dealer,score:S.p.map(p=>p.score),src:scoreSources.map(s=>({...s}))});
      if(typeof Tutorial!=="undefined")await Tutorial?.tale(); // (tutorial) the fourth tale is the last
      // (race-to-121 rules) a tale in which someone reaches the goal is the last one
      if(S.raceTo&&!S.final&&Math.max(S.p[0].score,S.p[1].score)>=S.raceTo){
        S.final=true;S.raceEnd=S.p[0].score>=S.p[1].score?0:1;
        say(you(S.raceEnd)+" reached the Dragon’s Den at "+S.p[S.raceEnd].score+"💎!");
        await arenaEvent(S.raceEnd,"shrine-complete","Monomyths and Boons are added next",{title:(S.raceEnd?"Your rival reached ":"You reached ")+"the Dragon’s Den!",dragon:true});
      }
      if(S.lastTale!=null&&S.round>=S.lastTale)S.final=true;
      if(!S.final&&!S.over){
        S.phase="Round end";
        // the next round starts by itself (games saved before this rule keep the "Deal next round" button until it applies)
        if(S.round>=S.autoNextFromRound)await arenaEvent(0,"round-end","");
        else await choose(0,"Tale "+S.round+" complete","",[opt("next","Next tale",1)],{autoNext:true});
      }
    }
  }catch(err){if(err!==decided)throw err}
  // a fairy reaching a palace wins outright, even during the extra tale after a shrine
  const fairyWon=S.twoFairies&&Math.max(...S.fairies)>=S.fairiesToWin,reached=fairyWon||S.over&&S.shrineEnd==null;
  S.phase="Game over";S.countOwner=null;S.countCards=[];S.marked=[];
  // completing a shrine of every suit is worth 10
  if(!S.shrineLastTale&&S.shrineEnd!=null){score(S.shrineEnd,10,"Monomyth","Monomyth");await arenaEvent(S.shrineEnd,"peg-award","",{hits:[["shrine",10]]})}
  // (new games) each monomyth adds its bonus now, at the end, so it never moved the fairy
  if(S.monoAtEnd)for(const i of S.lead>0?[1,0]:[0,1])if(S.shrineDone[i]){score(i,shrineAward(i),"Monomyth","Monomyth");await arenaEvent(i,"peg-award","",{hits:[["shrine",shrineAward(i)]]})}
  // Boons are scored at every ending, a fairy's included (after she lands, the trailing side's Boons first, so the cap can't swallow any)
  S.boonPaid=[[],[]]; // (display only) each Boon's payout, for the winner screen
  for(const i of S.lead>0?[1,0]:[0,1])for(const c of S.p[i].story)if(suit(c)===3){
    const n=boonAward(c,S.p[i]);S.boonPaid[i].push({c,n});if(!n)continue;
    score(i,n,cardName(c),"Boons");await arenaEvent(i,"board","",{ids:[c]});
  }
  const margin=S.castleEndgame&&S.landing?currentScore(0)-currentScore(1):S.lead;
  if(S.raceTo)say(margin===0?"A tie!":(margin>0?"You win":"Your rival wins")+" by "+Math.abs(margin)+"💎");
  else if((S.shrineEnd!=null||S.fairyEnd!=null)&&!fairyWon){
    say(margin===0?"A tie!":(margin>0?"You win":"Your rival wins")+" by "+Math.abs(margin)+"💎");
  }else if(S.twoFairies){
    const margin=(S.fairies[0]-S.fairies[1])*1000+S.lead;
    say(margin===0?"The storytellers tied.":(margin>0?"You won":"Your rival won")+" the tale"+(reached?(S.fairiesToWin===1?" by winning the fairy.":" with two fairies."):S.fairies[0]!==S.fairies[1]?" with more fairies ("+Math.max(...S.fairies)+" to "+Math.min(...S.fairies)+").":" by "+Math.abs(S.lead)+" on the road."));
  }else say(S.lead===0?"The storytellers tied.":(S.lead>0?"You won":"Your rival won")+" the tale"+(reached?" by reaching "+WIN+".":" by "+Math.abs(S.lead)+"."));
  arenaEvent(fairyWon?(S.fairies[0]>S.fairies[1]?0:1):margin>=0?0:1,"finale",S.log.at(-1));
  finishGame();
}

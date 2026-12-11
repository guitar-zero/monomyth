"use strict";
const player = () => ({score:0,hand:[],show:[],stash:[],story:[],reserved:[],carry:[],used:[],pendingExchanges:[],skip:false});
const S={p:[player(),player()],stashCountsFromRound:1,inscribeOn31FromRound:1,pricesFromRound:1,circleFromRound:1,doubleQuestFromRound:1,round:0,dealer:1,phase:"Deal",seq:[],crib:[],deck:[],discard:[],prophecy:null,log:[],final:false,turn:0,countOwner:null,countCards:[],marked:[]};
const you = i => i===0?"You":"Your rival";
const own = i => i===0?"Your":"Your rival’s";
const total = ()=>S.seq.reduce((n,x)=>n+x.v,0);
const has=(i,c)=>S.p[i].story.includes(c);
const remove=(a,c)=>{const ix=a.indexOf(c);if(ix<0)throw Error("Card missing: "+c);a.splice(ix,1);return c};
const opt=(id,label,weight=0,extra={})=>({id,label,weight,...extra});
const cardOpt=(c,weight=0,zone="hand")=>opt(c,cardName(c),weight,{c,zone});
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function shuffled(a){for(let j=a.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}
function say(s){S.log.push(s);if(S.log.length>150)S.log.shift()}
let arenaEvent=()=>{};
function score(i,n,why){
  S.p[i].score+=n;say(own(i)+" "+why+" · "+(n>=0?"+":"")+n);
  if(S.phase==="Toast" && n>=4)arenaEvent(i,"cheer",own(i)+" "+why+" scores "+n+".");
}
function inscriptionPrice(c){return S.round<S.pricesFromRound?1:inscriptionPrices[suit(c)]}
function affordableCards(stash){return stash.filter(c=>inscriptionPrice(c)<stash.length)}
function enshrineShortfall(stash){
  if(!stash.length)return "Your stash is empty. You need a card to enshrine and other stashed cards to pay for it.";
  const cheapest=stash.reduce((a,b)=>inscriptionPrice(a)<=inscriptionPrice(b)?a:b);
  const price=inscriptionPrice(cheapest),missing=price+1-stash.length;
  return cardName(cheapest)+" is your cheapest card to enshrine. It costs "+price+" other stash "+(price===1?"card":"cards")+". You need "+missing+" more.";
}
function pull(){if(!S.deck.length)S.deck=shuffled(S.discard.splice(0));return S.deck.pop()}
function draw(i,n){
  const p=S.p[i];if(p.skip){p.skip=false;say(you(i)+" skipped a draw.");return}
  const dest=S.phase==="Toast"?p.carry:p.hand;
  for(let j=0;j<n;j++){const c=pull();if(c!=null){dest.push(c);arenaEvent(i,"draw","",{c,index:j})}}
}
function worth(i,c){
  const p=S.p[i],s=suit(c);
  return (p.story.some(x=>suit(x)===s)?0:5)+[2,3,2,2][s]+(s===3?Math.min(5,boonValue(c,p)):0)+(c===16||c===19?3:0);
}
const best=(opts)=>opts.reduce((a,b)=>b.weight>a.weight?b:a);
async function choose(i,title,help,options,cfg={}){
  const n=cfg.n||1;
  if(!options.length)return n===1?null:[];
  let answer;
  if(i===1 || autoPlay){
    answer=cfg.bot || [...options].sort((a,b)=>b.weight-a.weight).slice(0,n).map(x=>x.id);
    if(i===1 && !autoPlay && !replaying() && (cfg.count||cfg.combo||cfg.shrine)){
      decision={title,help,options,n,...cfg,watch:true};render();await pause(cfg.count?950:650);decision=null;
    }
    if(i===1 && !replaying() && !autoPlay && S.phase==="Pegging" && cfg.pace){render();await pause(340)}
  }else if(replaying()){answer=historyMoves[replayAt++]}
  else{
    answer=await getDecision({title,help,options,n,...cfg});
    historyMoves.push(answer);replayAt++;persist();
  }
  return n===1?answer[0]:answer;
}
async function yes(i,title,help,weight=1){
  return (await choose(i,title,help,[opt(true,"Use ability",weight),opt(false,"Pass",0)]))===true;
}
async function takeCards(i,title,help,list,n,zone="hand",bot){
  if(n<=0)return [];
  if(list.length<=n)return [...list];
  const res=await choose(i,title,help,list.map(c=>cardOpt(c,0,zone)),{n,bot});
  return n===1?[res]:res;
}
function reserve(i,n){for(let k=0;k<n;k++){let c=pull();if(c!=null)S.p[i].reserved.push(c)}}
function gainStash(i,c){
  S.p[i].stash.push(c);
  const trigger=[22,18,24,23][suit(c)];
  if(has(i,trigger)){
    const before=S.p[i].carry.length;
    draw(i,1);
    if(S.p[i].carry.length>before)say(you(i)+" earned an extra card for the next tale.");
  }
}
function checkFinal(i){
  const st=S.p[i].story;
  if(!S.final&&(st.length>=6||new Set(st.map(suit)).size===4)){S.final=true;say(you(i)+" completed a story. This is the final round.")}
}
async function enshrine(i,c,seen=new Set()){
  const p=S.p[i];p.story.push(c);say(you(i)+" enshrined "+cardName(c)+".");checkFinal(i);
  arenaEvent(i,"inscription",you(i)+" enshrined "+cardName(c)+".");
  // An individual trigger resolves once within a single chain of enshrinements.
  const trig=[16,19,25,15][suit(c)];
  if(!has(i,trig)||seen.has(trig))return;
  seen.add(trig);
  if(trig===16){if(await yes(i,"Draw three cards?","Your 4 of Abyss triggered."))draw(i,3)}
  if(trig===19){if(await yes(i,"Reserve four cards?","Your 7 of Abyss sends them to your stash at the Toast."))reserve(i,4)}
  if(trig===25 && p.stash.length && await yes(i,"Bring your stash into hand?","Skip your next draw and reserve three cards for the Toast.",p.stash.length<3?1:-1)){
    p.hand.push(...p.stash.splice(0));p.skip=true;reserve(i,3);
  }
  if(trig===15 && S.prophecy!=null && S.deck.length && await yes(i,"Enshrine the prophecy?","Your 3 of Abyss reveals a replacement prophecy.")){
    const old=S.prophecy;S.prophecy=pull();await enshrine(i,old,seen);
  }
}
async function build(i){
  const stash=S.p[i].stash,available=affordableCards(stash);
  if(!available.length)return;
  const target=await choose(i,"Choose a card to enshrine","Choose an enshrined card you can afford.",available.map(c=>{
    const option=cardOpt(c,worth(i,c),"stash");
    option.label+=" · cost "+inscriptionPrice(c);
    return option;
  }),{shrine:true});
  const price=inscriptionPrice(target),others=stash.filter(c=>c!==target);
  const payment=await choose(i,"Choose the cost to enshrine","Discard "+price+" other stashed "+(price===1?"card":"cards")+" to enshrine "+cardName(target)+".",others.map(c=>cardOpt(c,-worth(i,c),"stash")),{n:price,shrine:true,target});
  const paid=price===1?[payment]:payment;
  for(const c of paid)S.discard.push(remove(stash,c));
  await enshrine(i,remove(stash,target));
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
  S.round++;S.dealer=1-S.dealer;S.phase="Deal";S.turn=1-S.dealer;S.seq=[];S.crib=[];S.prophecy=null;S.discard=[];S.countOwner=null;S.marked=[];S.countCards=[];
  const locked=new Set(S.p.flatMap(p=>[...p.stash,...p.story,...p.carry]));
  S.deck=shuffled(Array.from({length:52},(_,i)=>i).filter(c=>!locked.has(c)));
  if(S.deck.length<13){say("The stock is exhausted. Both stories are scored.");S.final=true;return false}
  for(const p of S.p){p.show=[];p.hand=p.carry.splice(0);p.used=[];p.pendingExchanges=[]}
  for(let j=0;j<6;j++)for(const i of [1-S.dealer,S.dealer])S.p[i].hand.push(pull());
  await arenaEvent(S.dealer,"deal");
  say("Round "+S.round+" · "+own(S.dealer).toLowerCase()+" Tribute.");
  const extra=[0,0],predict=[null,null];
  for(const i of [1-S.dealer,S.dealer]){
    const p=S.p[i];
    if(has(i,3)&&await yes(i,"Use the 4 of Hearth?","Both storytellers draw two cards.")){draw(i,2);draw(1-i,2)}
    if(has(i,6)&&await yes(i,"Use the 7 of Hearth?","Keep the draw if its suit is in your stash.")){
      let c=pull();if(c!=null){if(p.stash.some(x=>suit(x)===suit(c)))p.hand.push(c);else S.deck.unshift(c)}
    }
    if(has(i,11)){draw(i,1);extra[i]++}
    if(has(i,12)&&p.stash.length){
      const c=await choose(i,"Name a stashed rank","Take matching cards from your rival’s hand.",p.stash.map(c=>cardOpt(c,0,"stash")));
      const other=S.p[1-i].hand,matching=other.filter(x=>rank(x)===rank(c));
      for(const x of matching)p.hand.push(remove(other,x));draw(1-i,matching.length);
    }
    if(has(i,0)){
      let options=[0,1,2].filter(n=>p.hand.length-extra[i]-n>=2);
      extra[i]+=await choose(i,"Add extra cards to the Tribute?","Your rival draws one replacement per extra card.",options.map(n=>opt(n,String(n),S.dealer===i?n:-n)));
      draw(1-i,extra[i]-Number(has(i,11)));
    }
  }
  for(const i of [0,1]){
    const p=S.p[i],n=Math.min(2+extra[i],p.hand.length),bot=n===2?discardPlan(p.hand,S.dealer===i):undefined;
    const tossed=await takeCards(i,"Choose your discards","Select "+n+" cards for "+(S.dealer===0?"your":"your rival’s")+" Tribute.",p.hand,n,"hand",bot);
    for(const c of tossed)S.crib.push(remove(p.hand,c));
  }
  for(const i of [1-S.dealer,S.dealer])if(has(i,5)&&S.p[i].hand.length)predict[i]=await choose(i,"Predict the prophecy","Reveal a hand card before the cut.",S.p[i].hand.map(c=>cardOpt(c)));
  S.prophecy=pull()??null;
  if(S.prophecy!=null){
    say("The prophecy is "+cardName(S.prophecy)+".");
    await arenaEvent(S.dealer,"prophecy","The seer reveals "+cardName(S.prophecy)+".");
    if(rank(S.prophecy)===11)score(S.dealer,2,"heels");
    for(const i of [1-S.dealer,S.dealer]){
      let p=S.p[i],c=predict[i];
      if(c!=null)draw(i,Number(suit(c)===suit(S.prophecy))+2*Number(rank(c)===rank(S.prophecy)));
      if(has(i,1)&&p.stash.length&&await yes(i,"Swap the prophecy?","Exchange a stashed card for the prophecy.")){
        c=await choose(i,"Choose the new prophecy","The old prophecy enters your stash.",p.stash.map(x=>cardOpt(x,0,"stash")));
        remove(p.stash,c);p.stash.push(S.prophecy);S.prophecy=c;
      }
      if(has(i,4)&&p.stash.length&&await yes(i,"Exchange your hand?","Take one to five cards from your stash.",-1)){
        let max=Math.min(5,p.stash.length),n=await choose(i,"How many cards?","Your current hand goes into your stash.",Array.from({length:max},(_,j)=>opt(j+1,String(j+1),j)));
        let picked=await takeCards(i,"Choose your new hand","Select cards from your stash.",p.stash,n,"stash");
        picked.forEach(x=>remove(p.stash,x));p.stash.push(...p.hand);p.hand=picked;
      }
      if(has(i,8)&&p.hand.length>=2&&S.p[1-i].hand.length>=2&&await yes(i,"Exchange two cards?","Offer two hand cards for two random cards from your rival.")){
        const offer=await takeCards(i,"Offer two cards","Choose two cards from your hand.",p.hand,2);
        let other=S.p[1-i].hand,received=shuffled([...other]).slice(0,2);
        for(const x of received)p.hand.push(remove(other,x));for(const x of offer)other.push(remove(p.hand,x));
      }
      if(has(i,10)&&S.deck.length&&await yes(i,"Reveal a second prophecy?","Choose one card to keep as the prophecy.")){
        const next=pull(),old=S.prophecy;
        S.prophecy=await choose(i,"Choose the prophecy","Return the other card to the stock.",[old,next].map(x=>cardOpt(x,0,"table")));
        S.deck.unshift(S.prophecy===old?next:old);
      }
    }
  }
  return true;
}
async function onPeg(i,c,hits){
  const p=S.p[i];
  if(has(i,14)&&S.prophecy!=null&&rank(c)===rank(S.prophecy)&&await yes(i,"Reserve the top card?","Your 2 of Abyss adds it to your stash at the Toast."))reserve(i,1);
  const onlyOn31=S.round>=S.inscribeOn31FromRound;
  for(const [kind,ability,targetSuit] of [["run",13,0],["fifteen",17,3],["31",20,1],["set",21,2]]){
    if(!has(i,ability)||!hits.some(h=>h[0]===kind))continue;
    p.pendingExchanges.push({ability,targetSuit});
    if(onlyOn31 && total()!==31)say(cardName(ability)+" earned an exchange for "+own(i).toLowerCase()+" next 31.");
  }
  if(onlyOn31 && total()!==31)return;
  for(const {ability,targetSuit} of p.pendingExchanges.splice(0)){
    const possible=p.story.filter(x=>suit(x)===targetSuit);
    if(!has(i,ability)||!possible.length||!p.hand.length||!S.deck.some(x=>suit(x)===targetSuit))continue;
    if(!await yes(i,"Exchange an enshrined card?","Discard a hand card. Return a built "+suits[targetSuit]+" to hand and enshrine the next one in the stock.",-1))continue;
    let cost=await choose(i,"Choose a card to discard","Pay for the Abyss ability.",p.hand.map(x=>cardOpt(x)));
    let target=await choose(i,"Return an enshrined card","This card enters your hand.",possible.map(x=>cardOpt(x,0,"story")));
    S.discard.push(remove(p.hand,cost));p.hand.push(remove(p.story,target));
    const idx=S.deck.map(suit).lastIndexOf(targetSuit);await enshrine(i,S.deck.splice(idx,1)[0]);
  }
}
async function playPeg(i,c,v,source){
  const p=S.p[i];remove(p[source],c);
  p.show.push(c);
  if(source==="stash" && S.round<S.stashCountsFromRound)S.legacyStashPlays.push(c);
  const hits=taleHits(i,c,v);S.seq.push({c,v,i});S.last=i;
  say(you(i)+" played "+name(c)+(source==="stash"?" from stash":"")+" for "+total()+".");
  for(const [label,n] of hits)score(i,n,label);
  const points=hits.reduce((sum,hit)=>sum+hit[1],0);
  const big=total()===31||points>=3;
  await arenaEvent(i,big?"cheer":"play",you(i)+" played "+name(c)+" for "+total()+(points?" (+"+points+")":"")+".",{c,source});
  if(v>0)await arenaEvent(i,"count-rise");
  if(hits.length)await arenaEvent(i,"peg-award","",{hits});
  await onPeg(i,c,hits);
  if(S.round>=S.inscribeOn31FromRound && total()===31 && affordableCards(p.stash).length){
    const action=await choose(i,"31! Enshrine a card?","Choose an affordable stashed card and pay its price with other cards from your stash.",[opt("build","Enshrine a card",1),opt("pass","Pass")]);
    if(action==="build")await build(i);
  }else if(total()===31 && S.round>=S.circleFromRound){
    await choose(i,"31! Too few cards to enshrine",enshrineShortfall(p.stash),[opt("continue","Oh well")]);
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
    return [opt(source+c+(delta?"/"+delta:""),name(c),pts*4+(S.round>=S.inscribeOn31FromRound&&v+total()===31&&affordableCards(remaining).length?12:0)+(source==="hand"?4:-2)-(total()+v===21?1:0),{c,zone:source,v,source})];
  });
}
async function pegTurn(i){
  const p=S.p[i];let built=false,hand=false,stash=false,played=false;
  while(true){
    let options=[];
    if(!hand)options.push(...pegOptions(i,"hand"));
    if(!stash || S.round>=S.circleFromRound)options.push(...pegOptions(i,"stash"));
    if(S.round<S.inscribeOn31FromRound&&!played&&!built&&p.stash.length>=2)options.push(opt("build","Enshrine a card",27));
    if(!hand){
      for(const [card,amount] of [[7,1],[9,2]]){
        if(has(i,card)&&!p.used.includes(card)&&[-amount,amount].some(d=>pegOptions(i,"hand",d).length))options.push(opt("adjust"+card,"Use "+cardName(card),0,{adjust:card,amount}));
      }
      if(has(i,2)&&!p.used.includes(2)&&p.hand.length&&S.deck.length&&value(S.deck[S.deck.length-1])+total()<=31)
        options.push(opt("blind","Use 3 of Hearth",0));
    }
    const must=options.some(o=>o.source==="hand");
    if(!must)options.push(opt("end",played?"Finish boast":"Go",hand?2:-1));
    if(played && !options.some(o=>o.id!=="end"))break;
    const forcedGo=options.length===1&&options[0].label==="Go";
    if(forcedGo){
      const room=31-total();
      const reason=p.hand.length||p.stash.length
        ?"The count is "+total()+". You can add at most "+room+", and none of your cards fit."
        :"Your hand and stash are empty.";
      await choose(i,"Time to call Go",reason+" Choose Go to pass. Your rival can keep playing until the count resets.",options,{pace:true,peg:true});
      break;
    }
    const title=hand?"Add a stashed card?":stash?"Play a hand card":"Your boast";
    const help=hand?"Play another legal card from your stash, or finish your boast.":stash?"Continue from your stash or play a hand card.":"Play a card without taking the count above 31.";
    const picked=await choose(i,title,help,options,{pace:true,peg:true}),a=options.find(o=>o.id===picked);
    if(picked==="end")break;
    if(picked==="build"){await build(i);built=true;continue}
    let action=a;
    if(a.adjust!=null){
      const choices=[-a.amount,a.amount].flatMap(d=>pegOptions(i,"hand",d)).map(o=>({...o,zone:"table",label:name(o.c)+" as "+o.v}));
      const which=await choose(i,"Adjust a pegging value","Choose the card and its value for this play.",choices);
      action=choices.find(o=>o.id===which);p.used.push(a.adjust);
    }
    if(picked==="blind"){
      const old=await choose(i,"Return a hand card","Play the top card of the stock in its place.",p.hand.map(c=>cardOpt(c)));
      const c=pull();S.deck.unshift(remove(p.hand,old));p.hand.push(c);p.used.push(2);action={source:"hand",v:value(c),c};
    }
    await playPeg(i,action.c,action.v,action.source);played=true;
    if(action.source==="hand")hand=true;else stash=true;
    if(total()===31||(S.round<S.circleFromRound&&hand&&stash))break;
  }
  return played;
}
async function pegging(){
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
  if(S.round<S.stashCountsFromRound){
    for(const p of S.p)p.show=p.show.filter(c=>!S.legacyStashPlays.includes(c));
    S.discard.push(...S.legacyStashPlays);
  }
  S.legacyStashPlays=[];
}
async function countHand(i,cards,crib){
  const p=S.p[i];S.countOwner=i;S.countCards=[...cards];S.countCrib=crib;S.marked=[];
  const pending=groups(cards,S.prophecy,crib,crib?[]:p.story);
  const label=crib?"Tribute":"hand";
  if(!pending.length){await arenaEvent(i,"empty-toast","");say(own(i)+" "+label+" scored zero.");return}
  while(pending.length){
    const opts=pending.map((g,j)=>{
      const eligible=crib?[]:g.ids.filter(c=>cards.includes(c)&&!S.marked.includes(c));
      return opt(j,g.label,g.pts,{g,eligible});
    });
    const canStash=opts.filter(o=>o.eligible.length&&p.score>=o.g.pts);
    let aiChoice="all";
    if(!crib&&p.stash.length+S.marked.length<5 && canStash.length){
      aiChoice=canStash.sort((a,b)=>(b.eligible.reduce((m,c)=>Math.max(m,worth(i,c)),0)-3*b.g.pts)-(a.eligible.reduce((m,c)=>Math.max(m,worth(i,c)),0)-3*a.g.pts))[0].id;
    }else if(!crib&&p.stash.length+S.marked.length<4&&pending.length>1)aiChoice=best(opts).id;
    const sum=pending.reduce((n,g)=>n+g.pts,0);
    for(const o of [...opts])opts.push(opt("score-"+o.id,"Score +"+o.g.pts,0,{scoreFor:o.id}));
    opts.push(opt("all","Score all remaining · +"+sum,0));
    const j=await choose(i,own(i)+(crib?" Tribute Toast":" Toast"),crib?"Score each combo or collect all remaining points.":i===0?"Score a combo to gain points, or spend its value to stash one of its cards.":"Your rival is choosing which combos to score or spend.",opts,{count:true,bot:[aiChoice]});
    if(j==="all"){score(i,sum,label);break}
    const direct=opts.find(o=>o.id===j&&o.scoreFor!=null);
    if(direct){const [g]=pending.splice(direct.scoreFor,1);score(i,g.pts,g.label);continue}
    const {g,eligible}=opts[j],choices=[opt("score","Score +"+g.pts,0)];
    if(p.score>=g.pts)for(const c of eligible)choices.push(opt(c,"Stash "+name(c)+" · −"+g.pts,worth(i,c),{c,zone:"count"}));
    let help="Choose a highlighted card to put in your stash. This subtracts "+g.pts+" points from your score.";
    if(crib)help="Tribute combos score points for the dealer.";
    else if(!eligible.length)help="Every eligible card in this combo is already reserved.";
    else if(p.score<g.pts)help="Stashing costs "+g.pts+" points. You have "+p.score+". Score a different combo first to afford this one.";
    if(!crib)choices.push(opt("back","Choose another combo",-100));
    const act=await choose(i,g.label,help,choices,{combo:g});
    if(act==="back")continue;
    if(act==="score")score(i,g.pts,g.label);else{score(i,-g.pts,"stash of "+name(act));S.marked.push(act)}
    pending.splice(j,1);
  }
  for(const c of S.marked)gainStash(i,c);
  S.marked=[];
}
async function countRound(){
  S.phase="Toast";
  await arenaEvent(0,"toast","The villagers gather and raise their cups.");
  for(const i of [1-S.dealer,S.dealer]){
    const p=S.p[i];for(const c of p.reserved.splice(0)){gainStash(i,c);say(you(i)+" stashed the reserved "+name(c)+".")}
    await countHand(i,p.show,false);
  }
  await countHand(S.dealer,S.crib,true);S.countOwner=null;S.countCards=[];S.marked=[];
}
async function run(){
  while(!S.final){
    if(!await deal())break;
    await pegging();await countRound();
    if(!S.final){
      S.phase="Round end";
      await choose(0,"Round "+S.round+" complete","The Tribute changes hands for the next round.",[opt("next","Deal next round",1)]);
    }
  }
  S.phase="Game over";
  for(const i of [0,1])for(const c of S.p[i].story)if(suit(c)===3)score(i,boonValue(c,S.p[i]),cardName(c));
  const [a,b]=S.p.map(p=>p.score);
  say(a===b?"The storytellers tied.":(a>b?"You won":"Your rival won")+" the tale.");
  arenaEvent(a>=b?0:1,"finale",S.log.at(-1));
  finishGame();
}

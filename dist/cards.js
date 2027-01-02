"use strict";
const suits = ["Hearth","Abyss","Quest","Boon"];
const inscriptionPrices = [2,3,1,4];
const cheapPrices = [1,2,1,2]; // Hearth 1, Abyss 2, Quest 1, Boon 2
const racePrices = [1,2,0,2]; // fairy-race rules: Quests are free
const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const suit = c => Math.floor(c/13);
const rank = c => c%13+1;
const value = c => Math.min(10,rank(c));
const name = c => ranks[c%13]+" "+suits[suit(c)];
const cardName = c => ranks[c%13]+" of "+suits[suit(c)];
const questPairs = [[2,4,6],[3,5,7],[1,12],[12,5],[13,5],[11,5],[1,13],[11,12],[8,5],[13,12],[1,11],[13,11],[1,5]];
const questPoints = [12,12,6,4,4,4,4,4,4,4,4,4,4];
const raceQuestPoints = [8,8,6,4,4,4,4,4,4,4,4,4,4]; // fairy-race rules: the two 12s are worth 8
function questAward(c){return (S.fairyRace?raceQuestPoints:questPoints)[c%13]/(Math.max(1,S.round)<S.doubleQuestFromRound?2:1)}
const boonRules = ["enshrined card","stashed card","stashed pair","stashed Hearth","enshrined Quest","stashed Abyss","stashed Quest","stashed Hearth","stashed fifteen","stashed Boon","enshrined Boon","stashed run","enshrined Abyss"];
const hearthRules = [
"After the deal, add up to 2 extra cards to the Tribute. Your rival gets dealt that many extra cards.",
"After the prophecy is revealed, you may swap it with a stashed card.",
"Once per tale, return a hand card to the bottom of the deck to play the top card of the deck instead.",
"You may get dealt two extra cards. If you do, your rival also gets dealt two.",
"After the prophecy, you may exchange your hand for up to 5 stashed cards.",
"Before the prophecy, reveal a hand card. Suit match: draw one card. Rank match: draw two cards.",
"Get dealt an extra card. Keep it only if its suit is in your stash.",
"Once per tale, change a card’s boasting value by ±1.",
"After the prophecy, you may exchange 2 hand cards with your rival.",
"Once per tale, change a card’s boasting value by ±2.",
"After the prophecy, reveal another prophecy and choose which one to keep.",
"Get dealt an extra card, and contribute a card to the Tribute.",
"After the deal, name a stashed rank. Take your rival’s hand cards of that rank. They get dealt replacements."
];
const abyssRules = [
"Boast a run to earn an exchange. On your next 31 this round (including this play), you may discard a hand card to swap an enshrined Hearth for the next Hearth from the top of the deck.",
"Boast a card matching the prophecy’s rank to reserve the top card of the deck for your stash at the Toast.",
"Whenever you enshrine a Boon, you may enshrine the prophecy and reveal a new one.",
"Whenever you enshrine a Hearth, you may draw three cards.",
"Boast fifteen to earn an exchange. On your next 31 this round, you may discard a hand card to swap an enshrined Boon for the next Boon from the top of the deck.",
"Whenever you stash an Abyss, draw a card.",
"Whenever you enshrine an Abyss, reserve the top 4 cards of the deck for your stash at the Toast.",
"Whenever you boast 31, you may discard 1 hand card and return an enshrined Abyss to your hand. If you do, enshrine the top Abyss of the deck.",
"Boast a pair or larger set to earn an exchange. On your next 31 this round (including this play), you may discard a hand card to swap an enshrined Quest for the next Quest from the top of the deck.",
"Whenever you stash a Hearth, draw a card.",
"Whenever you stash a Boon, draw a card.",
"Whenever you stash a Quest, draw a card.",
"Whenever you enshrine a Quest, you may take your stash into hand, skip your next draw, and reserve the top 3 cards of the deck for the Toast."
];
// fairy-race rules: these Abyss exchanges happen as soon as you peg the combo
const raceAbyssRules = {
  0:"Whenever you boast a run, you may discard 1 hand card and return an enshrined Hearth to your hand. If you do, enshrine the top Hearth of the deck.",
  4:"Whenever you boast fifteen, you may discard 1 hand card and return an enshrined Boon to your hand. If you do, enshrine the top Boon of the deck.",
  8:"Whenever you boast a pair or larger set, you may discard 1 hand card and return an enshrined Quest to your hand. If you do, enshrine the top Quest of the deck."
};
// (new games) the Abyss as revised: exchanges cost no discard, the 2 and 7 stash on a boast, the 3 and K trigger on any enshrine
function abyssV2Rule(i){
  if(i===1)return "Whenever you boast a card matching the prophecy’s rank, stash the top card of the deck.";
  if(i===2&&S.threeInstead)return "Whenever you enshrine a card, you may instead enshrine the prophecy and reveal a new one."; // (newer games) in place of the card, not as well as it
  if(i===6&&S.sevenMay)return "Once per tale, if you boast a card whose suit matches the prophecy, you may stash the top card of the deck."; // (newer games) a choice, not automatic
  if(i===6&&S.suitSevens)return "Once per tale, when you boast a card matching the prophecy’s suit, stash the top card of the deck."; // (new games) by suit; saves from before match by colour
  if(i===6)return (S.sevenOnce?"Once per tale, when":"Whenever")+" your boast and the prophecy are both Hearth/Boon or both Abyss/Quest, stash the top card of the deck.";
  if(i===7)return "Whenever you enshrine a card, gain 3💎.";
  if(i===12)return "Whenever you enshrine a Boon, you may score your next Tribute twice.";
  let t=i===3&&S.abyssSelf?"Whenever you enshrine a Hearth or this card, you may draw three cards.":S.fairyRace&&raceAbyssRules[i]||abyssRules[i];
  if(i===2||i===12)t=t.replace(/enshrine an? (Hearth|Abyss|Quest|Boon)\b/,"enshrine a card");
  if(i===12)t=t.replace("reserve the top 3 cards of the deck for the Toast","draw three cards");
  return t.replace("you may discard 1 hand card and return","you may return");
}
function rule(c){
  let i=c%13;
  switch(suit(c)){
    case 0:return i===6&&S.sevenColor?(S.suitSevens?"Get dealt two extra cards. Discard each unless its suit is in your stash.":"Get dealt two extra cards. Discard any Hearth/Boon unless you have a Hearth/Boon stashed, and any Abyss/Quest unless you have an Abyss/Quest stashed."):i===4&&S.stashMax!=null?hearthRules[4].replace("up to 5","up to "+S.stashMax):i===11&&S.queenDraw?"Get dealt an extra card.":i===0&&S.fairyRace?"After the deal, add up to 2 extra cards from the top of the deck to "+(S.ownTributeAce?"your":"the")+" Tribute. Your rival gets dealt that many extra cards.":hearthRules[i];case 1:if(S.abyssV2)return abyssV2Rule(i);return i===3&&S.abyssSelf?"Whenever you enshrine a Hearth or this card, you may draw three cards.":S.fairyRace&&raceAbyssRules[i]||abyssRules[i];
    case 2:return questPairs[i].map(n=>ranks[n-1]).join(" + ")+" scores "+questAward(c)+"💎 during the tale and Toast.";
    default:{
      // (new games) the 10 and J of Boon count odd and even number cards in your stash
      const parity=S.parityBoons&&(i===9||i===10),what=parity?"stashed "+(i===9?"odd":"even")+" number card":S.boonsV3&&(i===4||i===12)?"stashed Boon":boonRules[i]; // (new games) the 5 and K of Boon count stashed Boons
      const notes=[parity&&"A is odd, JQK are not numbers",S.boonCap&&"max "+boonCap+"💎"].filter(Boolean);
      return boonRateOf(c)+"💎 per "+what+(notes.length?" ("+notes.join("; ")+")":""); // (Boons pay at game end)
    }
  }
}
function groups(cards, prophecy, crib=false, story=[]){
  const all=prophecy==null?[...cards]:[...cards,prophecy], out=[];
  const add=(label,pts,ids)=>out.push({label,pts,ids:[...ids]});
  function fifteens(i,total,ids){
    if(total===15){add("Fifteen",2,ids);return}
    for(let j=i;j<all.length;j++)if(total+value(all[j])<=15)fifteens(j+1,total+value(all[j]),[...ids,all[j]]);
  }
  fifteens(0,0,[]);
  const by=Array.from({length:14},()=>[]);
  for(const c of all)by[rank(c)].push(c);
  for(const copies of by)for(let i=0;i<copies.length;i++)for(let j=i+1;j<copies.length;j++)add("Pair",2,[copies[i],copies[j]]);
  function products(sets,cb,ids=[]){
    if(!sets.length){cb(ids);return}
    for(const c of sets[0])products(sets.slice(1),cb,[...ids,c]);
  }
  for(let i=1;i<=13;){
    if(!by[i].length){i++;continue}
    let start=i;while(i<=13&&by[i].length)i++;
    if(i-start>=3)products(by.slice(start,i),ids=>add("Run of "+ids.length,ids.length,ids));
  }
  if(cards.length>=4&&cards.every(c=>suit(c)===suit(cards[0]))){
    let match=prophecy!=null&&suit(prophecy)===suit(cards[0]);
    if(!crib||match)add("Flush",cards.length+Number(match),match?all:cards);
  }
  if(prophecy!=null)for(const c of cards)if(rank(c)===11&&suit(c)===suit(prophecy))add("Nobs",1,[c,prophecy]);
  for(const q of story.filter(c=>suit(c)===2)){
    products(questPairs[q%13].map(n=>by[n]),ids=>add("Quest "+name(q),questAward(q),ids));
  }
  return out;
}
function pegScore(seq,c,v=value(c)){
  const arr=[...seq,{c,v}],sum=arr.reduce((n,x)=>n+x.v,0),hits=[];
  if(sum===15||sum===31)hits.push([sum===15?"fifteen":"31",2]);
  let copies=1;
  for(let i=arr.length-2;i>=0&&rank(arr[i].c)===rank(c);i--)copies++;
  if(copies>=2)hits.push(["set",copies*(copies-1)]);
  for(let len=Math.min(13,arr.length);len>=3;len--){
    const nums=arr.slice(-len).map(x=>rank(x.c));
    if(new Set(nums).size===len&&Math.max(...nums)-Math.min(...nums)===len-1){hits.push(["run",len]);break}
  }
  return hits;
}
const boonRate=10;
// (new games) the 2 of Boon, which counts any stashed card, pays 5 per match
const boonRateOf=c=>S.boonsV3&&rank(c)===2?5:boonRate;
// each Boon pays at most boonCap (games saved before the cap stay uncapped)
const boonCap=25;
function boonAward(c,p){const n=boonRateOf(c)*boonValue(c,p);return S.boonCap?Math.min(boonCap,n):n}
function boonValue(c,p){
  const stash=p.stash,story=p.story, count=(a,s)=>a.filter(x=>suit(x)===s).length;
  switch(rank(c)){
    case 1:return story.length;case 2:return stash.length;
    case 3:return stash.reduce((n,c,i)=>n+stash.slice(i+1).filter(x=>rank(x)===rank(c)).length,0);
    case 4:case 8:return count(stash,0);case 5:return S.boonsV3?count(stash,3):count(story,2);case 6:return count(stash,1);
    case 7:return count(stash,2);case 9:return groups(stash,null).filter(g=>g.label==="Fifteen").length;
    // (new games) 10: stashed odd number cards (A 3 5 7 9); J: stashed even number cards (2 4 6 8 10)
    case 10:return S.parityBoons?stash.filter(x=>rank(x)<=10&&rank(x)%2===1).length:count(stash,3);
    case 11:return S.parityBoons?stash.filter(x=>rank(x)<=10&&rank(x)%2===0).length:count(story,3);
    case 12:return groups(stash,null).filter(g=>g.label.startsWith("Run")).length;
    case 13:return S.boonsV3?count(stash,3):count(story,1);
  }
}

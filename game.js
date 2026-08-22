/* RUNG — COURT PIECE
   Complete browser game engine.
   The DOM IDs in this file intentionally match index.html.
*/

const SUITS = ["♠", "♥", "♦", "♣"];
const SUIT_NAMES = { "♠":"Spades", "♥":"Hearts", "♦":"Diamonds", "♣":"Clubs" };
const RANKS = ["A","K","Q","J","10","9","8","7","6","5","4","3","2"];
const VALUE = {"2":2,"3":3,"4":4,"5":5,"6":6,"7":7,"8":8,"9":9,"10":10,J:11,Q:12,K:13,A:14};

// Seat order is anticlockwise: You -> East -> North -> West -> You.
const players = [
  { id:"south", name:"You", ai:false, seat:"south", hand:[], tricks:0 },
  { id:"east",  name:"Zain", ai:true,  seat:"east",  hand:[], tricks:0 },
  { id:"north", name:"Arman",ai:true,  seat:"north", hand:[], tricks:0 },
  { id:"west",  name:"Sameer",ai:true,  seat:"west",  hand:[], tricks:0 }
];

let game = null;
let aiTimer = null;
let trickTimer = null;

function createDeck(){
  const deck=[];
  for(const suit of SUITS) for(const rank of RANKS){
    deck.push({ suit, rank, value:VALUE[rank], id:`${rank}${suit}` });
  }
  return deck;
}

function shuffle(deck){
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

function dealCards(deck){
  players.forEach(p=>{p.hand=[];p.tricks=0;});
  for(let i=0;i<52;i++) players[i%4].hand.push(deck[i]);
  players.forEach(p=>p.hand.sort((a,b)=>{
    const s=SUITS.indexOf(a.suit)-SUITS.indexOf(b.suit);
    return s || b.value-a.value;
  }));
}

function legalCards(player){
  if(!game.leadSuit) return player.hand.slice();
  const follow=player.hand.filter(c=>c.suit===game.leadSuit);
  return follow.length ? follow : player.hand.slice();
}

function beats(a,b,lead,rung){
  if(!b) return true;
  const ar=a.suit===rung;
  const br=b.suit===rung;
  if(ar!==br) return ar;
  if(a.suit!==b.suit) return false;
  if(a.suit!==lead) return false;
  return a.value>b.value;
}

function trickWinner(){
  let best=game.trick[0];
  for(const play of game.trick.slice(1)){
    if(beats(play.card,best.card,game.leadSuit,game.rungSuit)) best=play;
  }
  return best.player;
}

function nextPlayer(index){
  // Explicit anticlockwise order; never depend on DOM order.
  return (index+1)%4;
}

function chooseRung(){
  // You are the declarer in this version. Choose the suit you hold most.
  const counts={"♠":0,"♥":0,"♦":0,"♣":0};
  players[0].hand.forEach(c=>counts[c.suit]++);
  let best=SUITS[0];
  for(const suit of SUITS) if(counts[suit]>counts[best]) best=suit;
  game.rungSuit=best;
  game.rungDeclarer=0;
}

function chooseRungManually(suit){
  if(!game || !SUITS.includes(suit)) return;
  game.rungSuit=suit;
  game.rungDeclarer=0;
  game.waitingForRung=false;
  render();
}
window.selectRung=chooseRungManually;

function startGame(){
  clearTimeout(aiTimer); clearTimeout(trickTimer);
  const deck=shuffle(createDeck());
  game={
    deck,
    rungSuit:null,
    rungDeclarer:0,
    currentPlayer:0,
    leadPlayer:0,
    leadSuit:null,
    trick:[],
    completed:0,
    phase:1,
    phaseStart:0,
    phaseTricks:0,
    phaseResults:[],
    roundOver:false,
    waitingForRung:false
  };
  dealCards(deck);
  chooseRung();
  document.querySelector("#resultModal").hidden=true;
  render();
  setTimeout(nextTurn,350);
}

function aiChooseCard(player){
  const legal=legalCards(player);
  if(legal.length===1) return legal[0];

  // If leading, play a low non-rung card when possible.
  if(game.trick.length===0){
    const nonTrump=legal.filter(c=>c.suit!==game.rungSuit);
    return [...(nonTrump.length?nonTrump:legal)].sort((a,b)=>a.value-b.value)[0];
  }

  // If possible, win with the lowest winning card.
  const current=game.trick[0].card;
  const winners=legal.filter(c=>beats(c,current,game.leadSuit,game.rungSuit));
  if(winners.length) return winners.sort((a,b)=>a.value-b.value)[0];

  return [...legal].sort((a,b)=>a.value-b.value)[0];
}

function nextTurn(){
  if(!game || game.roundOver || game.waitingForRung) return;
  if(game.currentPlayer===0){ render(); return; }
  clearTimeout(aiTimer);
  aiTimer=setTimeout(()=>{
    if(!game || game.roundOver) return;
    const p=players[game.currentPlayer];
    const card=aiChooseCard(p);
    if(card) playCard(p.id,card.id);
  },500);
}

function playCard(playerId,cardId){
  if(!game || game.roundOver || game.waitingForRung) return;

  const index=players.findIndex(p=>p.id===playerId);
  if(index!==game.currentPlayer) return;

  const player=players[index];
  const card=player.hand.find(c=>c.id===cardId);
  if(!card) return;

  const legal=legalCards(player);
  if(!legal.some(c=>c.id===cardId)){
    if(index===0) flashHint(`Follow ${game.leadSuit} ${SUIT_NAMES[game.leadSuit]}.`);
    return;
  }

  // CRITICAL: remove exactly one played card from the real hand.
  const handIndex=player.hand.findIndex(c=>c.id===cardId);
  player.hand.splice(handIndex,1);

  if(game.trick.length===0){
    game.leadSuit=card.suit;
    game.leadPlayer=index;
  }

  game.trick.push({player:index,card});
  render();

  if(game.trick.length===4){
    clearTimeout(trickTimer);
    trickTimer=setTimeout(finishTrick,750);
    return;
  }

  game.currentPlayer=nextPlayer(index);
  render();
  nextTurn();
}

function finishTrick(){
  if(!game || game.trick.length!==4) return;
  const winner=trickWinner();
  game.completed++;
  game.phaseTricks++;
  players[winner].tricks++;
  game.phaseResults.push({winner,phase:game.phase});
  game.currentPlayer=winner;
  game.leadPlayer=winner;
  render();

  trickTimer=setTimeout(()=>{
    if(!game) return;
    game.trick=[];
    game.leadSuit=null;

    if(game.completed>=13){
      game.roundOver=true;
      render();
      showResult();
      return;
    }

    if(validPhaseBoundary(game.completed)){
      game.phase++;
      game.phaseStart=game.completed;
      game.phaseTricks=0;
    }

    render();
    nextTurn();
  },550);
}

function validPhaseBoundary(done){
  const remaining=13-done;
  if(done<5) return false;
  return remaining===0 || remaining>=2;
}

function cardHTML(card,extra=""){
  const red=card.suit==="♥"||card.suit==="♦";
  const face=["J","Q","K"].includes(card.rank);
  return `
    <div class="card ${red?"red":""} ${face?"face":""} ${extra}" data-id="${card.id}" aria-label="${card.rank} of ${SUIT_NAMES[card.suit]}">
      <div class="corner">${card.rank}<span>${card.suit}</span></div>
      <div class="pip">${face?card.rank:card.suit}</div>
    </div>`;
}

function backs(count,side=false){
  let html="";
  for(let i=0;i<count;i++){
    const offset=side?`top:${i*5}px;left:0`:`left:${i*17}px;top:0`;
    html+=`<div class="back" style="${offset}"></div>`;
  }
  return html;
}

function render(){
  if(!game) return;

  const rung=game.rungSuit;
  const rungName=rung?`${rung} ${SUIT_NAMES[rung]}`:"—";
  const declarer=players[game.rungDeclarer]?.name||"—";

  // Header status.
  document.querySelector("#rungBadge").textContent=rungName;
  document.querySelector("#rungPill").innerHTML=`RUNG <strong>${rungName}</strong>`;
  document.querySelector("#phaseLabel").textContent=game.phase;
  document.querySelector("#trickLabel").textContent=`${game.completed} / 13`;

  // Center declaration text: clearly shows both the Rung and who declared it.
  const center=document.querySelector("#centerDeclaration");
  if(center){
    center.innerHTML=`<span>RUNG</span> <strong>${rungName}</strong><i>•</i><span>DECLARED BY</span> <b>${declarer}</b>`;
  }

  const remainingInPhase=Math.max(1,13-game.phaseStart);
  const pct=Math.min(100,(game.phaseTricks/remainingInPhase)*100);
  document.querySelector("#phaseFill").style.width=`${pct}%`;
  document.querySelector("#phaseText").textContent=`Phase ${game.phase} · ${game.phaseTricks} tricks`;

  // Opponent card backs and exact counts.
  for(const p of players.slice(1)){
    const hand=document.querySelector(`#${p.id}Hand`);
    const count=document.querySelector(`#${p.id}Count`);
    if(hand) hand.innerHTML=backs(p.hand.length,p.id!=="north");
    if(count) count.textContent=p.hand.length;
  }

  // HUMAN HAND — rendered directly from players[0].hand.
  const human=players[0];
  const handEl=document.querySelector("#playerHand");
  const legal=game.currentPlayer===0 ? legalCards(human) : [];
  if(handEl){
    handEl.innerHTML=human.hand.map(card=>{
      const playable=legal.some(c=>c.id===card.id);
      return cardHTML(card,playable?"legal":"disabled");
    }).join("");

    handEl.querySelectorAll(".card").forEach(el=>{
      const id=el.dataset.id;
      const isLegal=legal.some(c=>c.id===id);
      if(isLegal) el.addEventListener("click",()=>playCard("south",id));
    });
  }

  // Center trick: place each played card in its physical seat.
  document.querySelectorAll(".slot").forEach(s=>s.innerHTML="");
  for(const play of game.trick){
    const slot=document.querySelector(`#slot-${players[play.player].seat}`);
    if(slot) slot.innerHTML=cardHTML(play.card);
  }

  const myTurn=game.currentPlayer===0&&!game.roundOver&&!game.waitingForRung;
  document.querySelector("#youTag").textContent=game.roundOver?"FINISHED":myTurn?"YOUR TURN":"WAITING";
  document.querySelector("#youTag").classList.toggle("active",myTurn);

  let msg="";
  let hint="";
  if(game.roundOver){
    msg="Round complete";
  }else if(myTurn){
    msg=game.leadSuit?`Follow ${game.leadSuit} ${SUIT_NAMES[game.leadSuit]}`:"Choose any card";
    hint=game.leadSuit?`<strong>Follow suit:</strong> ${game.leadSuit} ${SUIT_NAMES[game.leadSuit]}`:`<strong>Your lead.</strong> Play any card.`;
  }else{
    msg=`${players[game.currentPlayer].name} is thinking…`;
  }
  document.querySelector("#turnMessage").textContent=msg;
  document.querySelector("#hint").innerHTML=hint;
}

function flashHint(message){
  const hint=document.querySelector("#hint");
  if(!hint) return;
  const old=hint.innerHTML;
  hint.innerHTML=`<strong>${message}</strong>`;
  setTimeout(()=>{if(game && game.currentPlayer===0) render(); else hint.innerHTML=old;},1200);
}

function showResult(){
  const you=players[0].tricks;
  const ai=13-you;
  document.querySelector("#resultTitle").textContent=you>ai?"You win!":you===ai?"Even round.":"Better luck next deal.";
  document.querySelector("#resultSummary").textContent=`You took ${you} of 13 tricks. The round is complete.`;
  document.querySelector("#resultStats").innerHTML=`
    <div><b>${you}</b><span>YOUR TRICKS</span></div>
    <div><b>${ai}</b><span>AI TRICKS</span></div>
    <div><b>13</b><span>TRICKS PLAYED</span></div>`;
  document.querySelector("#resultModal").hidden=false;
}

// Public API for debugging / integration.
window.rungGame={
  get state(){return game;},
  players,
  startGame,
  playCard,
  render,
  selectRung:chooseRungManually
};

// Controls.
document.querySelector("#newGame").addEventListener("click",startGame);
document.querySelector("#playAgain").addEventListener("click",()=>{
  document.querySelector("#resultModal").hidden=true;
  startGame();
});

// Start immediately.
startGame();

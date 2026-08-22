const SUITS=["♠","♥","♦","♣"], NAMES=["Spades","Hearts","Diamonds","Clubs"], RANKS=["A","K","Q","J","10","9","8","7","6","5","4","3","2"];
const players=[{id:"south",name:"You",ai:false},{id:"west",name:"Sameer",ai:true},{id:"north",name:"Arman",ai:true},{id:"east",name:"Zain",ai:true}];
let game;

function createDeck(){return SUITS.flatMap((s,si)=>RANKS.map((r,ri)=>({suit:s,suitName:NAMES[si],rank:r,value:13-ri,id:r+s})));}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function dealCards(deck){players.forEach(p=>p.hand=[]); for(let i=0;i<52;i++) players[i%4].hand.push(deck[i]); players.forEach(p=>p.hand.sort((a,b)=>a.suit.localeCompare(b.suit)||b.value-a.value))}
function validPhaseBoundary(done){const remaining=13-done;if(done<5)return false;return remaining===0||remaining>=2}
function choosePhaseLength(done){const remaining=13-done;if(done<5)return Math.min(5,remaining); if(remaining<=2)return remaining; const max=remaining; return 2+Math.floor(Math.random()*(max-1));}
function legalCards(p){const hand=p.hand;if(!game.leadSuit)return hand.slice();const follow=hand.filter(c=>c.suit===game.leadSuit);return follow.length?follow:hand.slice()}
function beats(a,b,lead,rung){if(!b)return true;const ar=a.suit===rung,br=b.suit===rung;if(ar!==br)return ar;if(a.suit!==b.suit)return false;return a.value>b.value}
function trickWinner(){let best=game.trick[0];for(const play of game.trick.slice(1)){if(beats(play.card,best.card,game.leadSuit,game.rungSuit))best=play}return best.player}
function aiChooseCard(p){const legal=legalCards(p);if(legal.length===1)return legal[0];let current=game.trick.length?game.trick[0].card:null;let winners=legal.filter(c=>beats(c,current,game.leadSuit,game.rungSuit));if(game.trick.length===3 && winners.length)return winners.sort((a,b)=>a.value-b.value)[0];const nonTrump=legal.filter(c=>c.suit!==game.rungSuit);if(nonTrump.length)return nonTrump.sort((a,b)=>a.value-b.value)[0];return legal.sort((a,b)=>a.value-b.value)[0]}
function startGame(){
  const rungSelector=Math.floor(Math.random()*4);
  const rungSuit=SUITS[Math.floor(Math.random()*4)];
  game={deck:shuffle(createDeck()),rungSuit,rungSelector,currentPlayer:rungSelector,leadPlayer:rungSelector,leadSuit:null,trick:[],completed:0,phase:1,phaseStart:0,phaseTricks:0,phaseResults:[],roundOver:false};
  dealCards(game.deck);
  render();
  setTimeout(nextTurn,900);
}
function nextTurn(){
  if(game.roundOver)return;
  if(game.currentPlayer===0) {render();return}
  if(game.completed===0 && game.trick.length===0 && game.currentPlayer===game.rungSelector){
    render();
    setTimeout(()=>{const p=players[game.currentPlayer], card=aiChooseCard(p); playCard(p.id,card.id)},900);
    return;
  }
  setTimeout(()=>{const p=players[game.currentPlayer], card=aiChooseCard(p); playCard(p.id,card.id)},420)
}
function playCard(pid,cid){if(game.roundOver)return;const idx=players.findIndex(p=>p.id===pid);if(idx!==game.currentPlayer)return;const p=players[idx], legal=legalCards(p),card=p.hand.find(c=>c.id===cid);if(!card||!legal.some(c=>c.id===cid))return;
p.hand=p.hand.filter(c=>c.id!==cid);if(game.trick.length===0){game.leadSuit=card.suit;game.leadPlayer=idx}
game.trick.push({player:idx,card});game.currentPlayer=(idx+1)%4;render();
if(game.trick.length===4){setTimeout(finishTrick,700)}else setTimeout(nextTurn,180)}
function finishTrick(){const win=trickWinner();game.completed++;game.phaseTricks++;game.phaseResults.push({winner:win,phase:game.phase});render();setTimeout(()=>{game.trick=[];game.leadSuit=null;game.leadPlayer=win;game.currentPlayer=win;
if(game.completed===13){game.roundOver=true;render();showResult();return}
if(validPhaseBoundary(game.completed)){game.phase++;game.phaseStart=game.completed;game.phaseTricks=0}
render();nextTurn()},500)}
function cardHTML(c,extra=""){const red=c.suit==="♥"||c.suit==="♦";return `<div class="card ${red?"red ":""}${["J","Q","K"].includes(c.rank)?"face ":""}${extra}" data-id="${c.id}"><div class="corner">${c.rank}<span>${c.suit}</span></div><div class="pip">${["J","Q","K"].includes(c.rank)?c.rank:c.suit}</div></div>`}
function backs(n,side=false){let h="";for(let i=0;i<n;i++)h+=`<div class="back" style="${side?`top:${i*5}px`:`left:${i*17}px`}"></div>`;return h}
function render(){
const r=game.rungSuit;
const selector=players[game.rungSelector];
document.querySelector("#rungBadge").textContent=r;
document.querySelector("#rungPill").innerHTML=`RUNG <strong>${r} ${NAMES[SUITS.indexOf(r)]}</strong>`;
document.querySelector("#rungDeclared").innerHTML=`<span>DECLARED BY</span> <strong>${selector.name}</strong> <i>•</i> <b>${r} ${NAMES[SUITS.indexOf(r)]}</b>`;document.querySelector("#phaseLabel").textContent=game.phase;document.querySelector("#trickLabel").textContent=`${game.completed} / 13`;document.querySelector("#phaseText").textContent=`Phase ${game.phase} · ${game.phaseTricks} tricks`;document.querySelector("#phaseFill").style.width=`${Math.min(100,game.phaseTricks/Math.max(1,13-game.phaseStart)*100)}%`;
players.slice(1).forEach(p=>{document.querySelector("#"+p.id+"Hand").innerHTML=backs(p.hand.length,p.id!=="north");document.querySelector("#"+p.id+"Count").textContent=p.hand.length});
const ph=document.querySelector("#playerHand"), legal=game.currentPlayer===0?legalCards(players[0]):[];ph.innerHTML=players[0].hand.map(c=>cardHTML(c,legal.some(x=>x.id===c.id)?"legal":"disabled")).join("");ph.querySelectorAll(".card").forEach(el=>el.addEventListener("click",()=>playCard("south",el.dataset.id)));
document.querySelectorAll(".slot").forEach(s=>s.innerHTML="");game.trick.forEach(x=>{const slot=document.querySelector("#slot-"+players[x.player].id);slot.innerHTML=cardHTML(x.card)});
const myTurn=game.currentPlayer===0&&!game.roundOver;document.querySelector("#youTag").textContent=myTurn?"YOUR TURN":game.roundOver?"FINISHED":"WAITING";document.querySelector("#youTag").classList.toggle("active",myTurn);
let msg=game.roundOver?"Round complete":(game.completed===0&&game.trick.length===0&&game.currentPlayer===game.rungSelector)?`${selector.name} is selecting the Rung…`:myTurn?(game.leadSuit?`You must follow ${game.leadSuit} ${NAMES[SUITS.indexOf(game.leadSuit)]}`:"Choose any card"):players[game.currentPlayer].name+" is thinking…";document.querySelector("#turnMessage").textContent=msg;document.querySelector("#hint").innerHTML=myTurn?(game.leadSuit?`<strong>Follow suit:</strong> ${game.leadSuit} ${NAMES[SUITS.indexOf(game.leadSuit)]}`:"<strong>Your lead.</strong> Play any card."):"";
}
function showResult(){const you=game.phaseResults.filter(x=>x.winner===0).length,ai=13-you;document.querySelector("#resultTitle").textContent=you>ai?"You win!":you===ai?"Even round.":"Better luck next deal.";document.querySelector("#resultSummary").textContent=`You took ${you} of 13 tricks. The round is complete.`;document.querySelector("#resultStats").innerHTML=`<div><b>${you}</b><span>YOUR TRICKS</span></div><div><b>${ai}</b><span>AI TRICKS</span></div><div><b>${game.phaseResults.length}</b><span>TRICKS PLAYED</span></div>`;document.querySelector("#resultModal").hidden=false}
document.querySelector("#newGame").onclick=startGame;document.querySelector("#playAgain").onclick=()=>{document.querySelector("#resultModal").hidden=true;startGame()};startGame();

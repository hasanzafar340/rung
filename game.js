const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2"];

const SUIT_NAMES = {
  "♠": "Spades",
  "♥": "Hearts",
  "♦": "Diamonds",
  "♣": "Clubs"
};

const RANK_VALUE = {
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "10": 10,
  "J": 11,
  "Q": 12,
  "K": 13,
  "A": 14
};

const gameState = {
  players: [
    { id: 0, name: "You", isHuman: true, hand: [], tricks: 0 },
    { id: 1, name: "Arman", isHuman: false, hand: [], tricks: 0 },
    { id: 2, name: "Bilal", isHuman: false, hand: [], tricks: 0 },
    { id: 3, name: "Danish", isHuman: false, hand: [], tricks: 0 }
  ],

  deck: [],
  rungSuit: null,
  rungDeclarer: null,

  currentPlayer: 0,
  leadPlayer: 0,
  leadSuit: null,

  currentTrick: [],
  completedTricks: 0,

  currentPhase: 1,
  phaseStartTrick: 0,
  phaseTricks: 0,
  phaseResults: [],

  roundResult: null,
  gameStarted: false
};


/* =========================================================
   DECK
========================================================= */

function createDeck() {
  const deck = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        suit,
        rank,
        value: RANK_VALUE[rank]
      });
    }
  }

  return deck;
}


function shuffleDeck(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}


/* =========================================================
   DEAL
========================================================= */

function dealCards() {
  gameState.deck = shuffleDeck(createDeck());

  gameState.players.forEach(player => {
    player.hand = [];
    player.tricks = 0;
  });

  for (let i = 0; i < 13; i++) {
    gameState.players.forEach(player => {
      player.hand.push(gameState.deck.pop());
    });
  }

  gameState.players.forEach(player => {
    player.hand.sort((a, b) => {
      const suitDifference =
        SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);

      if (suitDifference !== 0) {
        return suitDifference;
      }

      return b.value - a.value;
    });
  });
}


/* =========================================================
   RUNG DECLARATION
========================================================= */

function chooseRung() {
  /*
   * In this version the human player declares the Rung.
   * Change this later if you want the dealer/AI to select it.
   */

  gameState.rungDeclarer = 0;

  const player = gameState.players[gameState.rungDeclarer];

  /*
   * Example automatic declaration.
   *
   * The suit with the most cards in the declarer's hand
   * becomes Rung.
   */
  const counts = {
    "♠": 0,
    "♥": 0,
    "♦": 0,
    "♣": 0
  };

  player.hand.forEach(card => {
    counts[card.suit]++;
  });

  gameState.rungSuit = SUITS.reduce((best, suit) => {
    return counts[suit] > counts[best] ? suit : best;
  }, SUITS[0]);

  updateRungDeclarationPanel();

  renderGame();
}


/* =========================================================
   RUNG DECLARATION PANEL
========================================================= */

function updateRungDeclarationPanel() {
  const rungElement =
    document.getElementById("declaredRungSuit");

  const declarerElement =
    document.getElementById("rungDeclaredBy");

  const choiceElement =
    document.getElementById("rungChoiceText");

  if (!rungElement || !declarerElement) {
    return;
  }

  if (!gameState.rungSuit) {
    rungElement.textContent = "Not declared";
  } else {
    rungElement.textContent =
      `${gameState.rungSuit} ${SUIT_NAMES[gameState.rungSuit]}`;
  }

  if (
    gameState.rungDeclarer !== null &&
    gameState.players[gameState.rungDeclarer]
  ) {
    declarerElement.textContent =
      gameState.players[gameState.rungDeclarer].name;
  } else {
    declarerElement.textContent = "—";
  }

  if (choiceElement) {
    if (!gameState.rungSuit) {
      choiceElement.textContent = "Choose the Rung";
    } else {
      choiceElement.textContent = "Rung declared • Play continues";
    }
  }
}


/* =========================================================
   LEGAL CARDS
========================================================= */

function getLegalCards(playerIndex) {
  const player = gameState.players[playerIndex];

  if (!player || player.hand.length === 0) {
    return [];
  }

  /*
   * First card of trick:
   * Any card can be played.
   */
  if (!gameState.leadSuit) {
    return [...player.hand];
  }

  const matchingSuit = player.hand.filter(
    card => card.suit === gameState.leadSuit
  );

  /*
   * Must follow suit when possible.
   */
  if (matchingSuit.length > 0) {
    return matchingSuit;
  }

  /*
   * Player has no cards of the leading suit.
   * Therefore any card is legal, including Rung.
   */
  return [...player.hand];
}


/* =========================================================
   CARD PLAY
========================================================= */

function playCard(playerIndex, cardIndex) {
  if (
    gameState.currentPlayer !== playerIndex ||
    gameState.completedTricks >= 13
  ) {
    return;
  }

  const player = gameState.players[playerIndex];

  if (!player || !player.hand[cardIndex]) {
    return;
  }

  const card = player.hand[cardIndex];

  const legalCards = getLegalCards(playerIndex);

  const legal = legalCards.some(
    legalCard =>
      legalCard.suit === card.suit &&
      legalCard.rank === card.rank
  );

  if (!legal) {
    showMessage(
      `You must follow ${gameState.leadSuit} ${SUIT_NAMES[gameState.leadSuit]}.`
    );

    return;
  }

  player.hand.splice(cardIndex, 1);

  gameState.currentTrick.push({
    playerIndex,
    card
  });

  /*
   * First card establishes the lead suit.
   */
  if (gameState.currentTrick.length === 1) {
    gameState.leadSuit = card.suit;
    gameState.leadPlayer = playerIndex;
  }

  renderGame();

  /*
   * Four cards have now been played.
   */
  if (gameState.currentTrick.length === 4) {
    setTimeout(resolveTrick, 500);
    return;
  }

  /*
   * Next player moves anticlockwise.
   *
   * Seat order:
   *
   *       Player 2
   *          ↑
   *
   * Player 3     Player 1
   *
   *          ↓
   *         YOU
   *
   * From the human/bottom position:
   * bottom → right → top → left → bottom
   */
  gameState.currentPlayer =
    getAnticlockwiseNextPlayer(playerIndex);

  renderGame();

  if (!gameState.players[gameState.currentPlayer].isHuman) {
    setTimeout(aiTurn, 550);
  }
}


/* =========================================================
   ANTICLOCKWISE TURN ORDER
========================================================= */

function getAnticlockwiseNextPlayer(playerIndex) {
  /*
   * Player positions:
   *
   * 0 = YOU / bottom
   * 1 = right
   * 2 = top
   * 3 = left
   *
   * Anticlockwise:
   *
   * bottom → right → top → left → bottom
   */

  const anticlockwiseOrder = [0, 1, 2, 3];

  const position =
    anticlockwiseOrder.indexOf(playerIndex);

  return anticlockwiseOrder[
    (position + 1) % anticlockwiseOrder.length
  ];
}


/* =========================================================
   TRICK WINNER
========================================================= */

function determineTrickWinner() {
  const trick = gameState.currentTrick;

  if (!trick.length) {
    return null;
  }

  let winner = trick[0];

  for (let i = 1; i < trick.length; i++) {
    const current = trick[i];

    if (cardBeats(current.card, winner.card)) {
      winner = current;
    }
  }

  return winner.playerIndex;
}


function cardBeats(candidate, currentWinner) {
  /*
   * Candidate is Rung and current winner isn't.
   */
  if (
    candidate.suit === gameState.rungSuit &&
    currentWinner.suit !== gameState.rungSuit
  ) {
    return true;
  }

  /*
   * Candidate is not Rung but current winner is.
   */
  if (
    candidate.suit !== gameState.rungSuit &&
    currentWinner.suit === gameState.rungSuit
  ) {
    return false;
  }

  /*
   * Both are Rung.
   */
  if (
    candidate.suit === gameState.rungSuit &&
    currentWinner.suit === gameState.rungSuit
  ) {
    return candidate.value > currentWinner.value;
  }

  /*
   * Neither is Rung.
   *
   * Only cards from the lead suit can beat
   * the current winning card.
   */
  if (candidate.suit !== gameState.leadSuit) {
    return false;
  }

  if (currentWinner.suit !== gameState.leadSuit) {
    return true;
  }

  return candidate.value > currentWinner.value;
}


/* =========================================================
   TRICK RESOLUTION
========================================================= */

function resolveTrick() {
  const winnerIndex = determineTrickWinner();

  if (winnerIndex === null) {
    return;
  }

  gameState.players[winnerIndex].tricks++;

  gameState.completedTricks++;
  gameState.phaseTricks++;

  showMessage(
    `${gameState.players[winnerIndex].name} won the trick`
  );

  gameState.currentTrick = [];
  gameState.leadSuit = null;

  /*
   * Winner leads the next trick.
   */
  gameState.leadPlayer = winnerIndex;
  gameState.currentPlayer = winnerIndex;

  renderGame();

  if (gameState.completedTricks >= 13) {
    setTimeout(endRound, 700);
    return;
  }

  if (checkPhaseEnd()) {
    setTimeout(startNextPhase, 700);
    return;
  }

  if (!gameState.players[winnerIndex].isHuman) {
    setTimeout(aiTurn, 600);
  }
}


/* =========================================================
   DYNAMIC PHASE SYSTEM
========================================================= */

function checkPhaseEnd() {
  const completed = gameState.completedTricks;
  const remaining = 13 - completed;

  /*
   * Phase 1 minimum is 5 tricks.
   */
  if (
    gameState.currentPhase === 1 &&
    gameState.phaseTricks >= 5
  ) {
    /*
     * Do not create a phase that would leave only
     * one trick remaining.
     */
    return remaining === 0 || remaining >= 2;
  }

  /*
   * Every later phase requires at least 2 tricks.
   */
  if (
    gameState.currentPhase > 1 &&
    gameState.phaseTricks >= 2
  ) {
    return remaining === 0 || remaining >= 2;
  }

  return false;
}


function startNextPhase() {
  const previousPhase = gameState.currentPhase;

  gameState.phaseResults.push({
    phase: previousPhase,
    tricks: gameState.phaseTricks
  });

  gameState.currentPhase++;
  gameState.phaseStartTrick =
    gameState.completedTricks;
  gameState.phaseTricks = 0;

  showMessage(
    `Phase ${gameState.currentPhase} begins`
  );

  renderGame();

  if (!gameState.players[gameState.currentPlayer].isHuman) {
    setTimeout(aiTurn, 600);
  }
}


/* =========================================================
   AI
========================================================= */

function aiTurn() {
  if (
    gameState.completedTricks >= 13 ||
    gameState.currentTrick.length >= 4
  ) {
    return;
  }

  const player =
    gameState.players[gameState.currentPlayer];

  if (!player || player.isHuman) {
    return;
  }

  const legalCards =
    getLegalCards(gameState.currentPlayer);

  if (!legalCards.length) {
    return;
  }

  const selectedCard =
    aiChooseCard(legalCards);

  const cardIndex =
    player.hand.findIndex(
      card =>
        card.suit === selectedCard.suit &&
        card.rank === selectedCard.rank
    );

  if (cardIndex === -1) {
    return;
  }

  playCard(
    gameState.currentPlayer,
    cardIndex
  );
}


/* =========================================================
   RULE-BASED AI
========================================================= */

function aiChooseCard(legalCards) {
  /*
   * Leading a trick:
   * Prefer a strong non-Rung card.
   */
  if (gameState.currentTrick.length === 0) {
    return [...legalCards].sort(
      (a, b) => a.value - b.value
    )[0];
  }

  /*
   * Try to win the trick cheaply.
   */
  const winningCards = legalCards.filter(card => {
    const simulated = [
      ...gameState.currentTrick,
      {
        playerIndex: gameState.currentPlayer,
        card
      }
    ];

    const oldTrick = gameState.currentTrick;

    gameState.currentTrick = simulated;

    const winner =
      determineTrickWinner();

    gameState.currentTrick = oldTrick;

    return winner === gameState.currentPlayer;
  });

  if (winningCards.length) {
    return [...winningCards].sort(
      (a, b) => a.value - b.value
    )[0];
  }

  /*
   * If we cannot win, discard the lowest-value card.
   */
  return [...legalCards].sort(
    (a, b) => a.value - b.value
  )[0];
}


/* =========================================================
   ROUND
========================================================= */

function endRound() {
  gameState.roundResult =
    gameState.players.map(player => ({
      name: player.name,
      tricks: player.tricks
    }));

  renderGame();

  showMessage("Round complete");
}


/* =========================================================
   RENDER
========================================================= */

function renderGame() {
  updateRungDeclarationPanel();

  /*
   * The existing HTML renderer can use this state.
   * Add your card/table rendering here if your HTML
   * does not already have its own render functions.
   */

  if (typeof renderPlayers === "function") {
    renderPlayers();
  }

  if (typeof renderCards === "function") {
    renderCards();
  }

  if (typeof renderTable === "function") {
    renderTable();
  }

  if (typeof renderStatus === "function") {
    renderStatus();
  }

  if (typeof updateUI === "function") {
    updateUI();
  }
}


/* =========================================================
   MESSAGE
========================================================= */

function showMessage(message) {
  const element =
    document.getElementById("gameMessage");

  if (!element) {
    return;
  }

  element.textContent = message;

  element.classList.add("visible");

  clearTimeout(
    showMessage.timeout
  );

  showMessage.timeout =
    setTimeout(() => {
      element.classList.remove("visible");
    }, 1800);
}


/* =========================================================
   START GAME
========================================================= */

function startGame() {
  gameState.completedTricks = 0;
  gameState.currentPhase = 1;
  gameState.phaseStartTrick = 0;
  gameState.phaseTricks = 0;
  gameState.phaseResults = [];
  gameState.currentTrick = [];
  gameState.leadSuit = null;
  gameState.rungSuit = null;
  gameState.rungDeclarer = null;
  gameState.roundResult = null;
  gameState.gameStarted = true;

  dealCards();

  /*
   * Declare Rung before the first trick.
   */
  chooseRung();

  /*
   * The Rung declarer leads the first trick.
   */
  gameState.currentPlayer =
    gameState.rungDeclarer;

  gameState.leadPlayer =
    gameState.rungDeclarer;

  renderGame();

  if (
    !gameState.players[
      gameState.currentPlayer
    ].isHuman
  ) {
    setTimeout(aiTurn, 700);
  }
}


/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener(
  "DOMContentLoaded",
  () => {
    const startButton =
      document.getElementById("startGame");

    if (startButton) {
      startButton.addEventListener(
        "click",
        startGame
      );
    }

    /*
     * Keep the Rung panel updated even if another
     * part of the UI changes the game state.
     */
    updateRungDeclarationPanel();
  }
);


/* =========================================================
   RUNG DECLARATION + ANTICLOCKWISE PRESENTATION
========================================================= */

(function () {

  window.updateRungDeclarationPanel =
    updateRungDeclarationPanel;

  /*
   * Fixed anticlockwise seating order:
   *
   *             TOP
   *              ↑
   *
   *       LEFT        RIGHT
   *
   *              YOU
   *
   * Movement:
   *
   * YOU → RIGHT → TOP → LEFT → YOU
   */

  window.ANTICLOCKWISE_SEAT_ORDER = [
    "bottom",
    "right",
    "top",
    "left"
  ];

  function updateSeatOrder() {

    if (
      !gameState ||
      !Array.isArray(gameState.players)
    ) {
      return;
    }

    const humanIndex =
      gameState.players.findIndex(
        player => player.isHuman
      );

    if (humanIndex === -1) {
      return;
    }

    const human =
      gameState.players[humanIndex];

    const otherPlayers =
      gameState.players.filter(
        (_, index) => index !== humanIndex
      );

    /*
     * Physical table positions:
     *
     * bottom = YOU
     * right  = next anticlockwise player
     * top    = next
     * left   = next
     */

    gameState.anticlockwisePlayers = [
      human,
      otherPlayers[0],
      otherPlayers[1],
      otherPlayers[2]
    ];
  }

  window.getAnticlockwisePlayers =
    function () {

      updateSeatOrder();

      return (
        gameState.anticlockwisePlayers ||
        gameState.players
      );
    };


  /*
   * Update declaration information periodically.
   * This guarantees that the panel immediately reflects
   * the selected Rung and its declarer.
   */

  setInterval(
    updateRungDeclarationPanel,
    250
  );

  window.addEventListener(
    "load",
    () => {
      updateSeatOrder();
      updateRungDeclarationPanel();
    }
  );

})();
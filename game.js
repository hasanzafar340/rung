/* =========================================================
   RUNG / COURT PIECE
   FULL GAME ENGINE

   Features:
   - 52-card deck
   - 4 players
   - Human + 3 AI
   - Rung / Trump
   - Rung declarer tracking
   - Follow-suit enforcement
   - Anticlockwise turns
   - AI players
   - 13 tricks
   - Dynamic phases
   - Human hand stays visible
   - Only played cards disappear
========================================================= */


/* =========================================================
   CARD DATA
========================================================= */

const SUITS = ["♠", "♥", "♦", "♣"];

const RANKS = [
    "A", "K", "Q", "J", "10",
    "9", "8", "7", "6", "5",
    "4", "3", "2"
];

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


/* =========================================================
   TABLE SEATING
=========================================================

                  TOP
                 PLAYER 2
                    ↑

        LEFT                    RIGHT
       PLAYER 3                PLAYER 1

                    ↓
                   YOU
                 PLAYER 0

Anticlockwise movement:

YOU
 ↓
RIGHT
 ↓
TOP
 ↓
LEFT
 ↓
YOU
========================================================= */

const SEAT_ORDER = [
    "bottom",
    "right",
    "top",
    "left"
];


/* =========================================================
   GAME STATE
========================================================= */

const gameState = {

    players: [

        {
            id: 0,
            name: "You",
            isHuman: true,
            hand: [],
            tricks: 0,
            seat: "bottom"
        },

        {
            id: 1,
            name: "Arman",
            isHuman: false,
            hand: [],
            tricks: 0,
            seat: "right"
        },

        {
            id: 2,
            name: "Bilal",
            isHuman: false,
            hand: [],
            tricks: 0,
            seat: "top"
        },

        {
            id: 3,
            name: "Danish",
            isHuman: false,
            hand: [],
            tricks: 0,
            seat: "left"
        }

    ],

    deck: [],

    /* RUNG */
    rungSuit: null,
    rungDeclarer: null,

    /* TURN */
    currentPlayer: 0,
    leadPlayer: 0,
    leadSuit: null,

    /* TRICK */
    currentTrick: [],
    completedTricks: 0,

    /* PHASE */
    currentPhase: 1,
    phaseStartTrick: 0,
    phaseTricks: 0,
    phaseResults: [],

    /* RESULT */
    roundResult: null,

    /* GAME */
    gameStarted: false,
    waitingForRung: false

};


/* =========================================================
   UTILITY FUNCTIONS
========================================================= */

function cardKey(card) {

    return `${card.rank}${card.suit}`;

}


function playerName(playerIndex) {

    if (!gameState.players[playerIndex]) {
        return "—";
    }

    return gameState.players[playerIndex].name;

}


function getHumanPlayer() {

    return gameState.players.find(
        player => player.isHuman
    );

}


function isRedSuit(suit) {

    return suit === "♥" || suit === "♦";

}


/* =========================================================
   CREATE DECK
========================================================= */

function createDeck() {

    const deck = [];

    for (const suit of SUITS) {

        for (const rank of RANKS) {

            deck.push({

                suit: suit,
                rank: rank,
                value: RANK_VALUE[rank]

            });

        }

    }

    return deck;

}


/* =========================================================
   SHUFFLE
========================================================= */

function shuffleDeck(deck) {

    for (
        let i = deck.length - 1;
        i > 0;
        i--
    ) {

        const j =
            Math.floor(
                Math.random() * (i + 1)
            );

        [
            deck[i],
            deck[j]
        ] = [
            deck[j],
            deck[i]
        ];

    }

    return deck;

}


/* =========================================================
   DEAL CARDS
========================================================= */

function dealCards() {

    gameState.deck =
        shuffleDeck(
            createDeck()
        );

    /*
     * Clear existing hands.
     * This happens ONLY when starting a new game.
     */
    gameState.players.forEach(player => {

        player.hand = [];
        player.tricks = 0;

    });


    /*
     * Deal exactly 13 cards to each player.
     */
    for (let round = 0; round < 13; round++) {

        /*
         * Deal anticlockwise.
         */
        for (const player of gameState.players) {

            player.hand.push(
                gameState.deck.pop()
            );

        }

    }


    /*
     * Sort each hand.
     */
    gameState.players.forEach(player => {

        player.hand.sort((a, b) => {

            const suitDifference =
                SUITS.indexOf(a.suit) -
                SUITS.indexOf(b.suit);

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

/*
 * Current automatic declaration:
 *
 * YOU declare Rung.
 *
 * The suit with the most cards in your hand
 * becomes Rung.
 *
 * The important part is that BOTH values are stored:
 *
 * gameState.rungSuit
 * gameState.rungDeclarer
 */

function chooseRung() {

    const declarerIndex = 0;

    gameState.rungDeclarer =
        declarerIndex;

    gameState.waitingForRung =
        false;

    const declarer =
        gameState.players[
            declarerIndex
        ];


    const suitCount = {

        "♠": 0,
        "♥": 0,
        "♦": 0,
        "♣": 0

    };


    declarer.hand.forEach(card => {

        suitCount[card.suit]++;

    });


    gameState.rungSuit =
        SUITS.reduce(
            (bestSuit, currentSuit) => {

                if (
                    suitCount[currentSuit] >
                    suitCount[bestSuit]
                ) {

                    return currentSuit;

                }

                return bestSuit;

            },
            SUITS[0]
        );


    updateRungDeclarationPanel();

}


/* =========================================================
   MANUAL RUNG SELECTION
========================================================= */

/*
 * You can call:
 *
 * selectRung("♠")
 * selectRung("♥")
 * selectRung("♦")
 * selectRung("♣")
 *
 * from HTML buttons.
 */

function selectRung(suit) {

    if (!SUITS.includes(suit)) {
        return;
    }

    if (!gameState.gameStarted) {
        return;
    }

    gameState.rungSuit =
        suit;

    gameState.rungDeclarer =
        gameState.currentPlayer;

    gameState.waitingForRung =
        false;

    updateRungDeclarationPanel();

    renderGame();

    setTimeout(
        startFirstTrick,
        450
    );

}


window.selectRung =
    selectRung;


/* =========================================================
   RUNG INFORMATION PANEL
========================================================= */

function updateRungDeclarationPanel() {

    const rungElement =
        document.getElementById(
            "declaredRungSuit"
        );

    const declarerElement =
        document.getElementById(
            "rungDeclaredBy"
        );

    const choiceElement =
        document.getElementById(
            "rungChoiceText"
        );


    /*
     * If the current HTML does not have
     * the Rung panel, simply stop.
     */
    if (
        !rungElement ||
        !declarerElement
    ) {

        return;

    }


    /*
     * RUNG
     */
    if (gameState.rungSuit) {

        rungElement.textContent =
            `${gameState.rungSuit} ${SUIT_NAMES[gameState.rungSuit]}`;

    } else {

        rungElement.textContent =
            "Not declared";

    }


    /*
     * DECLARED BY
     */
    if (
        gameState.rungDeclarer !== null &&
        gameState.players[
            gameState.rungDeclarer
        ]
    ) {

        declarerElement.textContent =
            gameState.players[
                gameState.rungDeclarer
            ].name;

    } else {

        declarerElement.textContent =
            "—";

    }


    /*
     * Bottom helper text.
     */
    if (choiceElement) {

        if (!gameState.rungSuit) {

            choiceElement.textContent =
                "Rung not declared";

        }

        else if (
            gameState.completedTricks === 0
        ) {

            choiceElement.textContent =
                "Choose any card";

        }

        else {

            choiceElement.textContent =
                "Rung declared";

        }

    }

}


/* =========================================================
   LEGAL CARDS
========================================================= */

function getLegalCards(playerIndex) {

    const player =
        gameState.players[
            playerIndex
        ];


    if (
        !player ||
        player.hand.length === 0
    ) {

        return [];

    }


    /*
     * No lead suit.
     *
     * Any card can be played.
     */
    if (!gameState.leadSuit) {

        return [
            ...player.hand
        ];

    }


    /*
     * Find cards matching
     * the lead suit.
     */
    const matchingCards =
        player.hand.filter(
            card =>
                card.suit ===
                gameState.leadSuit
        );


    /*
     * Player MUST follow suit
     * if possible.
     */
    if (
        matchingCards.length > 0
    ) {

        return matchingCards;

    }


    /*
     * Player does not have
     * the lead suit.
     *
     * Any card is legal.
     */
    return [
        ...player.hand
    ];

}


/* =========================================================
   CARD COMPARISON
========================================================= */

function cardBeats(
    candidate,
    currentWinner
) {

    const candidateIsRung =
        candidate.suit ===
        gameState.rungSuit;

    const winnerIsRung =
        currentWinner.suit ===
        gameState.rungSuit;


    /*
     * Rung beats non-Rung.
     */
    if (
        candidateIsRung &&
        !winnerIsRung
    ) {

        return true;

    }


    /*
     * Non-Rung cannot beat Rung.
     */
    if (
        !candidateIsRung &&
        winnerIsRung
    ) {

        return false;

    }


    /*
     * Both are Rung.
     */
    if (
        candidateIsRung &&
        winnerIsRung
    ) {

        return (
            candidate.value >
            currentWinner.value
        );

    }


    /*
     * Neither is Rung.
     *
     * Candidate must follow
     * the lead suit.
     */
    if (
        candidate.suit !==
        gameState.leadSuit
    ) {

        return false;

    }


    /*
     * Current winner is not
     * the lead suit.
     */
    if (
        currentWinner.suit !==
        gameState.leadSuit
    ) {

        return true;

    }


    return (
        candidate.value >
        currentWinner.value
    );

}


/* =========================================================
   FIND TRICK WINNER
========================================================= */

function determineTrickWinner() {

    if (
        gameState.currentTrick.length === 0
    ) {

        return null;

    }


    let winner =
        gameState.currentTrick[0];


    for (
        let i = 1;
        i < gameState.currentTrick.length;
        i++
    ) {

        const candidate =
            gameState.currentTrick[i];


        if (
            cardBeats(
                candidate.card,
                winner.card
            )
        ) {

            winner =
                candidate;

        }

    }


    return winner.playerIndex;

}


/* =========================================================
   ANTICLOCKWISE TURN
========================================================= */

function getAnticlockwiseNextPlayer(
    playerIndex
) {

    const currentPlayer =
        gameState.players[
            playerIndex
        ];


    if (!currentPlayer) {

        return (
            (playerIndex + 1) % 4
        );

    }


    const currentSeat =
        currentPlayer.seat;


    const currentPosition =
        SEAT_ORDER.indexOf(
            currentSeat
        );


    if (
        currentPosition === -1
    ) {

        return (
            (playerIndex + 1) % 4
        );

    }


    const nextPosition =
        (
            currentPosition + 1
        ) %
        SEAT_ORDER.length;


    const nextSeat =
        SEAT_ORDER[
            nextPosition
        ];


    const nextPlayer =
        gameState.players.find(
            player =>
                player.seat ===
                nextSeat
        );


    if (nextPlayer) {

        return nextPlayer.id;

    }


    return (
        (playerIndex + 1) % 4
    );

}


/* =========================================================
   PLAY CARD
========================================================= */

function playCard(
    playerIndex,
    cardIndex
) {

    /*
     * Game must be running.
     */
    if (
        !gameState.gameStarted
    ) {

        return;

    }


    /*
     * Do not allow cards while
     * Rung is being selected.
     */
    if (
        gameState.waitingForRung
    ) {

        return;

    }


    /*
     * Only current player can play.
     */
    if (
        gameState.currentPlayer !==
        playerIndex
    ) {

        return;

    }


    /*
     * Round complete.
     */
    if (
        gameState.completedTricks >= 13
    ) {

        return;

    }


    const player =
        gameState.players[
            playerIndex
        ];


    if (!player) {

        return;

    }


    const card =
        player.hand[
            cardIndex
        ];


    if (!card) {

        return;

    }


    /*
     * Determine legal cards.
     */
    const legalCards =
        getLegalCards(
            playerIndex
        );


    /*
     * Check legality.
     */
    const isLegal =
        legalCards.some(
            legalCard =>
                cardKey(
                    legalCard
                ) ===
                cardKey(
                    card
                )
        );


    if (!isLegal) {

        if (gameState.leadSuit) {

            showMessage(
                `You must follow ${gameState.leadSuit} ${SUIT_NAMES[gameState.leadSuit]}`
            );

        }

        return;

    }


    /*
     * =============================================
     * IMPORTANT CARD FIX
     * =============================================
     *
     * Remove ONLY this card.
     *
     * Do NOT:
     *
     * player.hand = []
     *
     * Do NOT recreate the hand.
     *
     * Do NOT call dealCards().
     */
    player.hand.splice(
        cardIndex,
        1
    );


    /*
     * Put the played card
     * into the center trick.
     */
    gameState.currentTrick.push({

        playerIndex:
            playerIndex,

        card:
            card

    });


    /*
     * First card establishes
     * the lead suit.
     */
    if (
        gameState.currentTrick.length === 1
    ) {

        gameState.leadSuit =
            card.suit;

        gameState.leadPlayer =
            playerIndex;

    }


    /*
     * Update the screen immediately.
     *
     * The remaining cards are
     * still inside player.hand.
     */
    renderGame();


    /*
     * Four cards = trick complete.
     */
    if (
        gameState.currentTrick.length === 4
    ) {

        setTimeout(
            resolveTrick,
            600
        );

        return;

    }


    /*
     * Move anticlockwise.
     */
    gameState.currentPlayer =
        getAnticlockwiseNextPlayer(
            playerIndex
        );


    renderGame();


    /*
     * AI plays automatically.
     */
    const nextPlayer =
        gameState.players[
            gameState.currentPlayer
        ];


    if (
        nextPlayer &&
        !nextPlayer.isHuman
    ) {

        setTimeout(
            aiTurn,
            650
        );

    }

}


/* =========================================================
   RESOLVE TRICK
========================================================= */

function resolveTrick() {

    const winnerIndex =
        determineTrickWinner();


    if (
        winnerIndex === null
    ) {

        return;

    }


    /*
     * Winner receives trick.
     */
    gameState.players[
        winnerIndex
    ].tricks++;


    gameState.completedTricks++;

    gameState.phaseTricks++;


    showMessage(
        `${playerName(winnerIndex)} won the trick`
    );


    /*
     * Winner leads next trick.
     */
    gameState.leadPlayer =
        winnerIndex;

    gameState.currentPlayer =
        winnerIndex;


    renderGame();


    /*
     * Keep trick visible briefly.
     */
    setTimeout(
        () => {

            gameState.currentTrick = [];

            gameState.leadSuit = null;


            renderGame();


            /*
             * 13 tricks completed.
             */
            if (
                gameState.completedTricks >= 13
            ) {

                endRound();

                return;

            }


            /*
             * Check phase.
             */
            if (
                checkPhaseEnd()
            ) {

                startNextPhase();

                return;

            }


            /*
             * AI winner starts next trick.
             */
            const nextPlayer =
                gameState.players[
                    gameState.currentPlayer
                ];


            if (
                nextPlayer &&
                !nextPlayer.isHuman
            ) {

                setTimeout(
                    aiTurn,
                    550
                );

            }

        },
        450
    );

}


/* =========================================================
   DYNAMIC PHASE SYSTEM
========================================================= */

function checkPhaseEnd() {

    const completed =
        gameState.completedTricks;


    const remaining =
        13 - completed;


    /*
     * PHASE 1
     *
     * Minimum = 5 tricks.
     */
    if (
        gameState.currentPhase === 1
    ) {

        if (
            gameState.phaseTricks < 5
        ) {

            return false;

        }


        /*
         * Never create a phase
         * leaving only 1 trick.
         */
        return (
            remaining === 0 ||
            remaining >= 2
        );

    }


    /*
     * PHASE 2+
     *
     * Minimum = 2 tricks.
     */
    if (
        gameState.phaseTricks < 2
    ) {

        return false;

    }


    return (
        remaining === 0 ||
        remaining >= 2
    );

}


/* =========================================================
   START NEXT PHASE
========================================================= */

function startNextPhase() {

    /*
     * Save previous phase.
     */
    gameState.phaseResults.push({

        phase:
            gameState.currentPhase,

        tricks:
            gameState.phaseTricks

    });


    /*
     * Advance phase.
     */
    gameState.currentPhase++;


    gameState.phaseStartTrick =
        gameState.completedTricks;


    gameState.phaseTricks = 0;


    showMessage(
        `Phase ${gameState.currentPhase} begins`
    );


    renderGame();


    /*
     * AI starts if winner
     * is an AI.
     */
    const player =
        gameState.players[
            gameState.currentPlayer
        ];


    if (
        player &&
        !player.isHuman
    ) {

        setTimeout(
            aiTurn,
            650
        );

    }

}


/* =========================================================
   AI CARD SELECTION
========================================================= */

function aiChooseCard(
    legalCards
) {

    if (
        legalCards.length === 0
    ) {

        return null;

    }


    /*
     * If AI is leading:
     *
     * Prefer a low non-Rung card.
     */
    if (
        gameState.currentTrick.length === 0
    ) {

        const nonRungCards =
            legalCards.filter(
                card =>
                    card.suit !==
                    gameState.rungSuit
            );


        const choices =
            nonRungCards.length > 0
                ? nonRungCards
                : legalCards;


        return [
            ...choices
        ].sort(
            (a, b) =>
                a.value - b.value
        )[0];

    }


    /*
     * Find cards capable
     * of winning the trick.
     */
    const winningCards = [];


    for (
        const card of legalCards
    ) {

        const simulatedTrick = [

            ...gameState.currentTrick,

            {
                playerIndex:
                    gameState.currentPlayer,

                card:
                    card
            }

        ];


        const originalTrick =
            gameState.currentTrick;


        /*
         * Temporarily simulate.
         */
        gameState.currentTrick =
            simulatedTrick;


        const winner =
            determineTrickWinner();


        /*
         * Restore immediately.
         */
        gameState.currentTrick =
            originalTrick;


        if (
            winner ===
            gameState.currentPlayer
        ) {

            winningCards.push(
                card
            );

        }

    }


    /*
     * If AI can win:
     *
     * use the lowest winning card.
     */
    if (
        winningCards.length > 0
    ) {

        return [
            ...winningCards
        ].sort(
            (a, b) =>
                a.value - b.value
        )[0];

    }


    /*
     * Cannot win.
     *
     * Throw away lowest card.
     */
    return [
        ...legalCards
    ].sort(
        (a, b) =>
            a.value - b.value
    )[0];

}


/* =========================================================
   AI TURN
========================================================= */

function aiTurn() {

    if (
        !gameState.gameStarted
    ) {

        return;

    }


    if (
        gameState.waitingForRung
    ) {

        return;

    }


    if (
        gameState.currentTrick.length >= 4
    ) {

        return;

    }


    const player =
        gameState.players[
            gameState.currentPlayer
        ];


    if (
        !player ||
        player.isHuman
    ) {

        return;

    }


    const legalCards =
        getLegalCards(
            player.id
        );


    const selectedCard =
        aiChooseCard(
            legalCards
        );


    if (!selectedCard) {

        return;

    }


    const cardIndex =
        player.hand.findIndex(
            card =>
                cardKey(card) ===
                cardKey(selectedCard)
        );


    if (
        cardIndex === -1
    ) {

        return;

    }


    playCard(
        player.id,
        cardIndex
    );

}


/* =========================================================
   FIRST TRICK
========================================================= */

function startFirstTrick() {

    /*
     * Rung declarer leads.
     */
    gameState.currentPlayer =
        gameState.rungDeclarer;


    gameState.leadPlayer =
        gameState.rungDeclarer;


    gameState.leadSuit =
        null;


    gameState.currentTrick =
        [];


    renderGame();


    const player =
        gameState.players[
            gameState.currentPlayer
        ];


    if (
        player &&
        !player.isHuman
    ) {

        setTimeout(
            aiTurn,
            650
        );

    }

}


/* =========================================================
   END ROUND
========================================================= */

function endRound() {

    gameState.roundResult =
        gameState.players.map(
            player => ({

                name:
                    player.name,

                tricks:
                    player.tricks

            })
        );


    renderGame();


    showMessage(
        "Round complete"
    );

}


/* =========================================================
   HUMAN HAND RENDER
========================================================= */

/*
 * THIS IS THE IMPORTANT PART.
 *
 * The visible hand is generated from:
 *
 * gameState.players[0].hand
 *
 * We NEVER modify that array here.
 *
 * If you have 13 cards:
 *
 * 13 → play → 12
 * 12 → play → 11
 * 11 → play → 10
 *
 * etc.
 */

function renderHumanHand() {

    const container =
        document.getElementById(
            "playerHand"
        );


    if (!container) {

        return;

    }


    const player =
        getHumanPlayer();


    if (!player) {

        return;

    }


    /*
     * Clear ONLY the visual HTML.
     *
     * This does NOT clear
     * player.hand.
     */
    container.innerHTML = "";


    /*
     * Determine which cards
     * are currently legal.
     */
    const legalCards =

        gameState.currentPlayer ===
            player.id &&

        !gameState.waitingForRung

            ?

        getLegalCards(
            player.id
        )

            :

        [];


    /*
     * Render EVERY remaining
     * card in the player's hand.
     */
    player.hand.forEach(
        (card, index) => {

            const cardElement =
                document.createElement(
                    "button"
                );


            cardElement.type =
                "button";


            cardElement.className =
                "playing-card";


            /*
             * Check legality.
             */
            const isLegal =
                legalCards.some(
                    legalCard =>
                        cardKey(
                            legalCard
                        ) ===
                        cardKey(
                            card
                        )
                );


            /*
             * Highlight playable cards.
             */
            if (
                gameState.currentPlayer ===
                    player.id &&

                !gameState.waitingForRung
            ) {

                cardElement.classList.toggle(
                    "playable",
                    isLegal
                );


                cardElement.classList.toggle(
                    "disabled",
                    !isLegal
                );

            }


            const colorClass =
                isRedSuit(card.suit)
                    ? "red"
                    : "black";


            /*
             * Real card face.
             */
            cardElement.innerHTML = `

                <span
                    class="card-corner ${colorClass}"
                >

                    <span class="card-rank">
                        ${card.rank}
                    </span>

                    <span class="card-suit">
                        ${card.suit}
                    </span>

                </span>


                <span
                    class="card-center ${colorClass}"
                >
                    ${card.suit}
                </span>


                <span
                    class="card-corner bottom ${colorClass}"
                >

                    <span class="card-rank">
                        ${card.rank}
                    </span>

                    <span class="card-suit">
                        ${card.suit}
                    </span>

                </span>

            `;


            /*
             * ONLY legal cards
             * can be clicked.
             */
            if (isLegal) {

                cardElement.addEventListener(
                    "click",
                    () => {

                        playCard(
                            player.id,
                            index
                        );

                    }
                );

            }


            container.appendChild(
                cardElement
            );

        }
    );

}


/* =========================================================
   AI CARD BACKS
========================================================= */

function renderAIHands() {

    gameState.players

        .filter(
            player =>
                !player.isHuman
        )

        .forEach(
            player => {

                /*
                 * Try common selector formats.
                 */
                const container =
                    document.querySelector(
                        `[data-player-id="${player.id}"] .player-hand`
                    );


                if (!container) {

                    return;

                }


                container.innerHTML =
                    "";


                /*
                 * One card back
                 * for each remaining card.
                 */
                player.hand.forEach(
                    () => {

                        const cardBack =
                            document.createElement(
                                "div"
                            );


                        cardBack.className =
                            "playing-card card-back";


                        cardBack.innerHTML = `

                            <div
                                class="card-back-pattern"
                            >
                                <span>R</span>
                            </div>

                        `;


                        container.appendChild(
                            cardBack
                        );

                    }
                );

            }
        );

}


/* =========================================================
   CENTER TRICK
========================================================= */

function renderCurrentTrick() {

    const container =
        document.getElementById(
            "currentTrick"
        );


    if (!container) {

        return;

    }


    container.innerHTML =
        "";


    gameState.currentTrick.forEach(
        play => {

            const cardElement =
                document.createElement(
                    "div"
                );


            cardElement.className =
                "playing-card trick-card";


            const colorClass =
                isRedSuit(
                    play.card.suit
                )
                    ? "red"
                    : "black";


            cardElement.innerHTML = `

                <span
                    class="card-corner ${colorClass}"
                >

                    <span class="card-rank">
                        ${play.card.rank}
                    </span>

                    <span class="card-suit">
                        ${play.card.suit}
                    </span>

                </span>


                <span
                    class="card-center ${colorClass}"
                >
                    ${play.card.suit}
                </span>


                <span
                    class="card-corner bottom ${colorClass}"
                >

                    <span class="card-rank">
                        ${play.card.rank}
                    </span>

                    <span class="card-suit">
                        ${play.card.suit}
                    </span>

                </span>

            `;


            container.appendChild(
                cardElement
            );

        }
    );

}


/* =========================================================
   STATUS DISPLAY
========================================================= */

function renderStatus() {

    /*
     * RUNG
     */
    const rungStatus =
        document.getElementById(
            "rungStatus"
        );


    if (rungStatus) {

        rungStatus.textContent =
            gameState.rungSuit
                ? `${gameState.rungSuit} ${SUIT_NAMES[gameState.rungSuit]}`
                : "Not declared";

    }


    /*
     * PHASE
     */
    const phaseStatus =
        document.getElementById(
            "phaseStatus"
        );


    if (phaseStatus) {

        phaseStatus.textContent =
            `Phase ${gameState.currentPhase}`;

    }


    /*
     * TRICK
     */
    const trickStatus =
        document.getElementById(
            "trickStatus"
        );


    if (trickStatus) {

        trickStatus.textContent =
            `Trick ${Math.min(
                gameState.completedTricks + 1,
                13
            )} / 13`;

    }


    /*
     * TURN
     */
    const turnStatus =
        document.getElementById(
            "turnStatus"
        );


    if (turnStatus) {

        turnStatus.textContent =
            `${playerName(
                gameState.currentPlayer
            )}'s turn`;

    }

}


/* =========================================================
   MAIN RENDER
========================================================= */

/*
 * IMPORTANT:
 *
 * renderGame() ONLY displays the current state.
 *
 * It does NOT:
 *
 * - deal cards
 * - clear cards
 * - remove cards
 * - change the current player
 * - change Rung
 * - reset tricks
 */

function renderGame() {

    /*
     * Rung information.
     */
    updateRungDeclarationPanel();


    /*
     * Human cards.
     */
    renderHumanHand();


    /*
     * AI cards.
     */
    renderAIHands();


    /*
     * Center trick.
     */
    renderCurrentTrick();


    /*
     * Status.
     */
    renderStatus();


    /*
     * If the original project has
     * additional render functions,
     * keep them compatible.
     */
    if (
        typeof renderPlayers ===
        "function"
    ) {

        try {

            renderPlayers();

        }

        catch (error) {

            console.warn(
                "renderPlayers error:",
                error
            );

        }

    }


    /*
     * IMPORTANT:
     *
     * Render the human hand AGAIN
     * after other renderers.
     *
     * This protects it from another
     * renderer accidentally clearing it.
     */
    renderHumanHand();


    /*
     * Rung panel last.
     */
    updateRungDeclarationPanel();

}


/* =========================================================
   MESSAGE
========================================================= */

function showMessage(message) {

    const element =
        document.getElementById(
            "gameMessage"
        );


    if (!element) {

        return;

    }


    element.textContent =
        message;


    element.classList.add(
        "visible"
    );


    clearTimeout(
        showMessage.timeout
    );


    showMessage.timeout =
        setTimeout(
            () => {

                element.classList.remove(
                    "visible"
                );

            },
            1800
        );

}


/* =========================================================
   START GAME
========================================================= */

function startGame() {

    /*
     * Reset game state.
     */
    gameState.deck = [];

    gameState.rungSuit =
        null;

    gameState.rungDeclarer =
        null;

    gameState.currentPlayer =
        0;

    gameState.leadPlayer =
        0;

    gameState.leadSuit =
        null;

    gameState.currentTrick =
        [];

    gameState.completedTricks =
        0;

    gameState.currentPhase =
        1;

    gameState.phaseStartTrick =
        0;

    gameState.phaseTricks =
        0;

    gameState.phaseResults =
        [];

    gameState.roundResult =
        null;

    gameState.gameStarted =
        true;

    gameState.waitingForRung =
        false;


    /*
     * Deal a fresh deck.
     */
    dealCards();


    /*
     * Declare Rung.
     */
    chooseRung();


    /*
     * Rung declarer leads.
     */
    startFirstTrick();

}


/* =========================================================
   RESET
========================================================= */

function resetGame() {

    startGame();

}


/* =========================================================
   GLOBAL FUNCTIONS
========================================================= */

window.gameState =
    gameState;

window.createDeck =
    createDeck;

window.shuffleDeck =
    shuffleDeck;

window.dealCards =
    dealCards;

window.getLegalCards =
    getLegalCards;

window.playCard =
    playCard;

window.determineTrickWinner =
    determineTrickWinner;

window.checkPhaseEnd =
    checkPhaseEnd;

window.startNextPhase =
    startNextPhase;

window.aiChooseCard =
    aiChooseCard;

window.renderGame =
    renderGame;

window.startGame =
    startGame;

window.resetGame =
    resetGame;

window.updateRungDeclarationPanel =
    updateRungDeclarationPanel;

window.getAnticlockwiseNextPlayer =
    getAnticlockwiseNextPlayer;


/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const startButton =
            document.getElementById(
                "startGame"
            );


        if (startButton) {

            startButton.addEventListener(
                "click",
                startGame
            );

        }


        const restartButton =
            document.getElementById(
                "restartGame"
            );


        if (restartButton) {

            restartButton.addEventListener(
                "click",
                resetGame
            );

        }


        updateRungDeclarationPanel();

    }
);


/* =========================================================
   KEEP RUNG PANEL UPDATED
========================================================= */

setInterval(
    updateRungDeclarationPanel,
    250
);
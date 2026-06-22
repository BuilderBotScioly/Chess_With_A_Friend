const STORAGE_KEY = "castle-ledger-state-v1";
const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const PIECE_MARKS = {
  p: "P",
  r: "R",
  n: "N",
  b: "B",
  q: "Q",
  k: "K",
};
const PIECE_NAMES = {
  p: "pawn",
  r: "rook",
  n: "knight",
  b: "bishop",
  q: "queen",
  k: "king",
};
const PROMOTION_CHOICES = ["q", "r", "b", "n"];

const elements = {
  board: document.querySelector("#board"),
  currentTurnLabel: document.querySelector("#currentTurnLabel"),
  flipBoardButton: document.querySelector("#flipBoardButton"),
  gameStatus: document.querySelector("#gameStatus"),
  gameActions: document.querySelector("#gameActions"),
  moveList: document.querySelector("#moveList"),
  summaryCards: document.querySelector("#summaryCards"),
  newGameForm: document.querySelector("#newGameForm"),
  startGameButton: document.querySelector("#startGameButton"),
  newGameHint: document.querySelector("#newGameHint"),
  whitePlayerSelect: document.querySelector("#whitePlayerSelect"),
  blackPlayerSelect: document.querySelector("#blackPlayerSelect"),
  profileForm: document.querySelector("#profileForm"),
  profileNameInput: document.querySelector("#profileNameInput"),
  profileList: document.querySelector("#profileList"),
  physicalGameForm: document.querySelector("#physicalGameForm"),
  physicalWhiteSelect: document.querySelector("#physicalWhiteSelect"),
  physicalBlackSelect: document.querySelector("#physicalBlackSelect"),
  physicalResultSelect: document.querySelector("#physicalResultSelect"),
  physicalDateInput: document.querySelector("#physicalDateInput"),
  physicalNotesInput: document.querySelector("#physicalNotesInput"),
  physicalHint: document.querySelector("#physicalHint"),
  historyList: document.querySelector("#historyList"),
  promotionTray: document.querySelector("#promotionTray"),
  promotionOptions: document.querySelector("#promotionOptions"),
};

const uiState = {
  selectedSquare: null,
  legalMoves: [],
  pendingPromotion: null,
};

const state = loadState();

initialize();

function initialize() {
  if (!elements.physicalDateInput.value) {
    elements.physicalDateInput.value = todayDateString();
  }

  bindEvents();
  renderApp();
}

function bindEvents() {
  elements.profileForm.addEventListener("submit", handleProfileSubmit);
  elements.profileNameInput.addEventListener("input", () => {
    elements.profileNameInput.setCustomValidity("");
  });
  elements.newGameForm.addEventListener("submit", handleNewGameSubmit);
  elements.newGameForm.addEventListener("change", renderFormHints);
  elements.physicalGameForm.addEventListener("submit", handlePhysicalGameSubmit);
  elements.physicalGameForm.addEventListener("change", renderFormHints);
  elements.board.addEventListener("click", handleBoardClick);
  elements.gameActions.addEventListener("click", handleGameActionClick);
  elements.flipBoardButton.addEventListener("click", handleBoardFlip);
  elements.promotionOptions.addEventListener("click", handlePromotionClick);
}

function loadState() {
  try {
    const rawState = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return normalizeState(rawState);
  } catch (error) {
    return normalizeState(null);
  }
}

function normalizeState(rawState) {
  return {
    profiles: Array.isArray(rawState?.profiles) ? rawState.profiles : [],
    games: Array.isArray(rawState?.games) ? rawState.games : [],
    currentGame: rawState?.currentGame ?? null,
    boardOrientation: rawState?.boardOrientation === "b" ? "b" : "w",
  };
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderApp() {
  renderSummaryCards();
  renderSelectOptions();
  renderFormHints();
  renderBoard();
  renderStatusCard();
  renderMoveList();
  renderProfiles();
  renderHistory();
  renderPromotionTray();
}

function renderSummaryCards() {
  const decisiveGames = state.games.filter((game) => game.result !== "draw").length;
  const physicalGames = state.games.filter((game) => game.source === "physical").length;
  const activeGame = state.currentGame?.status === "active" ? 1 : 0;
  const cards = [
    { value: state.profiles.length, label: "Profiles" },
    { value: state.games.length, label: "Games logged" },
    { value: decisiveGames, label: "Wins recorded" },
    { value: activeGame ? "Live" : physicalGames, label: activeGame ? "Board match" : "Physical logs" },
  ];

  elements.summaryCards.innerHTML = cards
    .map(
      (card) => `
        <article class="summary-card">
          <strong>${card.value}</strong>
          <span>${card.label}</span>
        </article>
      `
    )
    .join("");
}

function renderSelectOptions() {
  const profileOptions = state.profiles
    .map((profile) => `<option value="${profile.id}">${escapeHtml(profile.name)}</option>`)
    .join("");

  const placeholder = `<option value="">Create profiles first</option>`;
  elements.whitePlayerSelect.innerHTML = state.profiles.length ? profileOptions : placeholder;
  elements.blackPlayerSelect.innerHTML = state.profiles.length ? profileOptions : placeholder;
  elements.physicalWhiteSelect.innerHTML = state.profiles.length ? profileOptions : placeholder;
  elements.physicalBlackSelect.innerHTML = state.profiles.length ? profileOptions : placeholder;

  syncSelectPair(elements.whitePlayerSelect, elements.blackPlayerSelect);
  syncSelectPair(elements.physicalWhiteSelect, elements.physicalBlackSelect);
}

function syncSelectPair(primarySelect, secondarySelect) {
  const profileIds = state.profiles.map((profile) => profile.id);
  const firstId = profileIds[0] ?? "";
  const secondId = profileIds.find((profileId) => profileId !== firstId) ?? firstId;
  const nextPrimary = profileIds.includes(primarySelect.value) ? primarySelect.value : firstId;
  let nextSecondary = profileIds.includes(secondarySelect.value) ? secondarySelect.value : secondId;

  if (nextSecondary === nextPrimary && profileIds.length > 1) {
    nextSecondary = profileIds.find((profileId) => profileId !== nextPrimary) ?? secondId;
  }

  primarySelect.value = nextPrimary;
  secondarySelect.value = nextSecondary;
}

function renderFormHints() {
  const activeGame = state.currentGame?.status === "active";
  const hasEnoughProfiles = state.profiles.length >= 2;
  const digitalPlayersDistinct = elements.whitePlayerSelect.value !== elements.blackPlayerSelect.value;
  const physicalPlayersDistinct = elements.physicalWhiteSelect.value !== elements.physicalBlackSelect.value;
  const canStartGame = hasEnoughProfiles && !activeGame && digitalPlayersDistinct;
  const canLogPhysical = hasEnoughProfiles && physicalPlayersDistinct;

  elements.startGameButton.disabled = !canStartGame;
  elements.physicalGameForm.querySelector('button[type="submit"]').disabled = !canLogPhysical;

  if (!hasEnoughProfiles) {
    elements.newGameHint.textContent = "Create at least two profiles to start a tracked match.";
    elements.physicalHint.textContent = "Create at least two profiles before logging a physical game.";
    return;
  }

  if (activeGame) {
    elements.newGameHint.textContent = "Finish the active board match before starting another tracked game.";
  } else if (!digitalPlayersDistinct) {
    elements.newGameHint.textContent = "Choose two different profiles for the board match.";
  } else {
    elements.newGameHint.textContent = "This result will update both players' records automatically.";
  }

  if (!physicalPlayersDistinct) {
    elements.physicalHint.textContent = "Choose two different profiles for the physical result.";
  } else {
    elements.physicalHint.textContent = "Physical-board results count the same as on-screen wins.";
  }
}

function renderBoard() {
  const displayedGame = state.currentGame ?? createPreviewGame();
  const orientation = state.boardOrientation;
  const rowOrder = orientation === "w" ? [...Array(8).keys()] : [...Array(8).keys()].reverse();
  const colOrder = orientation === "w" ? [...Array(8).keys()] : [...Array(8).keys()].reverse();
  const bottomRow = orientation === "w" ? 7 : 0;
  const leftCol = orientation === "w" ? 0 : 7;
  const checkedSquare =
    displayedGame && isKingInCheck(displayedGame, displayedGame.turn)
      ? findKingSquare(displayedGame.board, displayedGame.turn)
      : null;

  const squares = [];
  for (const row of rowOrder) {
    for (const col of colOrder) {
      const square = coordsToSquare(row, col);
      const piece = displayedGame.board[row][col];
      const pieceLabel = piece ? `${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : "empty square";
      const moveTarget = uiState.legalMoves.find((move) => move.to === square);
      const classes = [
        "square",
        (row + col) % 2 === 0 ? "light" : "dark",
      ];

      if (uiState.selectedSquare === square) {
        classes.push("selected");
      }
      if (moveTarget?.capture) {
        classes.push("capture");
      } else if (moveTarget) {
        classes.push("target");
      }
      if (checkedSquare === square) {
        classes.push("check");
      }

      const fileLabel = row === bottomRow ? `<span class="coord file">${FILES[col]}</span>` : "";
      const rankLabel = col === leftCol ? `<span class="coord rank">${8 - row}</span>` : "";

      squares.push(`
        <button
          class="${classes.join(" ")}"
          data-square="${square}"
          type="button"
          aria-label="${pieceLabel} on ${square}"
        >
          ${fileLabel}
          ${rankLabel}
          ${piece ? `<span class="piece piece--${piece.color}">${PIECE_MARKS[piece.type]}</span>` : ""}
        </button>
      `);
    }
  }

  elements.board.innerHTML = squares.join("");

  if (!state.currentGame) {
    elements.currentTurnLabel.textContent = "Fresh board preview";
  } else if (state.currentGame.status === "finished") {
    elements.currentTurnLabel.textContent = summarizeOutcome(state.currentGame.outcome, state.currentGame);
  } else {
    const turnPlayer = state.currentGame.turn === "w"
      ? getProfileName(state.currentGame.whitePlayerId)
      : getProfileName(state.currentGame.blackPlayerId);
    elements.currentTurnLabel.textContent = `${turnPlayer} to move`;
  }
}

function renderStatusCard() {
  const currentGame = state.currentGame;

  if (!currentGame) {
    elements.gameStatus.innerHTML = `
      <strong>Ready to track matches.</strong><br />
      Create two profiles, start a touch-friendly game, or jump down to log a physical board result.
    `;
    toggleGameActions(false);
    return;
  }

  const whiteName = getProfileName(currentGame.whitePlayerId);
  const blackName = getProfileName(currentGame.blackPlayerId);

  if (currentGame.status === "finished") {
    elements.gameStatus.innerHTML = `
      <strong>${escapeHtml(whiteName)} vs ${escapeHtml(blackName)}</strong><br />
      ${escapeHtml(summarizeOutcome(currentGame.outcome, currentGame))}
    `;
    toggleGameActions(false);
    return;
  }

  const inCheck = isKingInCheck(currentGame, currentGame.turn);
  const detail = inCheck
    ? `${currentGame.turn === "w" ? whiteName : blackName} is in check.`
    : "Tap a piece, then tap a highlighted square to move.";

  elements.gameStatus.innerHTML = `
    <strong>${escapeHtml(whiteName)} vs ${escapeHtml(blackName)}</strong><br />
    ${escapeHtml(detail)}
  `;
  toggleGameActions(true);
}

function toggleGameActions(visible) {
  elements.gameActions.classList.toggle("is-hidden", !visible);
}

function renderPromotionTray() {
  const pending = uiState.pendingPromotion;
  if (!pending || !state.currentGame) {
    elements.promotionTray.classList.add("is-hidden");
    elements.promotionOptions.innerHTML = "";
    return;
  }

  const movingPiece = getPieceAtSquare(state.currentGame.board, pending.from);
  const color = movingPiece?.color ?? "w";

  elements.promotionOptions.innerHTML = PROMOTION_CHOICES.map((pieceType) => {
    return `
      <button type="button" data-piece="${pieceType}" aria-label="Promote to ${PIECE_NAMES[pieceType]}">
        <span class="piece piece--${color}">${PIECE_MARKS[pieceType]}</span>
      </button>
    `;
  }).join("");

  elements.promotionTray.classList.remove("is-hidden");
}

function renderMoveList() {
  const currentGame = state.currentGame;
  if (!currentGame?.moveHistory?.length) {
    elements.moveList.innerHTML = `<li class="empty-state">Moves will appear here once a tracked board match starts.</li>`;
    return;
  }

  const items = [];
  for (let index = 0; index < currentGame.moveHistory.length; index += 2) {
    const whiteMove = currentGame.moveHistory[index];
    const blackMove = currentGame.moveHistory[index + 1];
    items.push(`
      <li>
        <strong>${Math.floor(index / 2) + 1}.</strong>
        <span>${escapeHtml(whiteMove?.notation ?? "")}</span>
        <span>${escapeHtml(blackMove?.notation ?? "")}</span>
      </li>
    `);
  }

  elements.moveList.innerHTML = items.join("");
}

function renderProfiles() {
  if (!state.profiles.length) {
    elements.profileList.innerHTML = `
      <div class="empty-state">
        No profiles yet. Add players here and the app will start tracking their wins, losses, draws, and beaten opponents.
      </div>
    `;
    return;
  }

  const cards = state.profiles
    .map((profile) => ({ profile, stats: getProfileStats(profile.id) }))
    .sort((left, right) => right.stats.wins - left.stats.wins || left.profile.name.localeCompare(right.profile.name))
    .map(({ profile, stats }) => {
      const beatenList = stats.beatenOpponents.length
        ? stats.beatenOpponents
            .map((opponent) => `<span class="tag">${escapeHtml(opponent.name)} x${opponent.count}</span>`)
            .join("")
        : `<span class="tag">No wins yet</span>`;

      return `
        <article class="profile-card">
          <h3>${escapeHtml(profile.name)}</h3>
          <p>${stats.games} games tracked</p>
          <div class="profile-stats">
            <span class="pill">Wins ${stats.wins}</span>
            <span class="pill">Losses ${stats.losses}</span>
            <span class="pill">Draws ${stats.draws}</span>
          </div>
          <strong>Won against</strong>
          <div class="beat-list">${beatenList}</div>
        </article>
      `;
    });

  elements.profileList.innerHTML = cards.join("");
}

function renderHistory() {
  if (!state.games.length) {
    elements.historyList.innerHTML = `
      <div class="empty-state">
        Match history is empty. Finish a board match or log a physical game to start building the ledger.
      </div>
    `;
    return;
  }

  const entries = [...state.games]
    .sort((left, right) => {
      const leftStamp = Date.parse(left.recordedAt || left.finishedAt || left.playedOn || 0);
      const rightStamp = Date.parse(right.recordedAt || right.finishedAt || right.playedOn || 0);
      return rightStamp - leftStamp;
    })
    .map((game) => {
      const whiteName = getProfileName(game.whitePlayerId);
      const blackName = getProfileName(game.blackPlayerId);
      const winnerText = summarizeRecordedGame(game);
      const tagClass = game.source === "digital" ? "tag digital" : "tag";
      const dateLabel = formatDateLabel(game.playedOn || game.finishedAt || game.recordedAt);
      const notes = game.notes ? `<p>${escapeHtml(game.notes)}</p>` : "";

      return `
        <article class="history-item">
          <div class="history-meta">
            <span class="${tagClass}">${game.source === "digital" ? "On-screen" : "Physical"}</span>
            <span class="tag">${escapeHtml(dateLabel)}</span>
          </div>
          <h3>${escapeHtml(winnerText)}</h3>
          <p>${escapeHtml(whiteName)} as White vs ${escapeHtml(blackName)} as Black</p>
          ${notes}
        </article>
      `;
    });

  elements.historyList.innerHTML = entries.join("");
}

function handleProfileSubmit(event) {
  event.preventDefault();

  const name = elements.profileNameInput.value.trim();
  const duplicate = state.profiles.some(
    (profile) => profile.name.toLowerCase() === name.toLowerCase()
  );

  elements.profileNameInput.setCustomValidity("");

  if (!name) {
    return;
  }

  if (duplicate) {
    elements.profileNameInput.setCustomValidity("That profile already exists.");
    elements.profileNameInput.reportValidity();
    return;
  }

  state.profiles.push({
    id: makeId("profile"),
    name,
    createdAt: new Date().toISOString(),
  });

  elements.profileForm.reset();
  persistState();
  renderApp();
}

function handleNewGameSubmit(event) {
  event.preventDefault();

  if (state.currentGame?.status === "active") {
    return;
  }

  const whitePlayerId = elements.whitePlayerSelect.value;
  const blackPlayerId = elements.blackPlayerSelect.value;

  if (!whitePlayerId || !blackPlayerId || whitePlayerId === blackPlayerId) {
    return;
  }

  clearSelectionState();
  state.currentGame = createTrackedGame(whitePlayerId, blackPlayerId);
  persistState();
  renderApp();
}

function handlePhysicalGameSubmit(event) {
  event.preventDefault();

  const whitePlayerId = elements.physicalWhiteSelect.value;
  const blackPlayerId = elements.physicalBlackSelect.value;

  if (!whitePlayerId || !blackPlayerId || whitePlayerId === blackPlayerId) {
    return;
  }

  const result = elements.physicalResultSelect.value;
  const playedOn = elements.physicalDateInput.value || todayDateString();

  state.games.push({
    id: makeId("game"),
    source: "physical",
    whitePlayerId,
    blackPlayerId,
    result,
    winnerColor: result === "draw" ? null : result === "white" ? "w" : "b",
    reason: "Physical board result",
    playedOn,
    recordedAt: new Date().toISOString(),
    notes: elements.physicalNotesInput.value.trim(),
  });

  elements.physicalGameForm.reset();
  elements.physicalDateInput.value = todayDateString();
  persistState();
  renderApp();
}

function handleBoardClick(event) {
  const squareButton = event.target.closest(".square");
  const currentGame = state.currentGame;

  if (!squareButton || !currentGame || currentGame.status !== "active" || uiState.pendingPromotion) {
    return;
  }

  const square = squareButton.dataset.square;
  const clickedPiece = getPieceAtSquare(currentGame.board, square);
  const clickedOwnPiece = clickedPiece?.color === currentGame.turn;

  if (uiState.selectedSquare === square) {
    clearSelectionState();
    renderApp();
    return;
  }

  const chosenMove = uiState.legalMoves.find((move) => move.to === square);
  if (chosenMove) {
    if (chosenMove.promotionNeeded) {
      uiState.pendingPromotion = chosenMove;
      renderPromotionTray();
      return;
    }

    applyMoveAndRefresh(chosenMove, "q");
    return;
  }

  if (clickedOwnPiece) {
    uiState.selectedSquare = square;
    uiState.legalMoves = getLegalMoves(currentGame, square);
  } else {
    clearSelectionState();
  }

  renderApp();
}

function handleGameActionClick(event) {
  const actionButton = event.target.closest("button[data-end-game]");
  const currentGame = state.currentGame;

  if (!actionButton || !currentGame || currentGame.status !== "active") {
    return;
  }

  const action = actionButton.dataset.endGame;
  let outcome;

  if (action === "draw") {
    outcome = { result: "draw", winnerColor: null, reason: "Agreed draw" };
  } else {
    const winnerColor = action === "black" ? "w" : "b";
    outcome = {
      result: winnerColor === "w" ? "white" : "black",
      winnerColor,
      reason: "Resignation",
    };
  }

  finishCurrentGame(currentGame, outcome);
}

function handleBoardFlip() {
  state.boardOrientation = state.boardOrientation === "w" ? "b" : "w";
  persistState();
  renderBoard();
}

function handlePromotionClick(event) {
  const button = event.target.closest("button[data-piece]");
  if (!button || !uiState.pendingPromotion) {
    return;
  }

  applyMoveAndRefresh(uiState.pendingPromotion, button.dataset.piece);
}

function applyMoveAndRefresh(move, promotionType) {
  const currentGame = state.currentGame;
  if (!currentGame || currentGame.status !== "active") {
    return;
  }

  const nextGame = applyMove(currentGame, move, promotionType);
  const outcome = evaluateGameState(nextGame);

  clearSelectionState();

  if (outcome) {
    finishCurrentGame(nextGame, outcome);
    return;
  }

  state.currentGame = nextGame;
  persistState();
  renderApp();
}

function finishCurrentGame(gameState, outcome) {
  const finishedAt = new Date().toISOString();
  const recordedGameId = gameState.recordedGameId ?? makeId("game");
  const finishedGame = {
    ...gameState,
    status: "finished",
    finishedAt,
    outcome,
    recordedGameId,
  };

  state.currentGame = finishedGame;
  state.games.push({
    id: recordedGameId,
    source: "digital",
    whitePlayerId: finishedGame.whitePlayerId,
    blackPlayerId: finishedGame.blackPlayerId,
    result: outcome.result,
    winnerColor: outcome.winnerColor,
    reason: outcome.reason,
    playedOn: finishedAt.slice(0, 10),
    recordedAt: finishedAt,
    notes: "",
    moves: finishedGame.moveHistory,
  });

  persistState();
  renderApp();
}

function createTrackedGame(whitePlayerId, blackPlayerId) {
  return {
    id: makeId("tracked"),
    status: "active",
    whitePlayerId,
    blackPlayerId,
    board: createInitialBoard(),
    turn: "w",
    moveHistory: [],
    castlingRights: {
      w: { kingSide: true, queenSide: true },
      b: { kingSide: true, queenSide: true },
    },
    enPassant: null,
    startedAt: new Date().toISOString(),
  };
}

function createPreviewGame() {
  return {
    board: createInitialBoard(),
    turn: "w",
    moveHistory: [],
    castlingRights: {
      w: { kingSide: true, queenSide: true },
      b: { kingSide: true, queenSide: true },
    },
    enPassant: null,
  };
}

function createInitialBoard() {
  const backRank = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));

  backRank.forEach((pieceType, column) => {
    board[0][column] = { color: "b", type: pieceType };
    board[1][column] = { color: "b", type: "p" };
    board[6][column] = { color: "w", type: "p" };
    board[7][column] = { color: "w", type: pieceType };
  });

  return board;
}

function getLegalMoves(game, square) {
  const { row, col } = squareToCoords(square);
  const piece = game.board[row][col];

  if (!piece) {
    return [];
  }

  return getPseudoMoves(game, row, col).filter((move) => {
    const preview = executeMove(game, move, move.promotionNeeded ? "q" : undefined, false);
    return !isKingInCheck(preview, piece.color);
  });
}

function getPseudoMoves(game, row, col) {
  const piece = game.board[row][col];
  if (!piece) {
    return [];
  }

  const moves = [];
  const from = coordsToSquare(row, col);

  if (piece.type === "p") {
    const direction = piece.color === "w" ? -1 : 1;
    const startRow = piece.color === "w" ? 6 : 1;
    const oneForward = row + direction;

    if (isInsideBoard(oneForward, col) && !game.board[oneForward][col]) {
      moves.push(
        buildMove(from, coordsToSquare(oneForward, col), game, {
          promotionNeeded: oneForward === 0 || oneForward === 7,
        })
      );

      const twoForward = row + direction * 2;
      if (row === startRow && !game.board[twoForward][col]) {
        moves.push(buildMove(from, coordsToSquare(twoForward, col), game, { special: "doublePawn" }));
      }
    }

    for (const columnOffset of [-1, 1]) {
      const targetRow = row + direction;
      const targetCol = col + columnOffset;
      if (!isInsideBoard(targetRow, targetCol)) {
        continue;
      }

      const targetPiece = game.board[targetRow][targetCol];
      const targetSquare = coordsToSquare(targetRow, targetCol);

      if (targetPiece && targetPiece.color !== piece.color) {
        moves.push(
          buildMove(from, targetSquare, game, {
            capture: true,
            promotionNeeded: targetRow === 0 || targetRow === 7,
          })
        );
      } else if (game.enPassant === targetSquare) {
        moves.push(
          buildMove(from, targetSquare, game, {
            capture: true,
            special: "enPassant",
          })
        );
      }
    }

    return moves;
  }

  if (piece.type === "n") {
    const jumps = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];

    jumps.forEach(([rowOffset, colOffset]) => {
      addJumpMove(game, piece, row, col, rowOffset, colOffset, moves);
    });

    return moves;
  }

  if (piece.type === "b" || piece.type === "r" || piece.type === "q") {
    const directions = [];

    if (piece.type === "b" || piece.type === "q") {
      directions.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === "r" || piece.type === "q") {
      directions.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }

    directions.forEach(([rowStep, colStep]) => {
      let nextRow = row + rowStep;
      let nextCol = col + colStep;

      while (isInsideBoard(nextRow, nextCol)) {
        const targetPiece = game.board[nextRow][nextCol];
        const targetSquare = coordsToSquare(nextRow, nextCol);

        if (!targetPiece) {
          moves.push(buildMove(coordsToSquare(row, col), targetSquare, game));
        } else {
          if (targetPiece.color !== piece.color) {
            moves.push(buildMove(coordsToSquare(row, col), targetSquare, game, { capture: true }));
          }
          break;
        }

        nextRow += rowStep;
        nextCol += colStep;
      }
    });

    return moves;
  }

  if (piece.type === "k") {
    const deltas = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ];

    deltas.forEach(([rowOffset, colOffset]) => {
      addJumpMove(game, piece, row, col, rowOffset, colOffset, moves);
    });

    addCastlingMoves(game, piece, row, col, moves);
  }

  return moves;
}

function addJumpMove(game, piece, row, col, rowOffset, colOffset, moves) {
  const nextRow = row + rowOffset;
  const nextCol = col + colOffset;

  if (!isInsideBoard(nextRow, nextCol)) {
    return;
  }

  const targetPiece = game.board[nextRow][nextCol];
  if (targetPiece?.color === piece.color) {
    return;
  }

  moves.push(
    buildMove(coordsToSquare(row, col), coordsToSquare(nextRow, nextCol), game, {
      capture: Boolean(targetPiece),
    })
  );
}

function addCastlingMoves(game, piece, row, col, moves) {
  const opponentColor = piece.color === "w" ? "b" : "w";
  const homeRow = piece.color === "w" ? 7 : 0;

  if (row !== homeRow || col !== 4 || isKingInCheck(game, piece.color)) {
    return;
  }

  const rights = game.castlingRights[piece.color];

  if (
    rights.kingSide &&
    !game.board[homeRow][5] &&
    !game.board[homeRow][6] &&
    game.board[homeRow][7]?.type === "r" &&
    game.board[homeRow][7]?.color === piece.color &&
    !isSquareAttacked(game.board, homeRow, 5, opponentColor) &&
    !isSquareAttacked(game.board, homeRow, 6, opponentColor)
  ) {
    moves.push(
      buildMove(coordsToSquare(homeRow, 4), coordsToSquare(homeRow, 6), game, {
        special: "castleKingSide",
      })
    );
  }

  if (
    rights.queenSide &&
    !game.board[homeRow][1] &&
    !game.board[homeRow][2] &&
    !game.board[homeRow][3] &&
    game.board[homeRow][0]?.type === "r" &&
    game.board[homeRow][0]?.color === piece.color &&
    !isSquareAttacked(game.board, homeRow, 3, opponentColor) &&
    !isSquareAttacked(game.board, homeRow, 2, opponentColor)
  ) {
    moves.push(
      buildMove(coordsToSquare(homeRow, 4), coordsToSquare(homeRow, 2), game, {
        special: "castleQueenSide",
      })
    );
  }
}

function buildMove(from, to, game, overrides = {}) {
  const targetPiece = getPieceAtSquare(game.board, to);
  return {
    from,
    to,
    capture: overrides.capture ?? Boolean(targetPiece),
    special: overrides.special ?? null,
    promotionNeeded: overrides.promotionNeeded ?? false,
  };
}

function applyMove(game, move, promotionType = "q") {
  return executeMove(game, move, promotionType, true);
}

function executeMove(game, move, promotionType = "q", includeNotation = true) {
  const nextGame = deepClone(game);
  const from = squareToCoords(move.from);
  const to = squareToCoords(move.to);
  const movingPiece = nextGame.board[from.row][from.col];
  const capturedPiece = nextGame.board[to.row][to.col];

  nextGame.enPassant = null;
  nextGame.board[from.row][from.col] = null;

  if (move.special === "enPassant") {
    const capturedRow = movingPiece.color === "w" ? to.row + 1 : to.row - 1;
    nextGame.board[capturedRow][to.col] = null;
  }

  if (move.special === "castleKingSide") {
    nextGame.board[to.row][to.col] = movingPiece;
    nextGame.board[to.row][5] = nextGame.board[to.row][7];
    nextGame.board[to.row][7] = null;
  } else if (move.special === "castleQueenSide") {
    nextGame.board[to.row][to.col] = movingPiece;
    nextGame.board[to.row][3] = nextGame.board[to.row][0];
    nextGame.board[to.row][0] = null;
  } else {
    nextGame.board[to.row][to.col] = {
      color: movingPiece.color,
      type:
        movingPiece.type === "p" && (to.row === 0 || to.row === 7)
          ? promotionType
          : movingPiece.type,
    };
  }

  if (movingPiece.type === "p" && Math.abs(to.row - from.row) === 2) {
    nextGame.enPassant = coordsToSquare((from.row + to.row) / 2, from.col);
  }

  updateCastlingRights(nextGame, movingPiece, from, to, capturedPiece);

  if (includeNotation) {
    const notation = describeMove(game, move, movingPiece, promotionType);
    nextGame.moveHistory.push({
      color: movingPiece.color,
      notation,
      from: move.from,
      to: move.to,
    });
  }

  nextGame.turn = movingPiece.color === "w" ? "b" : "w";
  return nextGame;
}

function updateCastlingRights(game, movingPiece, from, to, capturedPiece) {
  if (movingPiece.type === "k") {
    game.castlingRights[movingPiece.color].kingSide = false;
    game.castlingRights[movingPiece.color].queenSide = false;
  }

  if (movingPiece.type === "r") {
    clearRookCastlingRight(game.castlingRights, movingPiece.color, from);
  }

  if (capturedPiece?.type === "r") {
    clearRookCastlingRight(game.castlingRights, capturedPiece.color, to);
  }
}

function clearRookCastlingRight(castlingRights, color, squareCoords) {
  if (color === "w" && squareCoords.row === 7 && squareCoords.col === 0) {
    castlingRights.w.queenSide = false;
  }
  if (color === "w" && squareCoords.row === 7 && squareCoords.col === 7) {
    castlingRights.w.kingSide = false;
  }
  if (color === "b" && squareCoords.row === 0 && squareCoords.col === 0) {
    castlingRights.b.queenSide = false;
  }
  if (color === "b" && squareCoords.row === 0 && squareCoords.col === 7) {
    castlingRights.b.kingSide = false;
  }
}

function describeMove(game, move, movingPiece, promotionType) {
  if (move.special === "castleKingSide") {
    return "O-O";
  }
  if (move.special === "castleQueenSide") {
    return "O-O-O";
  }

  const label = movingPiece.type === "p" ? "" : movingPiece.type.toUpperCase();
  const captureMarker = move.capture ? "x" : "";
  const pawnPrefix = movingPiece.type === "p" && move.capture ? move.from[0] : "";
  const promotionSuffix =
    movingPiece.type === "p" && (move.to.endsWith("8") || move.to.endsWith("1"))
      ? `=${promotionType.toUpperCase()}`
      : "";

  const preview = executeMove(game, move, promotionType, false);
  const suffix = isKingInCheck(preview, preview.turn)
    ? getAllLegalMoves(preview, preview.turn).length === 0
      ? "#"
      : "+"
    : "";

  return `${label}${pawnPrefix}${captureMarker}${move.to}${promotionSuffix}${suffix}`;
}

function evaluateGameState(game) {
  const legalMoves = getAllLegalMoves(game, game.turn);
  const inCheck = isKingInCheck(game, game.turn);

  if (!legalMoves.length && inCheck) {
    const winnerColor = game.turn === "w" ? "b" : "w";
    return {
      result: winnerColor === "w" ? "white" : "black",
      winnerColor,
      reason: "Checkmate",
    };
  }

  if (!legalMoves.length) {
    return { result: "draw", winnerColor: null, reason: "Stalemate" };
  }

  if (isInsufficientMaterial(game.board)) {
    return { result: "draw", winnerColor: null, reason: "Insufficient material" };
  }

  return null;
}

function getAllLegalMoves(game, color = game.turn) {
  const moves = [];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = game.board[row][col];
      if (piece?.color === color) {
        moves.push(...getLegalMoves(game, coordsToSquare(row, col)));
      }
    }
  }
  return moves;
}

function isKingInCheck(game, color) {
  const kingSquare = findKingSquare(game.board, color);
  if (!kingSquare) {
    return false;
  }
  const { row, col } = squareToCoords(kingSquare);
  return isSquareAttacked(game.board, row, col, color === "w" ? "b" : "w");
}

function findKingSquare(board, color) {
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (piece?.type === "k" && piece.color === color) {
        return coordsToSquare(row, col);
      }
    }
  }
  return null;
}

function isSquareAttacked(board, row, col, byColor) {
  const pawnRow = byColor === "w" ? row + 1 : row - 1;
  for (const pawnCol of [col - 1, col + 1]) {
    if (isInsideBoard(pawnRow, pawnCol)) {
      const piece = board[pawnRow][pawnCol];
      if (piece?.color === byColor && piece.type === "p") {
        return true;
      }
    }
  }

  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];

  for (const [rowOffset, colOffset] of knightOffsets) {
    const nextRow = row + rowOffset;
    const nextCol = col + colOffset;
    if (!isInsideBoard(nextRow, nextCol)) {
      continue;
    }
    const piece = board[nextRow][nextCol];
    if (piece?.color === byColor && piece.type === "n") {
      return true;
    }
  }

  const lines = [
    [-1, 0, ["r", "q"]],
    [1, 0, ["r", "q"]],
    [0, -1, ["r", "q"]],
    [0, 1, ["r", "q"]],
    [-1, -1, ["b", "q"]],
    [-1, 1, ["b", "q"]],
    [1, -1, ["b", "q"]],
    [1, 1, ["b", "q"]],
  ];

  for (const [rowStep, colStep, attackers] of lines) {
    let nextRow = row + rowStep;
    let nextCol = col + colStep;

    while (isInsideBoard(nextRow, nextCol)) {
      const piece = board[nextRow][nextCol];
      if (!piece) {
        nextRow += rowStep;
        nextCol += colStep;
        continue;
      }

      if (piece.color === byColor && attackers.includes(piece.type)) {
        return true;
      }
      break;
    }
  }

  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
      if (rowOffset === 0 && colOffset === 0) {
        continue;
      }
      const nextRow = row + rowOffset;
      const nextCol = col + colOffset;
      if (!isInsideBoard(nextRow, nextCol)) {
        continue;
      }
      const piece = board[nextRow][nextCol];
      if (piece?.color === byColor && piece.type === "k") {
        return true;
      }
    }
  }

  return false;
}

function isInsufficientMaterial(board) {
  const pieces = [];

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (piece) {
        pieces.push(piece);
      }
    }
  }

  if (pieces.length === 2) {
    return true;
  }

  if (pieces.length === 3) {
    return pieces.some((piece) => piece.type === "b" || piece.type === "n");
  }

  return false;
}

function getProfileStats(profileId) {
  const relatedGames = state.games.filter(
    (game) => game.whitePlayerId === profileId || game.blackPlayerId === profileId
  );

  const beatenOpponents = new Map();
  let wins = 0;
  let losses = 0;
  let draws = 0;

  relatedGames.forEach((game) => {
    const isWhite = game.whitePlayerId === profileId;
    const winnerProfileId =
      game.winnerColor === "w"
        ? game.whitePlayerId
        : game.winnerColor === "b"
          ? game.blackPlayerId
          : null;

    if (!winnerProfileId) {
      draws += 1;
      return;
    }

    if (winnerProfileId === profileId) {
      wins += 1;
      const opponentId = isWhite ? game.blackPlayerId : game.whitePlayerId;
      const opponentName = getProfileName(opponentId);
      beatenOpponents.set(opponentName, (beatenOpponents.get(opponentName) ?? 0) + 1);
    } else {
      losses += 1;
    }
  });

  return {
    games: relatedGames.length,
    wins,
    losses,
    draws,
    beatenOpponents: [...beatenOpponents.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name)),
  };
}

function summarizeOutcome(outcome, game) {
  if (!outcome) {
    return "Game saved.";
  }

  if (outcome.result === "draw") {
    return `${outcome.reason}. ${getProfileName(game.whitePlayerId)} and ${getProfileName(game.blackPlayerId)} split the point.`;
  }

  const winnerName = outcome.winnerColor === "w"
    ? getProfileName(game.whitePlayerId)
    : getProfileName(game.blackPlayerId);
  return `${winnerName} won by ${outcome.reason.toLowerCase()}.`;
}

function summarizeRecordedGame(game) {
  if (game.result === "draw") {
    return `${getProfileName(game.whitePlayerId)} drew with ${getProfileName(game.blackPlayerId)}`;
  }

  const winnerName = game.winnerColor === "w"
    ? getProfileName(game.whitePlayerId)
    : getProfileName(game.blackPlayerId);
  const loserName = game.winnerColor === "w"
    ? getProfileName(game.blackPlayerId)
    : getProfileName(game.whitePlayerId);
  return `${winnerName} beat ${loserName}`;
}

function getProfileName(profileId) {
  return state.profiles.find((profile) => profile.id === profileId)?.name ?? "Unknown player";
}

function getPieceAtSquare(board, square) {
  const { row, col } = squareToCoords(square);
  return board[row][col];
}

function squareToCoords(square) {
  const file = square[0];
  const rank = Number(square[1]);
  return {
    row: 8 - rank,
    col: FILES.indexOf(file),
  };
}

function coordsToSquare(row, col) {
  return `${FILES[col]}${8 - row}`;
}

function isInsideBoard(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function clearSelectionState() {
  uiState.selectedSquare = null;
  uiState.legalMoves = [];
  uiState.pendingPromotion = null;
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function todayDateString() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function formatDateLabel(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "Unknown date";
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

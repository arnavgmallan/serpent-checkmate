(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-U6C6ab/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-U6C6ab/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/BoardScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/audio.ts
  var AudioController = class {
    scene;
    bgm = null;
    muted = false;
    unlocked = false;
    constructor(scene, initialMuted) {
      this.scene = scene;
      this.muted = initialMuted;
    }
    isMuted() {
      return this.muted;
    }
    unlockAndStartBgm() {
      if (this.unlocked) {
        if (!this.muted && this.bgm && !this.bgm.isPlaying) {
          this.bgm.play();
        }
        return;
      }
      this.unlocked = true;
      const sm = this.scene.sound;
      if (sm && "context" in sm) {
        const ctx = sm.context;
        if (ctx && ctx.state === "suspended") {
          ctx.resume().catch(() => {
          });
        }
      }
      if (!this.bgm && this.scene.cache.audio.exists("bgm_arcade")) {
        this.bgm = this.scene.sound.add("bgm_arcade", {
          loop: true,
          volume: 0.24
        });
      }
      if (this.bgm && !this.muted && !this.bgm.isPlaying) {
        this.bgm.play();
      }
    }
    setMuted(mute) {
      this.muted = mute;
      if (this.bgm) {
        if (mute) {
          if (this.bgm.isPlaying) this.bgm.pause();
        } else if (this.unlocked) {
          if (this.bgm.isPaused) {
            this.bgm.resume();
          } else if (!this.bgm.isPlaying) {
            this.bgm.play();
          }
        }
      }
    }
    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }
    playSfx(key, volume = 0.55) {
      if (this.muted || !this.unlocked) return;
      if (!this.scene.cache.audio.exists(key)) return;
      try {
        this.scene.sound.play(key, { volume });
      } catch {
      }
    }
    destroy() {
      if (this.bgm) {
        this.bgm.stop();
        this.bgm.destroy();
        this.bgm = null;
      }
    }
  };

  // src/chess.ts
  var BACK_RANK = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  function oppositeFaction(f) {
    return f === "light" ? "dark" : "light";
  }
  function inBounds(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }
  function squareName(row, col) {
    const file = String.fromCharCode(65 + col);
    const rank = String(8 - row);
    return `${file}${rank}`;
  }
  var ChessEngine = class {
    board = [];
    turn = "light";
    status = "playing";
    winner = null;
    lastMove = null;
    moveHistory = [];
    capturedBy = { light: [], dark: [] };
    enPassantTarget = null;
    constructor() {
      this.reset();
    }
    reset() {
      this.board = Array.from({ length: 8 }, () => Array(8).fill(null));
      let idCounter = 1;
      for (let col = 0; col < 8; col++) {
        this.board[0][col] = {
          id: `d_${idCounter++}`,
          faction: "dark",
          role: BACK_RANK[col],
          hasMoved: false
        };
        this.board[1][col] = {
          id: `d_${idCounter++}`,
          faction: "dark",
          role: "P",
          hasMoved: false
        };
      }
      for (let col = 0; col < 8; col++) {
        this.board[6][col] = {
          id: `l_${idCounter++}`,
          faction: "light",
          role: "P",
          hasMoved: false
        };
        this.board[7][col] = {
          id: `l_${idCounter++}`,
          faction: "light",
          role: BACK_RANK[col],
          hasMoved: false
        };
      }
      this.turn = "light";
      this.status = "playing";
      this.winner = null;
      this.lastMove = null;
      this.moveHistory = [];
      this.capturedBy = { light: [], dark: [] };
      this.enPassantTarget = null;
    }
    getPiece(row, col) {
      if (!inBounds(row, col)) return null;
      return this.board[row][col];
    }
    findKing(faction, grid = this.board) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = grid[r][c];
          if (p && p.faction === faction && p.role === "K") {
            return { row: r, col: c };
          }
        }
      }
      return null;
    }
    isSquareAttacked(row, col, byFaction, grid = this.board) {
      const pawnSourceRow = byFaction === "light" ? row + 1 : row - 1;
      for (const dc of [-1, 1]) {
        const c = col + dc;
        if (inBounds(pawnSourceRow, c)) {
          const p = grid[pawnSourceRow][c];
          if (p && p.faction === byFaction && p.role === "P") return true;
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
        [2, 1]
      ];
      for (const [dr, dc] of knightOffsets) {
        const r = row + dr;
        const c = col + dc;
        if (inBounds(r, c)) {
          const p = grid[r][c];
          if (p && p.faction === byFaction && p.role === "N") return true;
        }
      }
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (inBounds(r, c)) {
            const p = grid[r][c];
            if (p && p.faction === byFaction && p.role === "K") return true;
          }
        }
      }
      const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of orthoDirs) {
        let r = row + dr;
        let c = col + dc;
        while (inBounds(r, c)) {
          const p = grid[r][c];
          if (p) {
            if (p.faction === byFaction && (p.role === "R" || p.role === "Q")) return true;
            break;
          }
          r += dr;
          c += dc;
        }
      }
      const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of diagDirs) {
        let r = row + dr;
        let c = col + dc;
        while (inBounds(r, c)) {
          const p = grid[r][c];
          if (p) {
            if (p.faction === byFaction && (p.role === "B" || p.role === "Q")) return true;
            break;
          }
          r += dr;
          c += dc;
        }
      }
      return false;
    }
    isInCheck(faction, grid = this.board) {
      const kingPos = this.findKing(faction, grid);
      if (!kingPos) return false;
      return this.isSquareAttacked(kingPos.row, kingPos.col, oppositeFaction(faction), grid);
    }
    cloneBoard(grid) {
      return grid.map((row) => row.map((p) => p ? { ...p } : null));
    }
    applyMoveToGrid(grid, move) {
      const moving = grid[move.from.row][move.from.col];
      if (!moving) return;
      grid[move.from.row][move.from.col] = null;
      if (move.isEnPassant) {
        grid[move.from.row][move.to.col] = null;
      }
      if (move.isCastle) {
        const rankRow = move.from.row;
        if (move.isCastle === "kingside") {
          const rook = grid[rankRow][7];
          grid[rankRow][7] = null;
          if (rook) {
            rook.hasMoved = true;
            grid[rankRow][5] = rook;
          }
        } else {
          const rook = grid[rankRow][0];
          grid[rankRow][0] = null;
          if (rook) {
            rook.hasMoved = true;
            grid[rankRow][3] = rook;
          }
        }
      }
      moving.hasMoved = true;
      if (move.promotion) {
        moving.role = move.promotion;
      }
      grid[move.to.row][move.to.col] = moving;
    }
    getPseudoLegalMoves(row, col) {
      const piece = this.board[row][col];
      if (!piece) return [];
      const moves = [];
      const enemy = oppositeFaction(piece.faction);
      const addMove = (toRow, toCol, extra) => {
        const target = this.board[toRow][toCol];
        moves.push({
          from: { row, col },
          to: { row: toRow, col: toCol },
          piece,
          captured: extra?.captured ?? (target ?? void 0),
          ...extra
        });
      };
      if (piece.role === "P") {
        const dir = piece.faction === "light" ? -1 : 1;
        const startRow = piece.faction === "light" ? 6 : 1;
        const promoRow = piece.faction === "light" ? 0 : 7;
        const oneRow = row + dir;
        if (inBounds(oneRow, col) && !this.board[oneRow][col]) {
          addMove(oneRow, col, {
            promotion: oneRow === promoRow ? "Q" : void 0
          });
          const twoRow = row + dir * 2;
          if (row === startRow && inBounds(twoRow, col) && !this.board[twoRow][col]) {
            addMove(twoRow, col);
          }
        }
        for (const dc of [-1, 1]) {
          const c = col + dc;
          if (!inBounds(oneRow, c)) continue;
          const target = this.board[oneRow][c];
          if (target && target.faction === enemy) {
            addMove(oneRow, c, {
              captured: target,
              promotion: oneRow === promoRow ? "Q" : void 0
            });
          } else if (this.enPassantTarget && this.enPassantTarget.row === oneRow && this.enPassantTarget.col === c) {
            const epVictim = this.board[row][c];
            if (epVictim && epVictim.faction === enemy && epVictim.role === "P") {
              addMove(oneRow, c, {
                captured: epVictim,
                isEnPassant: true
              });
            }
          }
        }
        return moves;
      }
      if (piece.role === "N") {
        const offsets = [
          [-2, -1],
          [-2, 1],
          [-1, -2],
          [-1, 2],
          [1, -2],
          [1, 2],
          [2, -1],
          [2, 1]
        ];
        for (const [dr, dc] of offsets) {
          const r = row + dr;
          const c = col + dc;
          if (!inBounds(r, c)) continue;
          const target = this.board[r][c];
          if (!target || target.faction === enemy) {
            addMove(r, c);
          }
        }
        return moves;
      }
      if (piece.role === "K") {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const r = row + dr;
            const c = col + dc;
            if (!inBounds(r, c)) continue;
            const target = this.board[r][c];
            if (!target || target.faction === enemy) {
              addMove(r, c);
            }
          }
        }
        if (!piece.hasMoved && !this.isInCheck(piece.faction)) {
          const homeRow = piece.faction === "light" ? 7 : 0;
          if (row === homeRow && col === 4) {
            const kRook = this.board[homeRow][7];
            if (kRook && kRook.faction === piece.faction && kRook.role === "R" && !kRook.hasMoved && !this.board[homeRow][5] && !this.board[homeRow][6] && !this.isSquareAttacked(homeRow, 5, enemy) && !this.isSquareAttacked(homeRow, 6, enemy)) {
              addMove(homeRow, 6, { isCastle: "kingside" });
            }
            const qRook = this.board[homeRow][0];
            if (qRook && qRook.faction === piece.faction && qRook.role === "R" && !qRook.hasMoved && !this.board[homeRow][1] && !this.board[homeRow][2] && !this.board[homeRow][3] && !this.isSquareAttacked(homeRow, 3, enemy) && !this.isSquareAttacked(homeRow, 2, enemy)) {
              addMove(homeRow, 2, { isCastle: "queenside" });
            }
          }
        }
        return moves;
      }
      const dirs = [];
      if (piece.role === "R" || piece.role === "Q") {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }
      if (piece.role === "B" || piece.role === "Q") {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      for (const [dr, dc] of dirs) {
        let r = row + dr;
        let c = col + dc;
        while (inBounds(r, c)) {
          const target = this.board[r][c];
          if (!target) {
            addMove(r, c);
          } else {
            if (target.faction === enemy) {
              addMove(r, c);
            }
            break;
          }
          r += dr;
          c += dc;
        }
      }
      return moves;
    }
    getLegalMoves(row, col) {
      const piece = this.board[row][col];
      if (!piece) return [];
      const pseudo = this.getPseudoLegalMoves(row, col);
      return pseudo.filter((move) => {
        if (move.captured && move.captured.role === "K") return true;
        const sim = this.cloneBoard(this.board);
        this.applyMoveToGrid(sim, move);
        return !this.isInCheck(piece.faction, sim);
      });
    }
    getAllLegalMoves(faction) {
      const all = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.faction === faction) {
            all.push(...this.getLegalMoves(r, c));
          }
        }
      }
      return all;
    }
    isGameOver() {
      return this.status === "checkmate" || this.status === "king_captured" || this.status === "stalemate";
    }
    makeMove(fromRow, fromCol, toRow, toCol) {
      if (this.isGameOver()) return null;
      const piece = this.board[fromRow][fromCol];
      if (!piece || piece.faction !== this.turn) return null;
      const legal = this.getLegalMoves(fromRow, fromCol);
      const chosen = legal.find((m) => m.to.row === toRow && m.to.col === toCol);
      if (!chosen) return null;
      const moverFaction = piece.faction;
      const nextFaction = oppositeFaction(moverFaction);
      if (piece.role === "P" && Math.abs(toRow - fromRow) === 2) {
        this.enPassantTarget = { row: (fromRow + toRow) / 2, col: fromCol };
      } else {
        this.enPassantTarget = null;
      }
      if (chosen.captured) {
        this.capturedBy[moverFaction].push({ ...chosen.captured });
      }
      this.applyMoveToGrid(this.board, chosen);
      this.lastMove = chosen;
      this.moveHistory.push(chosen);
      if (chosen.captured && chosen.captured.role === "K") {
        this.status = "king_captured";
        this.winner = moverFaction;
        return chosen;
      }
      this.turn = nextFaction;
      const opponentInCheck = this.isInCheck(nextFaction);
      const opponentMoves = this.getAllLegalMoves(nextFaction);
      if (opponentMoves.length === 0) {
        if (opponentInCheck) {
          this.status = "checkmate";
          this.winner = moverFaction;
        } else {
          this.status = "stalemate";
          this.winner = null;
        }
      } else if (opponentInCheck) {
        this.status = "check";
      } else {
        this.status = "playing";
      }
      return chosen;
    }
  };

  // src/platform.ts
  var memoryStore = /* @__PURE__ */ new Map();
  var STORAGE_KEY = "serpent_checkmate_prefs_v1";
  var DEFAULT_PREFS = {
    muted: false,
    lightWins: 0,
    darkWins: 0
  };
  function safeLocalGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  }
  function safeLocalSet(key, val) {
    memoryStore.set(key, val);
    try {
      window.localStorage.setItem(key, val);
    } catch {
    }
  }
  async function loadPrefs() {
    let raw = null;
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage && typeof pfStorage.get === "function") {
      try {
        raw = await Promise.race([
          pfStorage.get(STORAGE_KEY),
          new Promise((resolve) => setTimeout(() => resolve(null), 350))
        ]);
      } catch {
        raw = null;
      }
    } else {
      raw = safeLocalGet(STORAGE_KEY);
    }
    if (!raw) return { ...DEFAULT_PREFS };
    try {
      const parsed = JSON.parse(raw);
      return {
        muted: Boolean(parsed.muted),
        lightWins: typeof parsed.lightWins === "number" ? parsed.lightWins : 0,
        darkWins: typeof parsed.darkWins === "number" ? parsed.darkWins : 0
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }
  function savePrefs(prefs) {
    const serialized = JSON.stringify(prefs);
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage && typeof pfStorage.set === "function") {
      pfStorage.set(STORAGE_KEY, serialized).catch(() => {
        safeLocalSet(STORAGE_KEY, serialized);
      });
    } else {
      safeLocalSet(STORAGE_KEY, serialized);
    }
  }

  // src/types.ts
  var FACTION_INFO = {
    light: {
      id: "light",
      name: "CYBER CONSTRICTOR",
      shortName: "CONSTRICTOR",
      primaryHex: "#38f6ff",
      primaryInt: 3733247,
      accentHex: "#ffd166",
      accentInt: 16765286,
      panelBg: 595496,
      badgeBg: 795706
    },
    dark: {
      id: "dark",
      name: "NEON VENOM",
      shortName: "VENOM",
      primaryHex: "#ff3df0",
      primaryInt: 16727536,
      accentHex: "#2bff88",
      accentInt: 2883464,
      panelBg: 1706536,
      badgeBg: 2756412
    }
  };
  var PIECE_CATALOG = {
    light: {
      K: {
        serpentName: "Apex Serpent",
        roleName: "King",
        badge: "K",
        textureKey: "light_king",
        moveHint: "1 sq any direction",
        value: 0
      },
      Q: {
        serpentName: "Regal Coil",
        roleName: "Queen",
        badge: "Q",
        textureKey: "light_queen",
        moveHint: "Any line or diagonal",
        value: 9
      },
      R: {
        serpentName: "Titan Binder",
        roleName: "Rook",
        badge: "R",
        textureKey: "light_rook",
        moveHint: "Straight lines",
        value: 5
      },
      B: {
        serpentName: "Crimson Scale",
        roleName: "Bishop",
        badge: "B",
        textureKey: "light_bishop",
        moveHint: "Diagonals",
        value: 3
      },
      N: {
        serpentName: "Cyber Striker",
        roleName: "Knight",
        badge: "N",
        textureKey: "light_knight",
        moveHint: "L-shape jump",
        value: 3
      },
      P: {
        serpentName: "Neon Runner",
        roleName: "Pawn",
        badge: "P",
        textureKey: "light_pawn",
        moveHint: "1 forward, diag attack",
        value: 1
      }
    },
    dark: {
      K: {
        serpentName: "Sovereign Viper",
        roleName: "King",
        badge: "K",
        textureKey: "dark_king",
        moveHint: "1 sq any direction",
        value: 0
      },
      Q: {
        serpentName: "Empress Fang",
        roleName: "Queen",
        badge: "Q",
        textureKey: "dark_queen",
        moveHint: "Any line or diagonal",
        value: 9
      },
      R: {
        serpentName: "Abyssal Coil",
        roleName: "Rook",
        badge: "R",
        textureKey: "dark_rook",
        moveHint: "Straight lines",
        value: 5
      },
      B: {
        serpentName: "Prism Serpent",
        roleName: "Bishop",
        badge: "B",
        textureKey: "dark_bishop",
        moveHint: "Diagonals",
        value: 3
      },
      N: {
        serpentName: "Shadow Striker",
        roleName: "Knight",
        badge: "N",
        textureKey: "dark_knight",
        moveHint: "L-shape jump",
        value: 3
      },
      P: {
        serpentName: "Spark Hatchling",
        roleName: "Pawn",
        badge: "P",
        textureKey: "dark_pawn",
        moveHint: "1 forward, diag attack",
        value: 1
      }
    }
  };

  // src/scenes/BoardScene.ts
  var BoardScene = class extends import_phaser.default.Scene {
    engine = new ChessEngine();
    audio;
    screen = "title";
    selected = null;
    legalMoves = [];
    isAnimatingMove = false;
    pulseTime = 0;
    // Saved stats & prefs
    lightWins = 0;
    darkWins = 0;
    muted = false;
    // Optional keyboard / gamepad cursor
    cursorPos = { row: 6, col: 4 };
    cursorActive = false;
    gpCooldown = 0;
    // Visual layers
    bgImage;
    scanlineOverlay;
    boardGfx;
    highlightGfx;
    fxGfx;
    coordLabels = [];
    pieceVisuals = /* @__PURE__ */ new Map();
    boardHitZone;
    // HUD elements
    hudRoot;
    topBarBg;
    topTitleText;
    turnBannerBg;
    turnBannerText;
    muteBtn;
    resetBtn;
    // Faction panels
    darkPanelBg;
    darkIcon;
    darkTitleText;
    darkStatusText;
    darkWinsText;
    darkCapturedContainer;
    lightPanelBg;
    lightIcon;
    lightTitleText;
    lightStatusText;
    lightWinsText;
    lightCapturedContainer;
    // Selected piece intel readout
    intelBg;
    intelSprite;
    intelNameText;
    intelRoleText;
    intelHintText;
    // Floating event toast (Check!, Capture!, Promoted!)
    toastContainer;
    toastBg;
    toastText;
    toastTween = null;
    // Title overlay
    titleOverlay;
    titleDim;
    titleCardBg;
    titleHeading;
    titleSub;
    titleLightImg;
    titleDarkImg;
    titleVsText;
    titleLightLabel;
    titleDarkLabel;
    titleHintText;
    startBtn;
    // Victory / Gameover overlay
    victoryOverlay;
    victoryDim;
    victoryCardBg;
    victoryHeader;
    victorySub;
    victoryEmblem;
    victoryStats;
    playAgainBtn;
    // Particles
    sparks = [];
    metrics;
    onResizeBound;
    constructor() {
      super({ key: "BoardScene" });
    }
    init() {
      this.screen = "title";
      this.selected = null;
      this.legalMoves = [];
      this.isAnimatingMove = false;
      this.pulseTime = 0;
      this.cursorActive = false;
      this.cursorPos = { row: 6, col: 4 };
      this.sparks = [];
      this.pieceVisuals.clear();
      this.coordLabels = [];
      this.engine.reset();
    }
    preload() {
      this.load.image("cyber_grid_bg", "assets/backgrounds/cyber_grid_bg.png");
      const roles = ["king", "queen", "rook", "bishop", "knight", "pawn"];
      for (const side of ["light", "dark"]) {
        for (const role of roles) {
          const key = `${side}_${role}`;
          this.load.image(key, `assets/sprites/${key}.png`);
        }
      }
      this.load.audio("bgm_arcade", "assets/audio/bgm_arcade.mp3");
      this.load.audio("sfx_select", "assets/audio/sfx_select.wav");
      this.load.audio("sfx_move", "assets/audio/sfx_move.wav");
      this.load.audio("sfx_capture", "assets/audio/sfx_capture.wav");
      this.load.audio("sfx_check", "assets/audio/sfx_check.wav");
      this.load.audio("sfx_promote", "assets/audio/sfx_promote.wav");
      this.load.audio("sfx_victory", "assets/audio/sfx_victory.wav");
      this.load.audio("sfx_invalid", "assets/audio/sfx_invalid.wav");
    }
    create() {
      this.audio = new AudioController(this, this.muted);
      loadPrefs().then((prefs) => {
        this.muted = prefs.muted;
        this.lightWins = prefs.lightWins;
        this.darkWins = prefs.darkWins;
        this.audio.setMuted(this.muted);
        this.refreshMuteButtonLabel();
        this.refreshHudText();
      });
      this.bgImage = this.add.image(0, 0, "cyber_grid_bg").setOrigin(0.5).setDepth(0);
      this.scanlineOverlay = this.add.graphics().setDepth(1);
      this.boardGfx = this.add.graphics().setDepth(10);
      this.highlightGfx = this.add.graphics().setDepth(12);
      this.fxGfx = this.add.graphics().setDepth(35);
      this.boardHitZone = this.add.zone(0, 0, 100, 100).setOrigin(0, 0).setDepth(25).setInteractive({ useHandCursor: true });
      this.boardHitZone.on("pointerdown", (pointer) => {
        this.audio.unlockAndStartBgm();
        if (this.screen !== "playing" || this.isAnimatingMove) return;
        this.cursorActive = false;
        const col = Math.floor((pointer.x - this.metrics.boardX) / this.metrics.tileSize);
        const row = Math.floor((pointer.y - this.metrics.boardY) / this.metrics.tileSize);
        if (row >= 0 && row < 8 && col >= 0 && col < 8) {
          this.handleSquareTap(row, col);
        }
      });
      for (let i = 0; i < 16; i++) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: "SilkscreenBold, monospace",
          fontSize: "12px",
          color: "#6e8ec4"
        }).setOrigin(0.5).setDepth(11);
        this.coordLabels.push(txt);
      }
      this.buildHud();
      this.buildToast();
      this.buildTitleOverlay();
      this.buildVictoryOverlay();
      this.rebuildPiecesFromBoard();
      this.setupKeyboardInput();
      this.applyLayout(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
          this.onResizeBound = void 0;
        }
        this.audio.destroy();
      });
      this.refreshHudText();
      this.refreshIntelPanel(null);
      this.updateOverlayVisibility();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.pulseTime += dt;
      if (this.sparks.length > 0) {
        this.fxGfx.clear();
        for (let i = this.sparks.length - 1; i >= 0; i--) {
          const s = this.sparks[i];
          s.life -= dt;
          if (s.life <= 0) {
            this.sparks.splice(i, 1);
            continue;
          }
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= 0.94;
          s.vy *= 0.94;
          const alpha = Math.max(0, s.life / s.maxLife);
          this.fxGfx.fillStyle(s.color, alpha);
          this.fxGfx.fillCircle(s.x, s.y, s.radius * alpha);
        }
      } else {
        this.fxGfx.clear();
      }
      if (this.screen === "playing") {
        this.drawHighlights();
        this.pollGamepad(dt);
      }
    }
    simStep(seconds) {
      const steps = Math.max(1, Math.round(seconds / 0.016));
      for (let i = 0; i < steps; i++) {
        this.update(0, 16);
      }
    }
    getStateSnapshot() {
      const activeKing = this.engine.findKing(this.engine.turn);
      return {
        screen: this.screen,
        score: this.engine.capturedBy.light.length + this.engine.capturedBy.dark.length,
        lives: this.engine.isGameOver() ? 0 : 1,
        player: activeKing ? { row: activeKing.row, col: activeKing.col, faction: this.engine.turn } : null,
        turn: this.engine.turn,
        status: this.engine.status,
        winner: this.engine.winner,
        moveCount: this.engine.moveHistory.length,
        selected: this.selected ? { ...this.selected } : null,
        legalMoveCount: this.legalMoves.length,
        lightWins: this.lightWins,
        darkWins: this.darkWins,
        muted: this.muted
      };
    }
    startMatch() {
      this.audio.unlockAndStartBgm();
      this.engine.reset();
      this.selected = null;
      this.legalMoves = [];
      this.isAnimatingMove = false;
      this.screen = "playing";
      this.rebuildPiecesFromBoard();
      this.updateOverlayVisibility();
      this.drawBoard();
      this.drawHighlights();
      this.refreshHudText();
      this.refreshCapturedTrays();
      this.refreshIntelPanel(null);
      this.audio.playSfx("sfx_select", 0.55);
    }
    tryMoveDirect(fromRow, fromCol, toRow, toCol) {
      if (this.screen !== "playing") return false;
      const move = this.engine.makeMove(fromRow, fromCol, toRow, toCol);
      if (!move) return false;
      this.selected = null;
      this.legalMoves = [];
      this.executeMoveVisuals(move, true);
      return true;
    }
    selectSquareDirect(row, col) {
      if (this.screen !== "playing") return;
      this.handleSquareTap(row, col);
    }
    setupKeyboardInput() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown", (event) => {
        this.audio.unlockAndStartBgm();
        if (this.screen === "title") {
          if (event.code === "Enter" || event.code === "Space") {
            this.startMatch();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (event.code === "Enter" || event.code === "Space") {
            this.startMatch();
          }
          return;
        }
        if (this.isAnimatingMove) return;
        if (event.code === "ArrowUp" || event.code === "KeyW") {
          this.cursorActive = true;
          this.cursorPos.row = (this.cursorPos.row + 7) % 8;
          this.audio.playSfx("sfx_select", 0.25);
        } else if (event.code === "ArrowDown" || event.code === "KeyS") {
          this.cursorActive = true;
          this.cursorPos.row = (this.cursorPos.row + 1) % 8;
          this.audio.playSfx("sfx_select", 0.25);
        } else if (event.code === "ArrowLeft" || event.code === "KeyA") {
          this.cursorActive = true;
          this.cursorPos.col = (this.cursorPos.col + 7) % 8;
          this.audio.playSfx("sfx_select", 0.25);
        } else if (event.code === "ArrowRight" || event.code === "KeyD") {
          this.cursorActive = true;
          this.cursorPos.col = (this.cursorPos.col + 1) % 8;
          this.audio.playSfx("sfx_select", 0.25);
        } else if (event.code === "Enter" || event.code === "Space") {
          this.cursorActive = true;
          this.handleSquareTap(this.cursorPos.row, this.cursorPos.col);
        } else if (event.code === "Escape") {
          this.selected = null;
          this.legalMoves = [];
          this.refreshIntelPanel(null);
        }
      });
    }
    pollGamepad(dt) {
      if (this.gpCooldown > 0) {
        this.gpCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (!pad) return;
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      let moved = false;
      if (axY < -0.5 || pad.buttons[12]?.pressed) {
        this.cursorPos.row = (this.cursorPos.row + 7) % 8;
        moved = true;
      } else if (axY > 0.5 || pad.buttons[13]?.pressed) {
        this.cursorPos.row = (this.cursorPos.row + 1) % 8;
        moved = true;
      } else if (axX < -0.5 || pad.buttons[14]?.pressed) {
        this.cursorPos.col = (this.cursorPos.col + 7) % 8;
        moved = true;
      } else if (axX > 0.5 || pad.buttons[15]?.pressed) {
        this.cursorPos.col = (this.cursorPos.col + 1) % 8;
        moved = true;
      }
      if (moved) {
        this.cursorActive = true;
        this.gpCooldown = 0.18;
        this.audio.playSfx("sfx_select", 0.25);
        return;
      }
      if (pad.buttons[0]?.pressed) {
        this.cursorActive = true;
        this.gpCooldown = 0.24;
        this.handleSquareTap(this.cursorPos.row, this.cursorPos.col);
      } else if (pad.buttons[1]?.pressed) {
        this.gpCooldown = 0.24;
        this.selected = null;
        this.legalMoves = [];
        this.refreshIntelPanel(null);
      }
    }
    handleSquareTap(row, col) {
      const clickedPiece = this.engine.getPiece(row, col);
      if (this.selected) {
        const targetMove = this.legalMoves.find(
          (m) => m.to.row === row && m.to.col === col
        );
        if (targetMove) {
          const executed = this.engine.makeMove(
            this.selected.row,
            this.selected.col,
            row,
            col
          );
          if (executed) {
            this.selected = null;
            this.legalMoves = [];
            this.executeMoveVisuals(executed, false);
            return;
          }
        }
        if (this.selected.row === row && this.selected.col === col) {
          this.selected = null;
          this.legalMoves = [];
          this.syncPiecePositions(false);
          this.refreshIntelPanel(null);
          this.drawHighlights();
          return;
        }
      }
      if (clickedPiece && clickedPiece.faction === this.engine.turn) {
        this.selected = { row, col };
        this.legalMoves = this.engine.getLegalMoves(row, col);
        this.audio.playSfx("sfx_select", 0.5);
        this.syncPiecePositions(false);
        this.refreshIntelPanel(clickedPiece);
        this.drawHighlights();
        return;
      }
      if (clickedPiece) {
        this.selected = null;
        this.legalMoves = [];
        this.syncPiecePositions(false);
        this.refreshIntelPanel(clickedPiece);
        this.audio.playSfx("sfx_invalid", 0.35);
        this.drawHighlights();
        return;
      }
      if (this.selected) {
        this.selected = null;
        this.legalMoves = [];
        this.syncPiecePositions(false);
        this.refreshIntelPanel(null);
        this.drawHighlights();
      }
    }
    executeMoveVisuals(move, instant) {
      const visual = this.pieceVisuals.get(move.piece.id);
      const dest = this.tileCenter(move.to.row, move.to.col);
      if (move.captured) {
        const capVis = this.pieceVisuals.get(move.captured.id);
        if (capVis) {
          const capPos = this.tileCenter(capVis.row, capVis.col);
          this.spawnBurst(
            capPos.x,
            capPos.y,
            FACTION_INFO[move.piece.faction].primaryInt,
            20
          );
          capVis.container.destroy();
          this.pieceVisuals.delete(move.captured.id);
        }
      }
      if (move.isCastle) {
        const rankRow = move.from.row;
        const rookToCol = move.isCastle === "kingside" ? 5 : 3;
        const rookPiece = this.engine.getPiece(rankRow, rookToCol);
        if (rookPiece) {
          const rookVis = this.pieceVisuals.get(rookPiece.id);
          if (rookVis) {
            rookVis.row = rankRow;
            rookVis.col = rookToCol;
            const rDest = this.tileCenter(rankRow, rookToCol);
            if (instant) {
              rookVis.container.setPosition(rDest.x, rDest.y);
            } else {
              this.tweens.add({
                targets: rookVis.container,
                x: rDest.x,
                y: rDest.y,
                duration: 180,
                ease: "Cubic.Out"
              });
            }
          }
        }
      }
      const finalizeMove = () => {
        this.isAnimatingMove = false;
        if (visual) {
          visual.row = move.to.row;
          visual.col = move.to.col;
          visual.container.setPosition(dest.x, dest.y);
          visual.container.setDepth(20);
          if (move.promotion) {
            const newMeta = PIECE_CATALOG[move.piece.faction][move.promotion];
            visual.piece.role = move.promotion;
            visual.sprite.setTexture(newMeta.textureKey);
            visual.badgeText.setText(newMeta.badge);
            this.updatePieceScale(visual);
            this.spawnBurst(dest.x, dest.y, 16765286, 26);
          }
        }
        if (this.engine.isGameOver()) {
          this.audio.playSfx("sfx_victory", 0.65);
          this.cameras.main.shake(160, 6e-3);
          if (this.engine.winner === "light") {
            this.lightWins++;
            savePrefs({
              muted: this.muted,
              lightWins: this.lightWins,
              darkWins: this.darkWins
            });
          } else if (this.engine.winner === "dark") {
            this.darkWins++;
            savePrefs({
              muted: this.muted,
              lightWins: this.lightWins,
              darkWins: this.darkWins
            });
          }
          this.screen = "gameover";
          this.refreshVictoryOverlay();
          this.updateOverlayVisibility();
        } else if (this.engine.status === "check") {
          this.audio.playSfx("sfx_check", 0.6);
          this.cameras.main.shake(110, 4e-3);
          this.showToast("CHECK!", "#ff4d6d");
        } else if (move.promotion) {
          this.audio.playSfx("sfx_promote", 0.6);
          this.showToast("PROMOTED TO QUEEN!", "#ffd166");
        } else if (move.captured) {
          this.audio.playSfx("sfx_capture", 0.58);
          this.cameras.main.shake(90, 3e-3);
          const capMeta = PIECE_CATALOG[move.captured.faction][move.captured.role];
          this.showToast(`CAPTURED ${capMeta.serpentName.toUpperCase()}!`, FACTION_INFO[move.piece.faction].primaryHex);
        } else if (move.isCastle) {
          this.audio.playSfx("sfx_move", 0.55);
          this.showToast("CASTLE!", FACTION_INFO[move.piece.faction].primaryHex);
        } else {
          this.audio.playSfx("sfx_move", 0.52);
        }
        this.drawBoard();
        this.drawHighlights();
        this.refreshHudText();
        this.refreshCapturedTrays();
        const movedPiece = this.engine.getPiece(move.to.row, move.to.col);
        this.refreshIntelPanel(movedPiece);
      };
      if (visual && !instant) {
        this.isAnimatingMove = true;
        visual.container.setDepth(30);
        this.tweens.add({
          targets: visual.container,
          x: dest.x,
          y: dest.y,
          duration: 180,
          ease: "Cubic.Out",
          onComplete: finalizeMove
        });
      } else {
        finalizeMove();
      }
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 70 + Math.random() * 170;
        const maxLife = 0.28 + Math.random() * 0.28;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: maxLife,
          maxLife,
          color,
          radius: 2.5 + Math.random() * 3.5
        });
      }
    }
    rebuildPiecesFromBoard() {
      for (const vis of this.pieceVisuals.values()) {
        vis.container.destroy();
      }
      this.pieceVisuals.clear();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = this.engine.getPiece(r, c);
          if (!piece) continue;
          const meta = PIECE_CATALOG[piece.faction][piece.role];
          const fInfo = FACTION_INFO[piece.faction];
          const container = this.add.container(0, 0).setDepth(20);
          const sprite = this.add.image(0, 0, meta.textureKey).setOrigin(0.5);
          const badgeBg = this.add.rectangle(0, 0, 18, 16, fInfo.badgeBg, 0.92).setStrokeStyle(1.5, fInfo.primaryInt, 0.95);
          const badgeText = this.add.text(0, 0, meta.badge, {
            fontFamily: "SilkscreenBold, monospace",
            fontSize: "11px",
            color: fInfo.primaryHex
          }).setOrigin(0.5);
          container.add([sprite, badgeBg, badgeText]);
          this.pieceVisuals.set(piece.id, {
            piece,
            row: r,
            col: c,
            container,
            sprite,
            badgeBg,
            badgeText
          });
        }
      }
      if (this.metrics) {
        this.syncPiecePositions(true);
      }
    }
    updatePieceScale(vis) {
      const ts = this.metrics.tileSize;
      const heightFactor = vis.piece.role === "P" ? 0.78 : 0.88;
      const scale = ts * heightFactor / 256;
      vis.sprite.setScale(scale);
      const badgeW = Math.max(15, Math.round(ts * 0.26));
      const badgeH = Math.max(14, Math.round(ts * 0.24));
      const bx = ts * 0.34;
      const by = ts * 0.34;
      vis.badgeBg.setSize(badgeW, badgeH);
      vis.badgeBg.setPosition(bx, by);
      vis.badgeText.setFontSize(`${Math.max(9, Math.round(ts * 0.17))}px`);
      vis.badgeText.setPosition(bx, by);
    }
    syncPiecePositions(updateScale) {
      for (const vis of this.pieceVisuals.values()) {
        const pos = this.tileCenter(vis.row, vis.col);
        const isSelected = this.selected && this.selected.row === vis.row && this.selected.col === vis.col;
        vis.container.setPosition(pos.x, pos.y - (isSelected ? 4 : 0));
        if (updateScale) {
          this.updatePieceScale(vis);
        }
      }
    }
    tileCenter(row, col) {
      return {
        x: this.metrics.boardX + (col + 0.5) * this.metrics.tileSize,
        y: this.metrics.boardY + (row + 0.5) * this.metrics.tileSize
      };
    }
    createButton(text, width, height, accentColor, fillColor, fontSize, onClick, depth = 45) {
      const container = this.add.container(0, 0).setDepth(depth);
      const bg = this.add.graphics();
      const label = this.add.text(0, 0, text, {
        fontFamily: "SilkscreenBold, monospace",
        fontSize,
        color: "#ffffff"
      }).setOrigin(0.5);
      const hitZone = this.add.zone(0, 0, width, height).setOrigin(0.5).setInteractive({ useHandCursor: true });
      container.add([bg, label, hitZone]);
      const btn = {
        container,
        bg,
        label,
        hitZone,
        width,
        height,
        accentColor,
        fillColor,
        hovered: false,
        onClick
      };
      this.redrawButton(btn);
      hitZone.on("pointerover", () => {
        btn.hovered = true;
        this.redrawButton(btn);
      });
      hitZone.on("pointerout", () => {
        btn.hovered = false;
        this.redrawButton(btn);
      });
      hitZone.on("pointerdown", () => {
        this.audio.unlockAndStartBgm();
        btn.onClick();
      });
      return btn;
    }
    redrawButton(btn) {
      const { bg, width: w, height: h, accentColor, fillColor, hovered } = btn;
      bg.clear();
      bg.fillStyle(fillColor, hovered ? 0.96 : 0.86);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
      bg.lineStyle(hovered ? 2.5 : 2, accentColor, hovered ? 1 : 0.85);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
      btn.hitZone.setSize(w, h);
    }
    buildHud() {
      this.hudRoot = this.add.container(0, 0).setDepth(40);
      this.topBarBg = this.add.graphics();
      this.topTitleText = this.add.text(0, 0, "SERPENT CHECKMATE", {
        fontFamily: "PressStart2P, monospace",
        fontSize: "14px",
        color: "#38f6ff",
        stroke: "#090d20",
        strokeThickness: 3
      }).setOrigin(0, 0.5);
      this.turnBannerBg = this.add.graphics();
      this.turnBannerText = this.add.text(0, 0, "", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "14px",
        color: "#ffffff"
      }).setOrigin(0.5);
      this.muteBtn = this.createButton(
        "SFX: ON",
        84,
        30,
        3733247,
        858934,
        "12px",
        () => {
          this.muted = this.audio.toggleMute();
          savePrefs({
            muted: this.muted,
            lightWins: this.lightWins,
            darkWins: this.darkWins
          });
          this.refreshMuteButtonLabel();
          if (!this.muted) this.audio.playSfx("sfx_select", 0.45);
        },
        45
      );
      this.resetBtn = this.createButton(
        "RESET",
        74,
        30,
        16727536,
        2231606,
        "12px",
        () => {
          this.startMatch();
        },
        45
      );
      this.darkPanelBg = this.add.graphics();
      this.darkIcon = this.add.image(0, 0, "dark_king").setOrigin(0.5);
      this.darkTitleText = this.add.text(0, 0, "NEON VENOM", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "14px",
        color: FACTION_INFO.dark.primaryHex
      }).setOrigin(0, 0.5);
      this.darkStatusText = this.add.text(0, 0, "WAITING", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "11px",
        color: "#b49cc9"
      }).setOrigin(0, 0.5);
      this.darkWinsText = this.add.text(0, 0, "WINS: 0", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "11px",
        color: FACTION_INFO.dark.accentHex
      }).setOrigin(0, 0.5);
      this.darkCapturedContainer = this.add.container(0, 0);
      this.lightPanelBg = this.add.graphics();
      this.lightIcon = this.add.image(0, 0, "light_king").setOrigin(0.5);
      this.lightTitleText = this.add.text(0, 0, "CYBER CONSTRICTOR", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "14px",
        color: FACTION_INFO.light.primaryHex
      }).setOrigin(0, 0.5);
      this.lightStatusText = this.add.text(0, 0, "YOUR TURN", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "11px",
        color: "#a8e9ff"
      }).setOrigin(0, 0.5);
      this.lightWinsText = this.add.text(0, 0, "WINS: 0", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "11px",
        color: FACTION_INFO.light.accentHex
      }).setOrigin(0, 0.5);
      this.lightCapturedContainer = this.add.container(0, 0);
      this.intelBg = this.add.graphics();
      this.intelSprite = this.add.image(0, 0, "light_king").setOrigin(0.5).setVisible(false);
      this.intelNameText = this.add.text(0, 0, "SELECT A SERPENT", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "12px",
        color: "#d6e6ff"
      }).setOrigin(0, 0.5);
      this.intelRoleText = this.add.text(0, 0, "2P LOCAL CHESS", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "11px",
        color: "#88a8d8"
      }).setOrigin(0, 0.5);
      this.intelHintText = this.add.text(0, 0, "Tap a piece to see moves", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "10px",
        color: "#7a94bd"
      }).setOrigin(0, 0.5);
      this.hudRoot.add([
        this.topBarBg,
        this.topTitleText,
        this.turnBannerBg,
        this.turnBannerText,
        this.darkPanelBg,
        this.darkIcon,
        this.darkTitleText,
        this.darkStatusText,
        this.darkWinsText,
        this.darkCapturedContainer,
        this.lightPanelBg,
        this.lightIcon,
        this.lightTitleText,
        this.lightStatusText,
        this.lightWinsText,
        this.lightCapturedContainer,
        this.intelBg,
        this.intelSprite,
        this.intelNameText,
        this.intelRoleText,
        this.intelHintText
      ]);
    }
    buildToast() {
      this.toastContainer = this.add.container(0, 0).setDepth(55).setAlpha(0);
      this.toastBg = this.add.graphics();
      this.toastText = this.add.text(0, 0, "", {
        fontFamily: "PressStart2P, monospace",
        fontSize: "14px",
        color: "#ffffff",
        stroke: "#060814",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.toastContainer.add([this.toastBg, this.toastText]);
    }
    showToast(message, colorHex) {
      if (this.toastTween) {
        this.toastTween.stop();
      }
      this.toastText.setText(message);
      this.toastText.setColor(colorHex);
      const padX = 24;
      const padY = 12;
      const tw = this.toastText.width + padX * 2;
      const th = this.toastText.height + padY * 2;
      this.toastBg.clear();
      this.toastBg.fillStyle(461594, 0.92);
      this.toastBg.fillRoundedRect(-tw / 2, -th / 2, tw, th, 8);
      this.toastBg.lineStyle(2, import_phaser.default.Display.Color.HexStringToColor(colorHex).color, 0.95);
      this.toastBg.strokeRoundedRect(-tw / 2, -th / 2, tw, th, 8);
      const cx = this.metrics.boardX + this.metrics.boardSize / 2;
      const cy = this.metrics.boardY + this.metrics.boardSize * 0.45;
      this.toastContainer.setPosition(cx, cy);
      this.toastContainer.setAlpha(1);
      this.toastContainer.setScale(0.92);
      this.toastTween = this.tweens.add({
        targets: this.toastContainer,
        scaleX: 1,
        scaleY: 1,
        y: cy - 16,
        duration: 240,
        ease: "Back.Out",
        onComplete: () => {
          this.toastTween = this.tweens.add({
            targets: this.toastContainer,
            alpha: 0,
            delay: 950,
            duration: 320,
            ease: "Sine.In"
          });
        }
      });
    }
    buildTitleOverlay() {
      this.titleOverlay = this.add.container(0, 0).setDepth(80);
      this.titleDim = this.add.rectangle(0, 0, 100, 100, 263696, 0.72).setOrigin(0, 0);
      this.titleCardBg = this.add.graphics();
      this.titleHeading = this.add.text(0, 0, "SERPENT\nCHECKMATE", {
        fontFamily: "PressStart2P, monospace",
        fontSize: "30px",
        color: "#38f6ff",
        align: "center",
        lineSpacing: 10,
        stroke: "#ff3df0",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.titleSub = this.add.text(0, 0, "2-PLAYER NEON SERPENT CHESS", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "14px",
        color: "#ffd166",
        align: "center"
      }).setOrigin(0.5);
      this.titleLightImg = this.add.image(0, 0, "light_king").setOrigin(0.5);
      this.titleDarkImg = this.add.image(0, 0, "dark_king").setOrigin(0.5);
      this.titleVsText = this.add.text(0, 0, "VS", {
        fontFamily: "PressStart2P, monospace",
        fontSize: "18px",
        color: "#ffffff",
        stroke: "#ff3df0",
        strokeThickness: 3
      }).setOrigin(0.5);
      this.titleLightLabel = this.add.text(0, 0, "CYBER\nCONSTRICTOR", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "11px",
        color: "#38f6ff",
        align: "center"
      }).setOrigin(0.5);
      this.titleDarkLabel = this.add.text(0, 0, "NEON\nVENOM", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "11px",
        color: "#ff3df0",
        align: "center"
      }).setOrigin(0.5);
      this.titleHintText = this.add.text(0, 0, "LOCAL 2-PLAYER \u2022 PASS & PLAY \u2022 NO AI", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "11px",
        color: "#9db8e0",
        align: "center"
      }).setOrigin(0.5);
      this.startBtn = this.createButton(
        "PLAY MATCH",
        210,
        48,
        2883464,
        796708,
        "16px",
        () => this.startMatch(),
        85
      );
      this.titleOverlay.add([
        this.titleDim,
        this.titleCardBg,
        this.titleHeading,
        this.titleSub,
        this.titleLightImg,
        this.titleDarkImg,
        this.titleVsText,
        this.titleLightLabel,
        this.titleDarkLabel,
        this.titleHintText,
        this.startBtn.container
      ]);
    }
    buildVictoryOverlay() {
      this.victoryOverlay = this.add.container(0, 0).setDepth(90);
      this.victoryDim = this.add.rectangle(0, 0, 100, 100, 263696, 0.78).setOrigin(0, 0);
      this.victoryCardBg = this.add.graphics();
      this.victoryHeader = this.add.text(0, 0, "CHECKMATE!", {
        fontFamily: "PressStart2P, monospace",
        fontSize: "26px",
        color: "#ffd166",
        align: "center",
        stroke: "#090d20",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.victoryEmblem = this.add.image(0, 0, "light_king").setOrigin(0.5);
      this.victorySub = this.add.text(0, 0, "CYBER CONSTRICTOR WINS!", {
        fontFamily: "SilkscreenBold, monospace",
        fontSize: "16px",
        color: "#38f6ff",
        align: "center"
      }).setOrigin(0.5);
      this.victoryStats = this.add.text(0, 0, "", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "12px",
        color: "#c2d8f8",
        align: "center",
        lineSpacing: 6
      }).setOrigin(0.5);
      this.playAgainBtn = this.createButton(
        "PLAY AGAIN",
        210,
        46,
        3733247,
        795192,
        "16px",
        () => this.startMatch(),
        95
      );
      this.victoryOverlay.add([
        this.victoryDim,
        this.victoryCardBg,
        this.victoryHeader,
        this.victoryEmblem,
        this.victorySub,
        this.victoryStats,
        this.playAgainBtn.container
      ]);
    }
    updateOverlayVisibility() {
      this.titleOverlay.setVisible(this.screen === "title");
      this.victoryOverlay.setVisible(this.screen === "gameover");
    }
    refreshVictoryOverlay() {
      const winner = this.engine.winner;
      const isStalemate = this.engine.status === "stalemate" || !winner;
      if (isStalemate) {
        this.victoryHeader.setText("STALEMATE");
        this.victoryHeader.setColor("#ffd166");
        this.victorySub.setText("DRAW \u2014 NO LEGAL MOVES");
        this.victorySub.setColor("#c8daf5");
        this.victoryEmblem.setTexture("light_king");
      } else {
        const fInfo = FACTION_INFO[winner];
        this.victoryHeader.setText(
          this.engine.status === "king_captured" ? "KING CAPTURED!" : "CHECKMATE!"
        );
        this.victoryHeader.setColor("#ffd166");
        this.victorySub.setText(`${fInfo.name} WINS!`);
        this.victorySub.setColor(fInfo.primaryHex);
        this.victoryEmblem.setTexture(winner === "light" ? "light_king" : "dark_king");
      }
      this.victoryStats.setText(
        `MOVES: ${this.engine.moveHistory.length}   |   CONSTRICTOR ${this.lightWins} - ${this.darkWins} VENOM`
      );
      if (this.metrics) {
        this.layoutVictoryOverlay();
      }
    }
    refreshMuteButtonLabel() {
      this.muteBtn.label.setText(this.muted ? "SFX: OFF" : "SFX: ON");
      this.muteBtn.accentColor = this.muted ? 7109273 : 3733247;
      this.redrawButton(this.muteBtn);
    }
    refreshHudText() {
      const active = this.engine.turn;
      const fInfo = FACTION_INFO[active];
      const inCheck = this.engine.status === "check";
      if (this.engine.isGameOver()) {
        this.turnBannerText.setText(
          this.engine.winner ? `${FACTION_INFO[this.engine.winner].shortName} VICTORY` : "STALEMATE DRAW"
        );
        this.turnBannerText.setColor("#ffd166");
      } else if (inCheck) {
        this.turnBannerText.setText(`${fInfo.shortName} IN CHECK!`);
        this.turnBannerText.setColor("#ff4d6d");
      } else {
        this.turnBannerText.setText(`${fInfo.shortName} TURN`);
        this.turnBannerText.setColor(fInfo.primaryHex);
      }
      this.darkStatusText.setText(
        active === "dark" && !this.engine.isGameOver() ? inCheck ? "IN CHECK!" : "YOUR TURN" : "WAITING"
      );
      this.darkStatusText.setColor(
        active === "dark" ? inCheck ? "#ff4d6d" : "#2bff88" : "#8d79a8"
      );
      this.darkWinsText.setText(`WINS: ${this.darkWins}`);
      this.lightStatusText.setText(
        active === "light" && !this.engine.isGameOver() ? inCheck ? "IN CHECK!" : "YOUR TURN" : "WAITING"
      );
      this.lightStatusText.setColor(
        active === "light" ? inCheck ? "#ff4d6d" : "#ffd166" : "#6d8fb0"
      );
      this.lightWinsText.setText(`WINS: ${this.lightWins}`);
      if (this.metrics) {
        this.drawHudChrome();
      }
    }
    refreshIntelPanel(piece) {
      if (!piece) {
        this.intelSprite.setVisible(false);
        const last = this.engine.lastMove;
        if (last) {
          const meta2 = PIECE_CATALOG[last.piece.faction][last.piece.role];
          this.intelNameText.setText(`LAST: ${meta2.serpentName.toUpperCase()}`);
          this.intelNameText.setColor(FACTION_INFO[last.piece.faction].primaryHex);
          this.intelRoleText.setText(
            `${squareName(last.from.row, last.from.col)} \u2192 ${squareName(last.to.row, last.to.col)}`
          );
          this.intelHintText.setText("Tap your serpent to move");
        } else {
          this.intelNameText.setText("SERPENT INTEL");
          this.intelNameText.setColor("#d6e6ff");
          this.intelRoleText.setText("2P LOCAL CHESS");
          this.intelHintText.setText("Tap a piece to see moves");
        }
        return;
      }
      const meta = PIECE_CATALOG[piece.faction][piece.role];
      const fInfo = FACTION_INFO[piece.faction];
      this.intelSprite.setTexture(meta.textureKey).setVisible(true);
      this.intelNameText.setText(meta.serpentName.toUpperCase());
      this.intelNameText.setColor(fInfo.primaryHex);
      this.intelRoleText.setText(`${meta.roleName.toUpperCase()} [${meta.badge}]`);
      this.intelHintText.setText(meta.moveHint);
    }
    refreshCapturedTrays() {
      this.populateCapturedContainer(this.darkCapturedContainer, this.engine.capturedBy.dark, "dark");
      this.populateCapturedContainer(this.lightCapturedContainer, this.engine.capturedBy.light, "light");
    }
    populateCapturedContainer(container, pieces, capturer) {
      container.removeAll(true);
      if (!this.metrics) return;
      const { isPortrait, leftPanelW } = this.metrics;
      const iconSize = isPortrait ? 20 : 24;
      const gap = 3;
      const maxCols = isPortrait ? Math.max(6, Math.floor((this.metrics.w - 200) / (iconSize + gap))) : Math.max(4, Math.floor((leftPanelW - 24) / (iconSize + gap)));
      pieces.forEach((p, idx) => {
        const meta = PIECE_CATALOG[p.faction][p.role];
        const col = idx % maxCols;
        const row = Math.floor(idx / maxCols);
        const img = this.add.image(
          col * (iconSize + gap) + iconSize / 2,
          row * (iconSize + gap) + iconSize / 2,
          meta.textureKey
        );
        img.setScale(iconSize / 256);
        img.setOrigin(0.5);
        container.add(img);
      });
      if (pieces.length === 0) {
        const emptyTxt = this.add.text(0, 4, "NO CAPTURES YET", {
          fontFamily: "Silkscreen, monospace",
          fontSize: "10px",
          color: capturer === "dark" ? "#6c5385" : "#4b6e8f"
        });
        container.add(emptyTxt);
      }
    }
    computeMetrics(w, h) {
      const isPortrait = h > w * 1.05 || w < 660;
      const margin = Math.max(10, Math.min(18, Math.floor(Math.min(w, h) * 0.018)));
      const topBarH = isPortrait ? 44 : Math.max(44, Math.min(54, Math.round(h * 0.075)));
      if (isPortrait) {
        const stripH = Math.max(66, Math.min(82, Math.round(h * 0.105)));
        const intelH = 42;
        const availBoardH = h - topBarH - stripH * 2 - intelH - margin * 5 - 24;
        const availBoardW = w - margin * 2 - 24;
        const rawBoard2 = Math.max(224, Math.min(availBoardW, availBoardH));
        const tileSize2 = Math.floor(rawBoard2 / 8);
        const boardSize2 = tileSize2 * 8;
        const boardX2 = Math.round((w - boardSize2) / 2);
        const darkY = topBarH + margin;
        const boardY2 = Math.round(
          darkY + stripH + margin + Math.max(10, (availBoardH - boardSize2) / 2)
        );
        const lightY = boardY2 + boardSize2 + 18 + margin;
        return {
          w,
          h,
          isPortrait: true,
          boardX: boardX2,
          boardY: boardY2,
          boardSize: boardSize2,
          tileSize: tileSize2,
          topBarH,
          margin,
          leftPanelX: margin,
          leftPanelY: darkY,
          leftPanelW: w - margin * 2,
          leftPanelH: stripH,
          rightPanelX: margin,
          rightPanelY: lightY,
          rightPanelW: w - margin * 2,
          rightPanelH: stripH
        };
      }
      const availH = h - topBarH - margin * 2 - 28;
      const minSideW = Math.min(230, Math.max(152, Math.round(w * 0.19)));
      const availW = w - minSideW * 2 - margin * 4 - 28;
      const rawBoard = Math.max(240, Math.min(availH, availW));
      const tileSize = Math.floor(rawBoard / 8);
      const boardSize = tileSize * 8;
      const boardX = Math.round((w - boardSize) / 2);
      const boardY = Math.round(topBarH + margin + (h - topBarH - margin * 2 - boardSize) / 2);
      const sideW = Math.min(248, Math.max(148, boardX - margin * 2 - 14));
      const panelH = Math.min(boardSize, 420);
      const panelY = Math.round(boardY + (boardSize - panelH) / 2);
      return {
        w,
        h,
        isPortrait: false,
        boardX,
        boardY,
        boardSize,
        tileSize,
        topBarH,
        margin,
        leftPanelX: boardX - sideW - margin - 12,
        leftPanelY: panelY,
        leftPanelW: sideW,
        leftPanelH: panelH,
        rightPanelX: boardX + boardSize + margin + 12,
        rightPanelY: panelY,
        rightPanelW: sideW,
        rightPanelH: panelH
      };
    }
    applyLayout(w, h) {
      this.metrics = this.computeMetrics(w, h);
      const m = this.metrics;
      const bgTex = this.textures.get("cyber_grid_bg").getSourceImage();
      if (bgTex && bgTex.width && bgTex.height) {
        const scale = Math.max(w / bgTex.width, h / bgTex.height);
        this.bgImage.setPosition(w / 2, h / 2).setScale(scale).setAlpha(0.78);
      }
      this.scanlineOverlay.clear();
      this.scanlineOverlay.fillStyle(0, 0.12);
      for (let y = 0; y < h; y += 4) {
        this.scanlineOverlay.fillRect(0, y, w, 1);
      }
      this.boardHitZone.setPosition(m.boardX, m.boardY).setSize(m.boardSize, m.boardSize);
      const coordSize = Math.max(10, Math.min(13, Math.round(m.tileSize * 0.2)));
      for (let i = 0; i < 8; i++) {
        const fileTxt = this.coordLabels[i];
        fileTxt.setText(String.fromCharCode(65 + i));
        fileTxt.setFontSize(`${coordSize}px`);
        fileTxt.setPosition(
          m.boardX + (i + 0.5) * m.tileSize,
          m.boardY + m.boardSize + 10
        );
        const rankTxt = this.coordLabels[8 + i];
        rankTxt.setText(String(8 - i));
        rankTxt.setFontSize(`${coordSize}px`);
        rankTxt.setPosition(
          m.boardX - 10,
          m.boardY + (i + 0.5) * m.tileSize
        );
      }
      this.layoutHud();
      this.drawBoard();
      this.drawHighlights();
      this.syncPiecePositions(true);
      this.refreshCapturedTrays();
      this.layoutTitleOverlay();
      this.layoutVictoryOverlay();
    }
    layoutHud() {
      const m = this.metrics;
      const compactTitle = m.w < 520;
      this.topTitleText.setFontSize(compactTitle ? "10px" : m.w < 840 ? "12px" : "14px");
      this.topTitleText.setPosition(m.margin, m.topBarH / 2);
      this.resetBtn.container.setPosition(m.w - m.margin - this.resetBtn.width / 2, m.topBarH / 2);
      this.muteBtn.container.setPosition(
        this.resetBtn.container.x - this.resetBtn.width / 2 - 8 - this.muteBtn.width / 2,
        m.topBarH / 2
      );
      const turnVisible = !m.isPortrait;
      this.turnBannerText.setVisible(turnVisible);
      this.turnBannerBg.setVisible(turnVisible);
      if (turnVisible) {
        this.turnBannerText.setFontSize(m.w < 860 ? "12px" : "14px");
        this.turnBannerText.setPosition(m.w / 2, m.topBarH / 2);
      }
      if (m.isPortrait) {
        const dy = m.leftPanelY;
        this.darkIcon.setPosition(m.leftPanelX + 26, dy + m.leftPanelH / 2).setScale(44 / 256);
        this.darkTitleText.setFontSize("12px").setPosition(m.leftPanelX + 54, dy + 19);
        this.darkStatusText.setFontSize("10px").setPosition(m.leftPanelX + 54, dy + 37);
        this.darkWinsText.setFontSize("10px").setPosition(m.leftPanelX + 54, dy + 53);
        this.darkCapturedContainer.setPosition(m.leftPanelX + 178, dy + 16);
        const ly = m.rightPanelY;
        this.lightIcon.setPosition(m.rightPanelX + 26, ly + m.rightPanelH / 2).setScale(44 / 256);
        this.lightTitleText.setFontSize("12px").setPosition(m.rightPanelX + 54, ly + 19);
        this.lightStatusText.setFontSize("10px").setPosition(m.rightPanelX + 54, ly + 37);
        this.lightWinsText.setFontSize("10px").setPosition(m.rightPanelX + 54, ly + 53);
        this.lightCapturedContainer.setPosition(m.rightPanelX + 198, ly + 16);
        const iy = ly + m.rightPanelH + 8;
        this.intelSprite.setPosition(m.rightPanelX + 20, iy + 18).setScale(28 / 256);
        this.intelNameText.setFontSize("11px").setPosition(m.rightPanelX + 42, iy + 11);
        this.intelRoleText.setFontSize("10px").setPosition(m.rightPanelX + 42, iy + 26);
        this.intelHintText.setVisible(false);
      } else {
        const lx = m.leftPanelX;
        const ly = m.leftPanelY;
        const lw = m.leftPanelW;
        this.darkIcon.setPosition(lx + lw / 2, ly + 44).setScale(56 / 256);
        this.darkTitleText.setFontSize(lw < 180 ? "11px" : "13px").setOrigin(0.5, 0.5).setPosition(lx + lw / 2, ly + 86);
        this.darkStatusText.setFontSize("11px").setOrigin(0.5, 0.5).setPosition(lx + lw / 2, ly + 108);
        this.darkWinsText.setFontSize("11px").setOrigin(0.5, 0.5).setPosition(lx + lw / 2, ly + 128);
        this.darkCapturedContainer.setPosition(lx + 12, ly + 152);
        const rx = m.rightPanelX;
        const ry = m.rightPanelY;
        const rw = m.rightPanelW;
        const lightCardH = Math.round(m.rightPanelH * 0.64);
        const intelY = ry + lightCardH + 12;
        const intelH = m.rightPanelH - lightCardH - 12;
        this.lightIcon.setPosition(rx + rw / 2, ry + 42).setScale(54 / 256);
        this.lightTitleText.setFontSize(rw < 185 ? "10px" : "12px").setOrigin(0.5, 0.5).setPosition(rx + rw / 2, ry + 82);
        this.lightStatusText.setFontSize("11px").setOrigin(0.5, 0.5).setPosition(rx + rw / 2, ry + 102);
        this.lightWinsText.setFontSize("11px").setOrigin(0.5, 0.5).setPosition(rx + rw / 2, ry + 120);
        this.lightCapturedContainer.setPosition(rx + 12, ry + 140);
        this.intelSprite.setPosition(rx + 28, intelY + intelH / 2).setScale(44 / 256);
        this.intelNameText.setFontSize(rw < 185 ? "10px" : "11px").setOrigin(0, 0.5).setPosition(rx + 56, intelY + intelH * 0.28);
        this.intelRoleText.setFontSize("10px").setOrigin(0, 0.5).setPosition(rx + 56, intelY + intelH * 0.52);
        this.intelHintText.setVisible(true).setFontSize("9px").setOrigin(0, 0.5).setPosition(rx + 56, intelY + intelH * 0.76);
      }
      this.drawHudChrome();
    }
    drawHudChrome() {
      const m = this.metrics;
      const active = this.engine.turn;
      const over = this.engine.isGameOver();
      this.topBarBg.clear();
      this.topBarBg.fillStyle(395800, 0.9);
      this.topBarBg.fillRect(0, 0, m.w, m.topBarH);
      this.topBarBg.lineStyle(1.5, 2504806, 0.9);
      this.topBarBg.lineBetween(0, m.topBarH, m.w, m.topBarH);
      this.turnBannerBg.clear();
      if (!m.isPortrait) {
        const bw = Math.max(180, this.turnBannerText.width + 32);
        const bh = 28;
        const bx = m.w / 2 - bw / 2;
        const by = (m.topBarH - bh) / 2;
        const borderCol = this.engine.status === "check" ? 16731501 : FACTION_INFO[active].primaryInt;
        this.turnBannerBg.fillStyle(725544, 0.94);
        this.turnBannerBg.fillRoundedRect(bx, by, bw, bh, 6);
        this.turnBannerBg.lineStyle(2, borderCol, 0.95);
        this.turnBannerBg.strokeRoundedRect(bx, by, bw, bh, 6);
      }
      const darkActive = !over && active === "dark";
      this.darkPanelBg.clear();
      this.darkPanelBg.fillStyle(FACTION_INFO.dark.panelBg, darkActive ? 0.92 : 0.72);
      this.darkPanelBg.fillRoundedRect(
        m.leftPanelX,
        m.leftPanelY,
        m.leftPanelW,
        m.leftPanelH,
        10
      );
      this.darkPanelBg.lineStyle(
        darkActive ? 2.5 : 1.5,
        darkActive ? FACTION_INFO.dark.primaryInt : 4925027,
        darkActive ? 1 : 0.75
      );
      this.darkPanelBg.strokeRoundedRect(
        m.leftPanelX,
        m.leftPanelY,
        m.leftPanelW,
        m.leftPanelH,
        10
      );
      const lightActive = !over && active === "light";
      const lightH = m.isPortrait ? m.rightPanelH : Math.round(m.rightPanelH * 0.64);
      this.lightPanelBg.clear();
      this.lightPanelBg.fillStyle(FACTION_INFO.light.panelBg, lightActive ? 0.92 : 0.72);
      this.lightPanelBg.fillRoundedRect(
        m.rightPanelX,
        m.rightPanelY,
        m.rightPanelW,
        lightH,
        10
      );
      this.lightPanelBg.lineStyle(
        lightActive ? 2.5 : 1.5,
        lightActive ? FACTION_INFO.light.primaryInt : 2050408,
        lightActive ? 1 : 0.75
      );
      this.lightPanelBg.strokeRoundedRect(
        m.rightPanelX,
        m.rightPanelY,
        m.rightPanelW,
        lightH,
        10
      );
      this.intelBg.clear();
      if (m.isPortrait) {
        const iy = m.rightPanelY + m.rightPanelH + 8;
        this.intelBg.fillStyle(594212, 0.86);
        this.intelBg.fillRoundedRect(m.rightPanelX, iy, m.rightPanelW, 36, 8);
        this.intelBg.lineStyle(1.5, 3033725, 0.85);
        this.intelBg.strokeRoundedRect(m.rightPanelX, iy, m.rightPanelW, 36, 8);
      } else {
        const intelY = m.rightPanelY + lightH + 12;
        const intelH = m.rightPanelH - lightH - 12;
        this.intelBg.fillStyle(594212, 0.86);
        this.intelBg.fillRoundedRect(m.rightPanelX, intelY, m.rightPanelW, intelH, 10);
        this.intelBg.lineStyle(1.5, 3033725, 0.85);
        this.intelBg.strokeRoundedRect(m.rightPanelX, intelY, m.rightPanelW, intelH, 10);
      }
    }
    drawBoard() {
      const m = this.metrics;
      const g = this.boardGfx;
      g.clear();
      const bezelPad = 18;
      const activeBorder = this.engine.status === "check" ? 16731501 : FACTION_INFO[this.engine.turn].primaryInt;
      g.fillStyle(329748, 0.94);
      g.fillRoundedRect(
        m.boardX - bezelPad,
        m.boardY - bezelPad,
        m.boardSize + bezelPad * 2,
        m.boardSize + bezelPad * 2,
        12
      );
      g.lineStyle(3, activeBorder, 0.9);
      g.strokeRoundedRect(
        m.boardX - bezelPad,
        m.boardY - bezelPad,
        m.boardSize + bezelPad * 2,
        m.boardSize + bezelPad * 2,
        12
      );
      g.lineStyle(1, 2769006, 0.85);
      g.strokeRect(m.boardX - 2, m.boardY - 2, m.boardSize + 4, m.boardSize + 4);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const isLightSq = (r + c) % 2 === 0;
          const x = m.boardX + c * m.tileSize;
          const y = m.boardY + r * m.tileSize;
          g.fillStyle(isLightSq ? 1713735 : 856614, 1);
          g.fillRect(x, y, m.tileSize, m.tileSize);
          g.lineStyle(1, isLightSq ? 2703731 : 1450048, 0.55);
          g.strokeRect(x + 1, y + 1, m.tileSize - 2, m.tileSize - 2);
        }
      }
    }
    drawHighlights() {
      const m = this.metrics;
      const g = this.highlightGfx;
      g.clear();
      const pulse = 0.55 + 0.45 * Math.sin(this.pulseTime * 5.2);
      if (this.engine.lastMove) {
        const lm = this.engine.lastMove;
        const col = FACTION_INFO[lm.piece.faction].accentInt;
        for (const sq of [lm.from, lm.to]) {
          g.fillStyle(col, 0.14);
          g.fillRect(
            m.boardX + sq.col * m.tileSize,
            m.boardY + sq.row * m.tileSize,
            m.tileSize,
            m.tileSize
          );
        }
      }
      if (this.engine.status === "check" || this.engine.status === "checkmate") {
        const kingPos = this.engine.findKing(this.engine.turn);
        if (kingPos) {
          const kx = m.boardX + kingPos.col * m.tileSize;
          const ky = m.boardY + kingPos.row * m.tileSize;
          g.fillStyle(16723541, 0.25 + 0.18 * pulse);
          g.fillRect(kx, ky, m.tileSize, m.tileSize);
          g.lineStyle(3, 16731501, 0.7 + 0.3 * pulse);
          g.strokeRect(kx + 2, ky + 2, m.tileSize - 4, m.tileSize - 4);
        }
      }
      if (this.selected) {
        const sx = m.boardX + this.selected.col * m.tileSize;
        const sy = m.boardY + this.selected.row * m.tileSize;
        const selCol = FACTION_INFO[this.engine.turn].primaryInt;
        g.fillStyle(selCol, 0.2);
        g.fillRect(sx, sy, m.tileSize, m.tileSize);
        g.lineStyle(3, selCol, 0.8 + 0.2 * pulse);
        g.strokeRect(sx + 2, sy + 2, m.tileSize - 4, m.tileSize - 4);
      }
      for (const move of this.legalMoves) {
        const tx = m.boardX + move.to.col * m.tileSize;
        const ty = m.boardY + move.to.row * m.tileSize;
        const cx = tx + m.tileSize / 2;
        const cy = ty + m.tileSize / 2;
        if (move.captured) {
          g.fillStyle(16723555, 0.2 + 0.12 * pulse);
          g.fillRect(tx + 2, ty + 2, m.tileSize - 4, m.tileSize - 4);
          g.lineStyle(3, 16727536, 0.75 + 0.25 * pulse);
          const br = Math.max(8, m.tileSize * 0.22);
          g.lineBetween(tx + 4, ty + 4, tx + 4 + br, ty + 4);
          g.lineBetween(tx + 4, ty + 4, tx + 4, ty + 4 + br);
          g.lineBetween(tx + m.tileSize - 4, ty + 4, tx + m.tileSize - 4 - br, ty + 4);
          g.lineBetween(tx + m.tileSize - 4, ty + 4, tx + m.tileSize - 4, ty + 4 + br);
          g.lineBetween(tx + 4, ty + m.tileSize - 4, tx + 4 + br, ty + m.tileSize - 4);
          g.lineBetween(tx + 4, ty + m.tileSize - 4, tx + 4, ty + m.tileSize - 4 - br);
          g.lineBetween(tx + m.tileSize - 4, ty + m.tileSize - 4, tx + m.tileSize - 4 - br, ty + m.tileSize - 4);
          g.lineBetween(tx + m.tileSize - 4, ty + m.tileSize - 4, tx + m.tileSize - 4, ty + m.tileSize - 4 - br);
        } else {
          const dotCol = FACTION_INFO[this.engine.turn].accentInt;
          g.lineStyle(2, dotCol, 0.55 + 0.3 * pulse);
          g.strokeCircle(cx, cy, m.tileSize * 0.22);
          g.fillStyle(dotCol, 0.75);
          g.fillCircle(cx, cy, m.tileSize * 0.11);
        }
      }
      if (this.cursorActive) {
        const cx = m.boardX + this.cursorPos.col * m.tileSize;
        const cy = m.boardY + this.cursorPos.row * m.tileSize;
        g.lineStyle(2.5, 16765286, 0.9);
        g.strokeRect(cx + 3, cy + 3, m.tileSize - 6, m.tileSize - 6);
      }
    }
    layoutTitleOverlay() {
      const { w, h } = this.metrics;
      this.titleDim.setSize(w, h);
      const cardW = Math.min(520, w - 32);
      const cardH = Math.min(420, h - 40);
      const cx = w / 2;
      const cy = h / 2;
      this.titleCardBg.clear();
      this.titleCardBg.fillStyle(461594, 0.94);
      this.titleCardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
      this.titleCardBg.lineStyle(3, 3733247, 0.95);
      this.titleCardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
      this.titleCardBg.lineStyle(1.5, 16727536, 0.7);
      this.titleCardBg.strokeRoundedRect(
        cx - cardW / 2 + 6,
        cy - cardH / 2 + 6,
        cardW - 12,
        cardH - 12,
        10
      );
      const compact = cardW < 380 || cardH < 380;
      this.titleHeading.setFontSize(compact ? "18px" : "28px").setPosition(cx, cy - cardH * 0.31);
      this.titleSub.setFontSize(compact ? "10px" : "13px").setPosition(cx, cy - cardH * 0.13);
      const iconScale = (compact ? 56 : 84) / 256;
      const spread = Math.min(110, cardW * 0.25);
      this.titleLightImg.setPosition(cx - spread, cy + cardH * 0.02).setScale(iconScale);
      this.titleDarkImg.setPosition(cx + spread, cy + cardH * 0.02).setScale(iconScale);
      this.titleVsText.setFontSize(compact ? "14px" : "18px").setPosition(cx, cy + cardH * 0.02);
      this.titleLightLabel.setPosition(cx - spread, cy + cardH * 0.17);
      this.titleDarkLabel.setPosition(cx + spread, cy + cardH * 0.17);
      this.titleHintText.setFontSize(compact ? "9px" : "11px").setPosition(cx, cy + cardH * 0.28);
      this.startBtn.container.setPosition(cx, cy + cardH * 0.4);
    }
    layoutVictoryOverlay() {
      const { w, h } = this.metrics;
      this.victoryDim.setSize(w, h);
      const cardW = Math.min(480, w - 32);
      const cardH = Math.min(360, h - 40);
      const cx = w / 2;
      const cy = h / 2;
      const borderCol = this.engine.winner ? FACTION_INFO[this.engine.winner].primaryInt : 16765286;
      this.victoryCardBg.clear();
      this.victoryCardBg.fillStyle(461594, 0.95);
      this.victoryCardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
      this.victoryCardBg.lineStyle(3, borderCol, 0.95);
      this.victoryCardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
      const compact = cardW < 360 || cardH < 340;
      this.victoryHeader.setFontSize(compact ? "17px" : "24px").setPosition(cx, cy - cardH * 0.32);
      this.victoryEmblem.setPosition(cx, cy - cardH * 0.05).setScale((compact ? 68 : 96) / 256);
      this.victorySub.setFontSize(compact ? "12px" : "16px").setPosition(cx, cy + cardH * 0.16);
      this.victoryStats.setFontSize(compact ? "10px" : "11px").setPosition(cx, cy + cardH * 0.27);
      this.playAgainBtn.container.setPosition(cx, cy + cardH * 0.4);
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1200))
        ]);
      } catch {
      }
    }
    const boardScene = new BoardScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#050712",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [boardScene]
    });
    if (game.canvas) {
      game.canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    window.game = {
      get state() {
        return boardScene.getStateSnapshot();
      },
      sim(seconds) {
        boardScene.simStep(seconds);
      },
      pause() {
        game.scene.pause("BoardScene");
      },
      resume() {
        game.scene.resume("BoardScene");
      },
      startMatch() {
        boardScene.startMatch();
      },
      tryMove(fromRow, fromCol, toRow, toCol) {
        return boardScene.tryMoveDirect(fromRow, fromCol, toRow, toCol);
      },
      selectSquare(row, col) {
        boardScene.selectSquareDirect(row, col);
      }
    };
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVU2QzZhYi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9hcmRTY2VuZS50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NoZXNzLnRzIiwgIi4uL3NyYy9wbGF0Zm9ybS50cyIsICIuLi9zcmMvdHlwZXMudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQm9hcmRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0JvYXJkU2NlbmUnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBvZmZsaW5lIEBmb250LWZhY2UgYXJjYWRlIGZvbnRzIHRvIGZpbmlzaCBsb2FkaW5nIGJlZm9yZSBkcmF3aW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgICAgXSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIHdpdGggZmFsbGJhY2sgbW9ub3NwYWNlIGlmIGZvbnRzIGNoZWNrIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBib2FyZFNjZW5lID0gbmV3IEJvYXJkU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNTA3MTInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6ICcxMDAlJyxcbiAgICAgIGhlaWdodDogJzEwMCUnLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2JvYXJkU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgaWYgKGdhbWUuY2FudmFzKSB7XG4gICAgZ2FtZS5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH1cblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyBzdGF0ZSAmIHRlc3QgaGFuZGxlIG9uIHdpbmRvdy5nYW1lXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBib2FyZFNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGJvYXJkU2NlbmUuc2ltU3RlcChzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnQm9hcmRTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0JvYXJkU2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0TWF0Y2goKSB7XG4gICAgICBib2FyZFNjZW5lLnN0YXJ0TWF0Y2goKTtcbiAgICB9LFxuICAgIHRyeU1vdmUoZnJvbVJvdzogbnVtYmVyLCBmcm9tQ29sOiBudW1iZXIsIHRvUm93OiBudW1iZXIsIHRvQ29sOiBudW1iZXIpIHtcbiAgICAgIHJldHVybiBib2FyZFNjZW5lLnRyeU1vdmVEaXJlY3QoZnJvbVJvdywgZnJvbUNvbCwgdG9Sb3csIHRvQ29sKTtcbiAgICB9LFxuICAgIHNlbGVjdFNxdWFyZShyb3c6IG51bWJlciwgY29sOiBudW1iZXIpIHtcbiAgICAgIGJvYXJkU2NlbmUuc2VsZWN0U3F1YXJlRGlyZWN0KHJvdywgY29sKTtcbiAgICB9LFxuICB9O1xufVxuXG5ib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgQ2hlc3NFbmdpbmUsIHNxdWFyZU5hbWUgfSBmcm9tICcuLi9jaGVzcyc7XG5pbXBvcnQgeyBsb2FkUHJlZnMsIHNhdmVQcmVmcyB9IGZyb20gJy4uL3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIENoZXNzTW92ZSxcbiAgRkFDVElPTl9JTkZPLFxuICBGYWN0aW9uLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUElFQ0VfQ0FUQUxPRyxcbiAgUGllY2UsXG4gIFNxdWFyZVBvcyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGllY2VWaXN1YWwge1xuICBwaWVjZTogUGllY2U7XG4gIHJvdzogbnVtYmVyO1xuICBjb2w6IG51bWJlcjtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYmFkZ2VCZzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgYmFkZ2VUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuaW50ZXJmYWNlIEJvYXJkTWV0cmljcyB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBpc1BvcnRyYWl0OiBib29sZWFuO1xuICBib2FyZFg6IG51bWJlcjtcbiAgYm9hcmRZOiBudW1iZXI7XG4gIGJvYXJkU2l6ZTogbnVtYmVyO1xuICB0aWxlU2l6ZTogbnVtYmVyO1xuICB0b3BCYXJIOiBudW1iZXI7XG4gIG1hcmdpbjogbnVtYmVyO1xuICBsZWZ0UGFuZWxYOiBudW1iZXI7XG4gIGxlZnRQYW5lbFk6IG51bWJlcjtcbiAgbGVmdFBhbmVsVzogbnVtYmVyO1xuICBsZWZ0UGFuZWxIOiBudW1iZXI7XG4gIHJpZ2h0UGFuZWxYOiBudW1iZXI7XG4gIHJpZ2h0UGFuZWxZOiBudW1iZXI7XG4gIHJpZ2h0UGFuZWxXOiBudW1iZXI7XG4gIHJpZ2h0UGFuZWxIOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCdXR0b25PYmoge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBhY2NlbnRDb2xvcjogbnVtYmVyO1xuICBmaWxsQ29sb3I6IG51bWJlcjtcbiAgaG92ZXJlZDogYm9vbGVhbjtcbiAgb25DbGljazogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEJvYXJkU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgZW5naW5lID0gbmV3IENoZXNzRW5naW5lKCk7XG4gIHByaXZhdGUgYXVkaW8hOiBBdWRpb0NvbnRyb2xsZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzZWxlY3RlZDogU3F1YXJlUG9zIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVnYWxNb3ZlczogQ2hlc3NNb3ZlW10gPSBbXTtcbiAgcHJpdmF0ZSBpc0FuaW1hdGluZ01vdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwdWxzZVRpbWUgPSAwO1xuXG4gIC8vIFNhdmVkIHN0YXRzICYgcHJlZnNcbiAgcHJpdmF0ZSBsaWdodFdpbnMgPSAwO1xuICBwcml2YXRlIGRhcmtXaW5zID0gMDtcbiAgcHJpdmF0ZSBtdXRlZCA9IGZhbHNlO1xuXG4gIC8vIE9wdGlvbmFsIGtleWJvYXJkIC8gZ2FtZXBhZCBjdXJzb3JcbiAgcHJpdmF0ZSBjdXJzb3JQb3M6IFNxdWFyZVBvcyA9IHsgcm93OiA2LCBjb2w6IDQgfTtcbiAgcHJpdmF0ZSBjdXJzb3JBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBncENvb2xkb3duID0gMDtcblxuICAvLyBWaXN1YWwgbGF5ZXJzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzY2FubGluZU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYm9hcmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGlnaGxpZ2h0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNvb3JkTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgcGllY2VWaXN1YWxzID0gbmV3IE1hcDxzdHJpbmcsIFBpZWNlVmlzdWFsPigpO1xuICBwcml2YXRlIGJvYXJkSGl0Wm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIC8vIEhVRCBlbGVtZW50c1xuICBwcml2YXRlIGh1ZFJvb3QhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHRvcEJhckJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRvcFRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHR1cm5CYW5uZXJCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0dXJuQmFubmVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIG11dGVCdG4hOiBCdXR0b25PYmo7XG4gIHByaXZhdGUgcmVzZXRCdG4hOiBCdXR0b25PYmo7XG5cbiAgLy8gRmFjdGlvbiBwYW5lbHNcbiAgcHJpdmF0ZSBkYXJrUGFuZWxCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkYXJrSWNvbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkYXJrVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZGFya1N0YXR1c1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBkYXJrV2luc1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBkYXJrQ2FwdHVyZWRDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuXG4gIHByaXZhdGUgbGlnaHRQYW5lbEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxpZ2h0SWNvbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsaWdodFRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxpZ2h0U3RhdHVzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxpZ2h0V2luc1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsaWdodENhcHR1cmVkQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcblxuICAvLyBTZWxlY3RlZCBwaWVjZSBpbnRlbCByZWFkb3V0XG4gIHByaXZhdGUgaW50ZWxCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBpbnRlbFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBpbnRlbE5hbWVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaW50ZWxSb2xlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGludGVsSGludFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBGbG9hdGluZyBldmVudCB0b2FzdCAoQ2hlY2shLCBDYXB0dXJlISwgUHJvbW90ZWQhKVxuICBwcml2YXRlIHRvYXN0Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0b2FzdEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRvYXN0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRvYXN0VHdlZW46IFBoYXNlci5Ud2VlbnMuVHdlZW4gfCBudWxsID0gbnVsbDtcblxuICAvLyBUaXRsZSBvdmVybGF5XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0aXRsZURpbSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgdGl0bGVDYXJkQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGl0bGVIZWFkaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGl0bGVTdWIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aXRsZUxpZ2h0SW1nITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRpdGxlRGFya0ltZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0aXRsZVZzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRpdGxlTGlnaHRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRpdGxlRGFya0xhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGl0bGVIaW50VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YXJ0QnRuITogQnV0dG9uT2JqO1xuXG4gIC8vIFZpY3RvcnkgLyBHYW1lb3ZlciBvdmVybGF5XG4gIHByaXZhdGUgdmljdG9yeU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHZpY3RvcnlEaW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHZpY3RvcnlDYXJkQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmljdG9yeUhlYWRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHZpY3RvcnlTdWIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB2aWN0b3J5RW1ibGVtITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHZpY3RvcnlTdGF0cyE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHBsYXlBZ2FpbkJ0biE6IEJ1dHRvbk9iajtcblxuICAvLyBQYXJ0aWNsZXNcbiAgcHJpdmF0ZSBzcGFya3M6IEFycmF5PHtcbiAgICB4OiBudW1iZXI7XG4gICAgeTogbnVtYmVyO1xuICAgIHZ4OiBudW1iZXI7XG4gICAgdnk6IG51bWJlcjtcbiAgICBsaWZlOiBudW1iZXI7XG4gICAgbWF4TGlmZTogbnVtYmVyO1xuICAgIGNvbG9yOiBudW1iZXI7XG4gICAgcmFkaXVzOiBudW1iZXI7XG4gIH0+ID0gW107XG5cbiAgcHJpdmF0ZSBtZXRyaWNzITogQm9hcmRNZXRyaWNzO1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdCb2FyZFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnNlbGVjdGVkID0gbnVsbDtcbiAgICB0aGlzLmxlZ2FsTW92ZXMgPSBbXTtcbiAgICB0aGlzLmlzQW5pbWF0aW5nTW92ZSA9IGZhbHNlO1xuICAgIHRoaXMucHVsc2VUaW1lID0gMDtcbiAgICB0aGlzLmN1cnNvckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuY3Vyc29yUG9zID0geyByb3c6IDYsIGNvbDogNCB9O1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5waWVjZVZpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLmNvb3JkTGFiZWxzID0gW107XG4gICAgdGhpcy5lbmdpbmUucmVzZXQoKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3liZXJfZ3JpZF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvY3liZXJfZ3JpZF9iZy5wbmcnKTtcblxuICAgIGNvbnN0IHJvbGVzID0gWydraW5nJywgJ3F1ZWVuJywgJ3Jvb2snLCAnYmlzaG9wJywgJ2tuaWdodCcsICdwYXduJ107XG4gICAgZm9yIChjb25zdCBzaWRlIG9mIFsnbGlnaHQnLCAnZGFyayddKSB7XG4gICAgICBmb3IgKGNvbnN0IHJvbGUgb2Ygcm9sZXMpIHtcbiAgICAgICAgY29uc3Qga2V5ID0gYCR7c2lkZX1fJHtyb2xlfWA7XG4gICAgICAgIHRoaXMubG9hZC5pbWFnZShrZXksIGBhc3NldHMvc3ByaXRlcy8ke2tleX0ucG5nYCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkLmF1ZGlvKCdiZ21fYXJjYWRlJywgJ2Fzc2V0cy9hdWRpby9iZ21fYXJjYWRlLm1wMycpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnc2Z4X3NlbGVjdCcsICdhc3NldHMvYXVkaW8vc2Z4X3NlbGVjdC53YXYnKTtcbiAgICB0aGlzLmxvYWQuYXVkaW8oJ3NmeF9tb3ZlJywgJ2Fzc2V0cy9hdWRpby9zZnhfbW92ZS53YXYnKTtcbiAgICB0aGlzLmxvYWQuYXVkaW8oJ3NmeF9jYXB0dXJlJywgJ2Fzc2V0cy9hdWRpby9zZnhfY2FwdHVyZS53YXYnKTtcbiAgICB0aGlzLmxvYWQuYXVkaW8oJ3NmeF9jaGVjaycsICdhc3NldHMvYXVkaW8vc2Z4X2NoZWNrLndhdicpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnc2Z4X3Byb21vdGUnLCAnYXNzZXRzL2F1ZGlvL3NmeF9wcm9tb3RlLndhdicpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnc2Z4X3ZpY3RvcnknLCAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnc2Z4X2ludmFsaWQnLCAnYXNzZXRzL2F1ZGlvL3NmeF9pbnZhbGlkLndhdicpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IEF1ZGlvQ29udHJvbGxlcih0aGlzLCB0aGlzLm11dGVkKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgcHJlZmVyZW5jZXMgd2l0aG91dCBibG9ja2luZyBib290XG4gICAgbG9hZFByZWZzKCkudGhlbigocHJlZnMpID0+IHtcbiAgICAgIHRoaXMubXV0ZWQgPSBwcmVmcy5tdXRlZDtcbiAgICAgIHRoaXMubGlnaHRXaW5zID0gcHJlZnMubGlnaHRXaW5zO1xuICAgICAgdGhpcy5kYXJrV2lucyA9IHByZWZzLmRhcmtXaW5zO1xuICAgICAgdGhpcy5hdWRpby5zZXRNdXRlZCh0aGlzLm11dGVkKTtcbiAgICAgIHRoaXMucmVmcmVzaE11dGVCdXR0b25MYWJlbCgpO1xuICAgICAgdGhpcy5yZWZyZXNoSHVkVGV4dCgpO1xuICAgIH0pO1xuXG4gICAgLy8gQmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjeWJlcl9ncmlkX2JnJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5zY2FubGluZU92ZXJsYXkgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gQm9hcmQgZ3JhcGhpY3MgJiBoaXQgem9uZVxuICAgIHRoaXMuYm9hcmRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEwKTtcbiAgICB0aGlzLmhpZ2hsaWdodEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDM1KTtcblxuICAgIHRoaXMuYm9hcmRIaXRab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKDAsIDAsIDEwMCwgMTAwKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDI1KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIHRoaXMuYm9hcmRIaXRab25lLm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc0FuaW1hdGluZ01vdmUpIHJldHVybjtcbiAgICAgIHRoaXMuY3Vyc29yQWN0aXZlID0gZmFsc2U7XG4gICAgICBjb25zdCBjb2wgPSBNYXRoLmZsb29yKChwb2ludGVyLnggLSB0aGlzLm1ldHJpY3MuYm9hcmRYKSAvIHRoaXMubWV0cmljcy50aWxlU2l6ZSk7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKChwb2ludGVyLnkgLSB0aGlzLm1ldHJpY3MuYm9hcmRZKSAvIHRoaXMubWV0cmljcy50aWxlU2l6ZSk7XG4gICAgICBpZiAocm93ID49IDAgJiYgcm93IDwgOCAmJiBjb2wgPj0gMCAmJiBjb2wgPCA4KSB7XG4gICAgICAgIHRoaXMuaGFuZGxlU3F1YXJlVGFwKHJvdywgY29sKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIENvb3JkaW5hdGUgbGFiZWxzICg4IGZpbGVzICsgOCByYW5rcylcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE2OyBpKyspIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW5Cb2xkLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjNmU4ZWM0JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMSk7XG4gICAgICB0aGlzLmNvb3JkTGFiZWxzLnB1c2godHh0KTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgSFVELCBvdmVybGF5cywgYW5kIGluaXRpYWwgcGllY2VzXG4gICAgdGhpcy5idWlsZEh1ZCgpO1xuICAgIHRoaXMuYnVpbGRUb2FzdCgpO1xuICAgIHRoaXMuYnVpbGRUaXRsZU92ZXJsYXkoKTtcbiAgICB0aGlzLmJ1aWxkVmljdG9yeU92ZXJsYXkoKTtcbiAgICB0aGlzLnJlYnVpbGRQaWVjZXNGcm9tQm9hcmQoKTtcbiAgICB0aGlzLnNldHVwS2V5Ym9hcmRJbnB1dCgpO1xuXG4gICAgLy8gTGF5b3V0IGZvciBjdXJyZW50IHZpZXdwb3J0ICYgcmVnaXN0ZXIgcmVzaXplIGhhbmRsZXJcbiAgICB0aGlzLmFwcGx5TGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuYXBwbHlMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZShQaGFzZXIuU2NlbmVzLkV2ZW50cy5TSFVURE9XTiwgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgdGhpcy5hdWRpby5kZXN0cm95KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlZnJlc2hIdWRUZXh0KCk7XG4gICAgdGhpcy5yZWZyZXNoSW50ZWxQYW5lbChudWxsKTtcbiAgICB0aGlzLnVwZGF0ZU92ZXJsYXlWaXNpYmlsaXR5KCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLnB1bHNlVGltZSArPSBkdDtcblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBpZiAodGhpcy5zcGFya3MubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgICAgcy5saWZlIC09IGR0O1xuICAgICAgICBpZiAocy5saWZlIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgICAgcy52eCAqPSAwLjk0O1xuICAgICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcy5saWZlIC8gcy5tYXhMaWZlKTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocy5jb2xvciwgYWxwaGEpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIHMucmFkaXVzICogYWxwaGEpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG4gICAgfVxuXG4gICAgLy8gUmVkcmF3IHB1bHNpbmcgYm9hcmQgaGlnaGxpZ2h0cyB3aGVuIHBsYXlpbmdcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5kcmF3SGlnaGxpZ2h0cygpO1xuICAgICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNpbVN0ZXAoc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAwLjAxNikpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy51cGRhdGUoMCwgMTYpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBhY3RpdmVLaW5nID0gdGhpcy5lbmdpbmUuZmluZEtpbmcodGhpcy5lbmdpbmUudHVybik7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTpcbiAgICAgICAgdGhpcy5lbmdpbmUuY2FwdHVyZWRCeS5saWdodC5sZW5ndGggKyB0aGlzLmVuZ2luZS5jYXB0dXJlZEJ5LmRhcmsubGVuZ3RoLFxuICAgICAgbGl2ZXM6IHRoaXMuZW5naW5lLmlzR2FtZU92ZXIoKSA/IDAgOiAxLFxuICAgICAgcGxheWVyOiBhY3RpdmVLaW5nXG4gICAgICAgID8geyByb3c6IGFjdGl2ZUtpbmcucm93LCBjb2w6IGFjdGl2ZUtpbmcuY29sLCBmYWN0aW9uOiB0aGlzLmVuZ2luZS50dXJuIH1cbiAgICAgICAgOiBudWxsLFxuICAgICAgdHVybjogdGhpcy5lbmdpbmUudHVybixcbiAgICAgIHN0YXR1czogdGhpcy5lbmdpbmUuc3RhdHVzLFxuICAgICAgd2lubmVyOiB0aGlzLmVuZ2luZS53aW5uZXIsXG4gICAgICBtb3ZlQ291bnQ6IHRoaXMuZW5naW5lLm1vdmVIaXN0b3J5Lmxlbmd0aCxcbiAgICAgIHNlbGVjdGVkOiB0aGlzLnNlbGVjdGVkID8geyAuLi50aGlzLnNlbGVjdGVkIH0gOiBudWxsLFxuICAgICAgbGVnYWxNb3ZlQ291bnQ6IHRoaXMubGVnYWxNb3Zlcy5sZW5ndGgsXG4gICAgICBsaWdodFdpbnM6IHRoaXMubGlnaHRXaW5zLFxuICAgICAgZGFya1dpbnM6IHRoaXMuZGFya1dpbnMsXG4gICAgICBtdXRlZDogdGhpcy5tdXRlZCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TWF0Y2goKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuZW5naW5lLnJlc2V0KCk7XG4gICAgdGhpcy5zZWxlY3RlZCA9IG51bGw7XG4gICAgdGhpcy5sZWdhbE1vdmVzID0gW107XG4gICAgdGhpcy5pc0FuaW1hdGluZ01vdmUgPSBmYWxzZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnJlYnVpbGRQaWVjZXNGcm9tQm9hcmQoKTtcbiAgICB0aGlzLnVwZGF0ZU92ZXJsYXlWaXNpYmlsaXR5KCk7XG4gICAgdGhpcy5kcmF3Qm9hcmQoKTtcbiAgICB0aGlzLmRyYXdIaWdobGlnaHRzKCk7XG4gICAgdGhpcy5yZWZyZXNoSHVkVGV4dCgpO1xuICAgIHRoaXMucmVmcmVzaENhcHR1cmVkVHJheXMoKTtcbiAgICB0aGlzLnJlZnJlc2hJbnRlbFBhbmVsKG51bGwpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X3NlbGVjdCcsIDAuNTUpO1xuICB9XG5cbiAgcHVibGljIHRyeU1vdmVEaXJlY3QoXG4gICAgZnJvbVJvdzogbnVtYmVyLFxuICAgIGZyb21Db2w6IG51bWJlcixcbiAgICB0b1JvdzogbnVtYmVyLFxuICAgIHRvQ29sOiBudW1iZXIsXG4gICk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgbW92ZSA9IHRoaXMuZW5naW5lLm1ha2VNb3ZlKGZyb21Sb3csIGZyb21Db2wsIHRvUm93LCB0b0NvbCk7XG4gICAgaWYgKCFtb3ZlKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5zZWxlY3RlZCA9IG51bGw7XG4gICAgdGhpcy5sZWdhbE1vdmVzID0gW107XG4gICAgdGhpcy5leGVjdXRlTW92ZVZpc3VhbHMobW92ZSwgdHJ1ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0U3F1YXJlRGlyZWN0KHJvdzogbnVtYmVyLCBjb2w6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5oYW5kbGVTcXVhcmVUYXAocm93LCBjb2wpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cEtleWJvYXJkSW5wdXQoKTogdm9pZCB7XG4gICAgY29uc3Qga2IgPSB0aGlzLmlucHV0LmtleWJvYXJkO1xuICAgIGlmICgha2IpIHJldHVybjtcblxuICAgIGtiLm9uKCdrZXlkb3duJywgKGV2ZW50OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZXZlbnQuY29kZSA9PT0gJ0VudGVyJyB8fCBldmVudC5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgICAgdGhpcy5zdGFydE1hdGNoKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGV2ZW50LmNvZGUgPT09ICdFbnRlcicgfHwgZXZlbnQuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICAgIHRoaXMuc3RhcnRNYXRjaCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuaXNBbmltYXRpbmdNb3ZlKSByZXR1cm47XG5cbiAgICAgIGlmIChldmVudC5jb2RlID09PSAnQXJyb3dVcCcgfHwgZXZlbnQuY29kZSA9PT0gJ0tleVcnKSB7XG4gICAgICAgIHRoaXMuY3Vyc29yQWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5jdXJzb3JQb3Mucm93ID0gKHRoaXMuY3Vyc29yUG9zLnJvdyArIDcpICUgODtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfc2VsZWN0JywgMC4yNSk7XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50LmNvZGUgPT09ICdBcnJvd0Rvd24nIHx8IGV2ZW50LmNvZGUgPT09ICdLZXlTJykge1xuICAgICAgICB0aGlzLmN1cnNvckFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHRoaXMuY3Vyc29yUG9zLnJvdyA9ICh0aGlzLmN1cnNvclBvcy5yb3cgKyAxKSAlIDg7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X3NlbGVjdCcsIDAuMjUpO1xuICAgICAgfSBlbHNlIGlmIChldmVudC5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBldmVudC5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgdGhpcy5jdXJzb3JBY3RpdmUgPSB0cnVlO1xuICAgICAgICB0aGlzLmN1cnNvclBvcy5jb2wgPSAodGhpcy5jdXJzb3JQb3MuY29sICsgNykgJSA4O1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NmeF9zZWxlY3QnLCAwLjI1KTtcbiAgICAgIH0gZWxzZSBpZiAoZXZlbnQuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2ZW50LmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICB0aGlzLmN1cnNvckFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHRoaXMuY3Vyc29yUG9zLmNvbCA9ICh0aGlzLmN1cnNvclBvcy5jb2wgKyAxKSAlIDg7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X3NlbGVjdCcsIDAuMjUpO1xuICAgICAgfSBlbHNlIGlmIChldmVudC5jb2RlID09PSAnRW50ZXInIHx8IGV2ZW50LmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgdGhpcy5jdXJzb3JBY3RpdmUgPSB0cnVlO1xuICAgICAgICB0aGlzLmhhbmRsZVNxdWFyZVRhcCh0aGlzLmN1cnNvclBvcy5yb3csIHRoaXMuY3Vyc29yUG9zLmNvbCk7XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50LmNvZGUgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWQgPSBudWxsO1xuICAgICAgICB0aGlzLmxlZ2FsTW92ZXMgPSBbXTtcbiAgICAgICAgdGhpcy5yZWZyZXNoSW50ZWxQYW5lbChudWxsKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdwQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmdwQ29vbGRvd24gLT0gZHQ7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IGF4WCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgYXhZID0gcGFkLmF4ZXNbMV0gPz8gMDtcbiAgICBsZXQgbW92ZWQgPSBmYWxzZTtcblxuICAgIGlmIChheFkgPCAtMC41IHx8IHBhZC5idXR0b25zWzEyXT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5jdXJzb3JQb3Mucm93ID0gKHRoaXMuY3Vyc29yUG9zLnJvdyArIDcpICUgODtcbiAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGF4WSA+IDAuNSB8fCBwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuY3Vyc29yUG9zLnJvdyA9ICh0aGlzLmN1cnNvclBvcy5yb3cgKyAxKSAlIDg7XG4gICAgICBtb3ZlZCA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChheFggPCAtMC41IHx8IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5jdXJzb3JQb3MuY29sID0gKHRoaXMuY3Vyc29yUG9zLmNvbCArIDcpICUgODtcbiAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGF4WCA+IDAuNSB8fCBwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuY3Vyc29yUG9zLmNvbCA9ICh0aGlzLmN1cnNvclBvcy5jb2wgKyAxKSAlIDg7XG4gICAgICBtb3ZlZCA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKG1vdmVkKSB7XG4gICAgICB0aGlzLmN1cnNvckFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLmdwQ29vbGRvd24gPSAwLjE4O1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfc2VsZWN0JywgMC4yNSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLmN1cnNvckFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLmdwQ29vbGRvd24gPSAwLjI0O1xuICAgICAgdGhpcy5oYW5kbGVTcXVhcmVUYXAodGhpcy5jdXJzb3JQb3Mucm93LCB0aGlzLmN1cnNvclBvcy5jb2wpO1xuICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuZ3BDb29sZG93biA9IDAuMjQ7XG4gICAgICB0aGlzLnNlbGVjdGVkID0gbnVsbDtcbiAgICAgIHRoaXMubGVnYWxNb3ZlcyA9IFtdO1xuICAgICAgdGhpcy5yZWZyZXNoSW50ZWxQYW5lbChudWxsKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNxdWFyZVRhcChyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGlja2VkUGllY2UgPSB0aGlzLmVuZ2luZS5nZXRQaWVjZShyb3csIGNvbCk7XG5cbiAgICAvLyAxLiBJZiBhIHBpZWNlIGlzIGFscmVhZHkgc2VsZWN0ZWQsIGNoZWNrIGlmIHRhcHBpbmcgYSBsZWdhbCBkZXN0aW5hdGlvblxuICAgIGlmICh0aGlzLnNlbGVjdGVkKSB7XG4gICAgICBjb25zdCB0YXJnZXRNb3ZlID0gdGhpcy5sZWdhbE1vdmVzLmZpbmQoXG4gICAgICAgIChtKSA9PiBtLnRvLnJvdyA9PT0gcm93ICYmIG0udG8uY29sID09PSBjb2wsXG4gICAgICApO1xuICAgICAgaWYgKHRhcmdldE1vdmUpIHtcbiAgICAgICAgY29uc3QgZXhlY3V0ZWQgPSB0aGlzLmVuZ2luZS5tYWtlTW92ZShcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkLnJvdyxcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkLmNvbCxcbiAgICAgICAgICByb3csXG4gICAgICAgICAgY29sLFxuICAgICAgICApO1xuICAgICAgICBpZiAoZXhlY3V0ZWQpIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkID0gbnVsbDtcbiAgICAgICAgICB0aGlzLmxlZ2FsTW92ZXMgPSBbXTtcbiAgICAgICAgICB0aGlzLmV4ZWN1dGVNb3ZlVmlzdWFscyhleGVjdXRlZCwgZmFsc2UpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDbGlja2luZyBzYW1lIHNxdWFyZSBkZXNlbGVjdHNcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkLnJvdyA9PT0gcm93ICYmIHRoaXMuc2VsZWN0ZWQuY29sID09PSBjb2wpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZCA9IG51bGw7XG4gICAgICAgIHRoaXMubGVnYWxNb3ZlcyA9IFtdO1xuICAgICAgICB0aGlzLnN5bmNQaWVjZVBvc2l0aW9ucyhmYWxzZSk7XG4gICAgICAgIHRoaXMucmVmcmVzaEludGVsUGFuZWwobnVsbCk7XG4gICAgICAgIHRoaXMuZHJhd0hpZ2hsaWdodHMoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIFNlbGVjdGluZyBvd24gZmFjdGlvbidzIHBpZWNlXG4gICAgaWYgKGNsaWNrZWRQaWVjZSAmJiBjbGlja2VkUGllY2UuZmFjdGlvbiA9PT0gdGhpcy5lbmdpbmUudHVybikge1xuICAgICAgdGhpcy5zZWxlY3RlZCA9IHsgcm93LCBjb2wgfTtcbiAgICAgIHRoaXMubGVnYWxNb3ZlcyA9IHRoaXMuZW5naW5lLmdldExlZ2FsTW92ZXMocm93LCBjb2wpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfc2VsZWN0JywgMC41KTtcbiAgICAgIHRoaXMuc3luY1BpZWNlUG9zaXRpb25zKGZhbHNlKTtcbiAgICAgIHRoaXMucmVmcmVzaEludGVsUGFuZWwoY2xpY2tlZFBpZWNlKTtcbiAgICAgIHRoaXMuZHJhd0hpZ2hsaWdodHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAzLiBUYXBwaW5nIGFuIGVuZW15IHBpZWNlIHdpdGhvdXQgYSB2YWxpZCBjYXB0dXJlIGp1c3QgaW5zcGVjdHMgaXRcbiAgICBpZiAoY2xpY2tlZFBpZWNlKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkID0gbnVsbDtcbiAgICAgIHRoaXMubGVnYWxNb3ZlcyA9IFtdO1xuICAgICAgdGhpcy5zeW5jUGllY2VQb3NpdGlvbnMoZmFsc2UpO1xuICAgICAgdGhpcy5yZWZyZXNoSW50ZWxQYW5lbChjbGlja2VkUGllY2UpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfaW52YWxpZCcsIDAuMzUpO1xuICAgICAgdGhpcy5kcmF3SGlnaGxpZ2h0cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDQuIEVtcHR5IG5vbi1sZWdhbCBzcXVhcmUgY2xlYXJzIHNlbGVjdGlvblxuICAgIGlmICh0aGlzLnNlbGVjdGVkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkID0gbnVsbDtcbiAgICAgIHRoaXMubGVnYWxNb3ZlcyA9IFtdO1xuICAgICAgdGhpcy5zeW5jUGllY2VQb3NpdGlvbnMoZmFsc2UpO1xuICAgICAgdGhpcy5yZWZyZXNoSW50ZWxQYW5lbChudWxsKTtcbiAgICAgIHRoaXMuZHJhd0hpZ2hsaWdodHMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV4ZWN1dGVNb3ZlVmlzdWFscyhtb3ZlOiBDaGVzc01vdmUsIGluc3RhbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB2aXN1YWwgPSB0aGlzLnBpZWNlVmlzdWFscy5nZXQobW92ZS5waWVjZS5pZCk7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMudGlsZUNlbnRlcihtb3ZlLnRvLnJvdywgbW92ZS50by5jb2wpO1xuXG4gICAgLy8gUmVtb3ZlIGNhcHR1cmVkIHBpZWNlIHZpc3VhbFxuICAgIGlmIChtb3ZlLmNhcHR1cmVkKSB7XG4gICAgICBjb25zdCBjYXBWaXMgPSB0aGlzLnBpZWNlVmlzdWFscy5nZXQobW92ZS5jYXB0dXJlZC5pZCk7XG4gICAgICBpZiAoY2FwVmlzKSB7XG4gICAgICAgIGNvbnN0IGNhcFBvcyA9IHRoaXMudGlsZUNlbnRlcihjYXBWaXMucm93LCBjYXBWaXMuY29sKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KFxuICAgICAgICAgIGNhcFBvcy54LFxuICAgICAgICAgIGNhcFBvcy55LFxuICAgICAgICAgIEZBQ1RJT05fSU5GT1ttb3ZlLnBpZWNlLmZhY3Rpb25dLnByaW1hcnlJbnQsXG4gICAgICAgICAgMjAsXG4gICAgICAgICk7XG4gICAgICAgIGNhcFZpcy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnBpZWNlVmlzdWFscy5kZWxldGUobW92ZS5jYXB0dXJlZC5pZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSGFuZGxlIGNhc3RsaW5nIHJvb2sgdmlzdWFsXG4gICAgaWYgKG1vdmUuaXNDYXN0bGUpIHtcbiAgICAgIGNvbnN0IHJhbmtSb3cgPSBtb3ZlLmZyb20ucm93O1xuICAgICAgY29uc3Qgcm9va1RvQ29sID0gbW92ZS5pc0Nhc3RsZSA9PT0gJ2tpbmdzaWRlJyA/IDUgOiAzO1xuICAgICAgY29uc3Qgcm9va1BpZWNlID0gdGhpcy5lbmdpbmUuZ2V0UGllY2UocmFua1Jvdywgcm9va1RvQ29sKTtcbiAgICAgIGlmIChyb29rUGllY2UpIHtcbiAgICAgICAgY29uc3Qgcm9va1ZpcyA9IHRoaXMucGllY2VWaXN1YWxzLmdldChyb29rUGllY2UuaWQpO1xuICAgICAgICBpZiAocm9va1Zpcykge1xuICAgICAgICAgIHJvb2tWaXMucm93ID0gcmFua1JvdztcbiAgICAgICAgICByb29rVmlzLmNvbCA9IHJvb2tUb0NvbDtcbiAgICAgICAgICBjb25zdCByRGVzdCA9IHRoaXMudGlsZUNlbnRlcihyYW5rUm93LCByb29rVG9Db2wpO1xuICAgICAgICAgIGlmIChpbnN0YW50KSB7XG4gICAgICAgICAgICByb29rVmlzLmNvbnRhaW5lci5zZXRQb3NpdGlvbihyRGVzdC54LCByRGVzdC55KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgICAgdGFyZ2V0czogcm9va1Zpcy5jb250YWluZXIsXG4gICAgICAgICAgICAgIHg6IHJEZXN0LngsXG4gICAgICAgICAgICAgIHk6IHJEZXN0LnksXG4gICAgICAgICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgICAgICAgIGVhc2U6ICdDdWJpYy5PdXQnLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgZmluYWxpemVNb3ZlID0gKCk6IHZvaWQgPT4ge1xuICAgICAgdGhpcy5pc0FuaW1hdGluZ01vdmUgPSBmYWxzZTtcbiAgICAgIGlmICh2aXN1YWwpIHtcbiAgICAgICAgdmlzdWFsLnJvdyA9IG1vdmUudG8ucm93O1xuICAgICAgICB2aXN1YWwuY29sID0gbW92ZS50by5jb2w7XG4gICAgICAgIHZpc3VhbC5jb250YWluZXIuc2V0UG9zaXRpb24oZGVzdC54LCBkZXN0LnkpO1xuICAgICAgICB2aXN1YWwuY29udGFpbmVyLnNldERlcHRoKDIwKTtcblxuICAgICAgICAvLyBQYXduIHByb21vdGlvbiB2aXN1YWwgc3dhcFxuICAgICAgICBpZiAobW92ZS5wcm9tb3Rpb24pIHtcbiAgICAgICAgICBjb25zdCBuZXdNZXRhID0gUElFQ0VfQ0FUQUxPR1ttb3ZlLnBpZWNlLmZhY3Rpb25dW21vdmUucHJvbW90aW9uXTtcbiAgICAgICAgICB2aXN1YWwucGllY2Uucm9sZSA9IG1vdmUucHJvbW90aW9uO1xuICAgICAgICAgIHZpc3VhbC5zcHJpdGUuc2V0VGV4dHVyZShuZXdNZXRhLnRleHR1cmVLZXkpO1xuICAgICAgICAgIHZpc3VhbC5iYWRnZVRleHQuc2V0VGV4dChuZXdNZXRhLmJhZGdlKTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZVBpZWNlU2NhbGUodmlzdWFsKTtcbiAgICAgICAgICB0aGlzLnNwYXduQnVyc3QoZGVzdC54LCBkZXN0LnksIDB4ZmZkMTY2LCAyNik7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVHJpZ2dlciBTRlgsIGp1aWNlLCBhbmQgc3RhdHVzIG1lc3NhZ2VzXG4gICAgICBpZiAodGhpcy5lbmdpbmUuaXNHYW1lT3ZlcigpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X3ZpY3RvcnknLCAwLjY1KTtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTYwLCAwLjAwNik7XG4gICAgICAgIGlmICh0aGlzLmVuZ2luZS53aW5uZXIgPT09ICdsaWdodCcpIHtcbiAgICAgICAgICB0aGlzLmxpZ2h0V2lucysrO1xuICAgICAgICAgIHNhdmVQcmVmcyh7XG4gICAgICAgICAgICBtdXRlZDogdGhpcy5tdXRlZCxcbiAgICAgICAgICAgIGxpZ2h0V2luczogdGhpcy5saWdodFdpbnMsXG4gICAgICAgICAgICBkYXJrV2luczogdGhpcy5kYXJrV2lucyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmVuZ2luZS53aW5uZXIgPT09ICdkYXJrJykge1xuICAgICAgICAgIHRoaXMuZGFya1dpbnMrKztcbiAgICAgICAgICBzYXZlUHJlZnMoe1xuICAgICAgICAgICAgbXV0ZWQ6IHRoaXMubXV0ZWQsXG4gICAgICAgICAgICBsaWdodFdpbnM6IHRoaXMubGlnaHRXaW5zLFxuICAgICAgICAgICAgZGFya1dpbnM6IHRoaXMuZGFya1dpbnMsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLnJlZnJlc2hWaWN0b3J5T3ZlcmxheSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU92ZXJsYXlWaXNpYmlsaXR5KCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZW5naW5lLnN0YXR1cyA9PT0gJ2NoZWNrJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NmeF9jaGVjaycsIDAuNik7XG4gICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDExMCwgMC4wMDQpO1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnQ0hFQ0shJywgJyNmZjRkNmQnKTtcbiAgICAgIH0gZWxzZSBpZiAobW92ZS5wcm9tb3Rpb24pIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfcHJvbW90ZScsIDAuNik7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdQUk9NT1RFRCBUTyBRVUVFTiEnLCAnI2ZmZDE2NicpO1xuICAgICAgfSBlbHNlIGlmIChtb3ZlLmNhcHR1cmVkKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X2NhcHR1cmUnLCAwLjU4KTtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoOTAsIDAuMDAzKTtcbiAgICAgICAgY29uc3QgY2FwTWV0YSA9IFBJRUNFX0NBVEFMT0dbbW92ZS5jYXB0dXJlZC5mYWN0aW9uXVttb3ZlLmNhcHR1cmVkLnJvbGVdO1xuICAgICAgICB0aGlzLnNob3dUb2FzdChgQ0FQVFVSRUQgJHtjYXBNZXRhLnNlcnBlbnROYW1lLnRvVXBwZXJDYXNlKCl9IWAsIEZBQ1RJT05fSU5GT1ttb3ZlLnBpZWNlLmZhY3Rpb25dLnByaW1hcnlIZXgpO1xuICAgICAgfSBlbHNlIGlmIChtb3ZlLmlzQ2FzdGxlKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X21vdmUnLCAwLjU1KTtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0NBU1RMRSEnLCBGQUNUSU9OX0lORk9bbW92ZS5waWVjZS5mYWN0aW9uXS5wcmltYXJ5SGV4KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X21vdmUnLCAwLjUyKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5kcmF3Qm9hcmQoKTtcbiAgICAgIHRoaXMuZHJhd0hpZ2hsaWdodHMoKTtcbiAgICAgIHRoaXMucmVmcmVzaEh1ZFRleHQoKTtcbiAgICAgIHRoaXMucmVmcmVzaENhcHR1cmVkVHJheXMoKTtcbiAgICAgIGNvbnN0IG1vdmVkUGllY2UgPSB0aGlzLmVuZ2luZS5nZXRQaWVjZShtb3ZlLnRvLnJvdywgbW92ZS50by5jb2wpO1xuICAgICAgdGhpcy5yZWZyZXNoSW50ZWxQYW5lbChtb3ZlZFBpZWNlKTtcbiAgICB9O1xuXG4gICAgaWYgKHZpc3VhbCAmJiAhaW5zdGFudCkge1xuICAgICAgdGhpcy5pc0FuaW1hdGluZ01vdmUgPSB0cnVlO1xuICAgICAgdmlzdWFsLmNvbnRhaW5lci5zZXREZXB0aCgzMCk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB2aXN1YWwuY29udGFpbmVyLFxuICAgICAgICB4OiBkZXN0LngsXG4gICAgICAgIHk6IGRlc3QueSxcbiAgICAgICAgZHVyYXRpb246IDE4MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLk91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6IGZpbmFsaXplTW92ZSxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBmaW5hbGl6ZU1vdmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNzA7XG4gICAgICBjb25zdCBtYXhMaWZlID0gMC4yOCArIE1hdGgucmFuZG9tKCkgKiAwLjI4O1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogbWF4TGlmZSxcbiAgICAgICAgbWF4TGlmZSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHJhZGl1czogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFBpZWNlc0Zyb21Cb2FyZCgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnBpZWNlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgdmlzLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMucGllY2VWaXN1YWxzLmNsZWFyKCk7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IDg7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCA4OyBjKyspIHtcbiAgICAgICAgY29uc3QgcGllY2UgPSB0aGlzLmVuZ2luZS5nZXRQaWVjZShyLCBjKTtcbiAgICAgICAgaWYgKCFwaWVjZSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IG1ldGEgPSBQSUVDRV9DQVRBTE9HW3BpZWNlLmZhY3Rpb25dW3BpZWNlLnJvbGVdO1xuICAgICAgICBjb25zdCBmSW5mbyA9IEZBQ1RJT05fSU5GT1twaWVjZS5mYWN0aW9uXTtcblxuICAgICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMjApO1xuICAgICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBtZXRhLnRleHR1cmVLZXkpLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICAgIGNvbnN0IGJhZGdlQmcgPSB0aGlzLmFkZFxuICAgICAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTgsIDE2LCBmSW5mby5iYWRnZUJnLCAwLjkyKVxuICAgICAgICAgIC5zZXRTdHJva2VTdHlsZSgxLjUsIGZJbmZvLnByaW1hcnlJbnQsIDAuOTUpO1xuICAgICAgICBjb25zdCBiYWRnZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KDAsIDAsIG1ldGEuYmFkZ2UsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTaWxrc2NyZWVuQm9sZCwgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICBjb2xvcjogZkluZm8ucHJpbWFyeUhleCxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgICBjb250YWluZXIuYWRkKFtzcHJpdGUsIGJhZGdlQmcsIGJhZGdlVGV4dF0pO1xuXG4gICAgICAgIHRoaXMucGllY2VWaXN1YWxzLnNldChwaWVjZS5pZCwge1xuICAgICAgICAgIHBpZWNlLFxuICAgICAgICAgIHJvdzogcixcbiAgICAgICAgICBjb2w6IGMsXG4gICAgICAgICAgY29udGFpbmVyLFxuICAgICAgICAgIHNwcml0ZSxcbiAgICAgICAgICBiYWRnZUJnLFxuICAgICAgICAgIGJhZGdlVGV4dCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubWV0cmljcykge1xuICAgICAgdGhpcy5zeW5jUGllY2VQb3NpdGlvbnModHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQaWVjZVNjYWxlKHZpczogUGllY2VWaXN1YWwpOiB2b2lkIHtcbiAgICBjb25zdCB0cyA9IHRoaXMubWV0cmljcy50aWxlU2l6ZTtcbiAgICBjb25zdCBoZWlnaHRGYWN0b3IgPSB2aXMucGllY2Uucm9sZSA9PT0gJ1AnID8gMC43OCA6IDAuODg7XG4gICAgY29uc3Qgc2NhbGUgPSAodHMgKiBoZWlnaHRGYWN0b3IpIC8gMjU2O1xuICAgIHZpcy5zcHJpdGUuc2V0U2NhbGUoc2NhbGUpO1xuXG4gICAgY29uc3QgYmFkZ2VXID0gTWF0aC5tYXgoMTUsIE1hdGgucm91bmQodHMgKiAwLjI2KSk7XG4gICAgY29uc3QgYmFkZ2VIID0gTWF0aC5tYXgoMTQsIE1hdGgucm91bmQodHMgKiAwLjI0KSk7XG4gICAgY29uc3QgYnggPSB0cyAqIDAuMzQ7XG4gICAgY29uc3QgYnkgPSB0cyAqIDAuMzQ7XG4gICAgdmlzLmJhZGdlQmcuc2V0U2l6ZShiYWRnZVcsIGJhZGdlSCk7XG4gICAgdmlzLmJhZGdlQmcuc2V0UG9zaXRpb24oYngsIGJ5KTtcbiAgICB2aXMuYmFkZ2VUZXh0LnNldEZvbnRTaXplKGAke01hdGgubWF4KDksIE1hdGgucm91bmQodHMgKiAwLjE3KSl9cHhgKTtcbiAgICB2aXMuYmFkZ2VUZXh0LnNldFBvc2l0aW9uKGJ4LCBieSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNQaWVjZVBvc2l0aW9ucyh1cGRhdGVTY2FsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMucGllY2VWaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnRpbGVDZW50ZXIodmlzLnJvdywgdmlzLmNvbCk7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID1cbiAgICAgICAgdGhpcy5zZWxlY3RlZCAmJlxuICAgICAgICB0aGlzLnNlbGVjdGVkLnJvdyA9PT0gdmlzLnJvdyAmJlxuICAgICAgICB0aGlzLnNlbGVjdGVkLmNvbCA9PT0gdmlzLmNvbDtcbiAgICAgIHZpcy5jb250YWluZXIuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55IC0gKGlzU2VsZWN0ZWQgPyA0IDogMCkpO1xuICAgICAgaWYgKHVwZGF0ZVNjYWxlKSB7XG4gICAgICAgIHRoaXMudXBkYXRlUGllY2VTY2FsZSh2aXMpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdGlsZUNlbnRlcihyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLm1ldHJpY3MuYm9hcmRYICsgKGNvbCArIDAuNSkgKiB0aGlzLm1ldHJpY3MudGlsZVNpemUsXG4gICAgICB5OiB0aGlzLm1ldHJpY3MuYm9hcmRZICsgKHJvdyArIDAuNSkgKiB0aGlzLm1ldHJpY3MudGlsZVNpemUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQnV0dG9uKFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGhlaWdodDogbnVtYmVyLFxuICAgIGFjY2VudENvbG9yOiBudW1iZXIsXG4gICAgZmlsbENvbG9yOiBudW1iZXIsXG4gICAgZm9udFNpemU6IHN0cmluZyxcbiAgICBvbkNsaWNrOiAoKSA9PiB2b2lkLFxuICAgIGRlcHRoID0gNDUsXG4gICk6IEJ1dHRvbk9iaiB7XG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKGRlcHRoKTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbkJvbGQsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgIC56b25lKDAsIDAsIHdpZHRoLCBoZWlnaHQpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICBjb250YWluZXIuYWRkKFtiZywgbGFiZWwsIGhpdFpvbmVdKTtcblxuICAgIGNvbnN0IGJ0bjogQnV0dG9uT2JqID0ge1xuICAgICAgY29udGFpbmVyLFxuICAgICAgYmcsXG4gICAgICBsYWJlbCxcbiAgICAgIGhpdFpvbmUsXG4gICAgICB3aWR0aCxcbiAgICAgIGhlaWdodCxcbiAgICAgIGFjY2VudENvbG9yLFxuICAgICAgZmlsbENvbG9yLFxuICAgICAgaG92ZXJlZDogZmFsc2UsXG4gICAgICBvbkNsaWNrLFxuICAgIH07XG5cbiAgICB0aGlzLnJlZHJhd0J1dHRvbihidG4pO1xuXG4gICAgaGl0Wm9uZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICBidG4uaG92ZXJlZCA9IHRydWU7XG4gICAgICB0aGlzLnJlZHJhd0J1dHRvbihidG4pO1xuICAgIH0pO1xuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICBidG4uaG92ZXJlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5yZWRyYXdCdXR0b24oYnRuKTtcbiAgICB9KTtcbiAgICBoaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGJ0bi5vbkNsaWNrKCk7XG4gICAgfSk7XG5cbiAgICByZXR1cm4gYnRuO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdCdXR0b24oYnRuOiBCdXR0b25PYmopOiB2b2lkIHtcbiAgICBjb25zdCB7IGJnLCB3aWR0aDogdywgaGVpZ2h0OiBoLCBhY2NlbnRDb2xvciwgZmlsbENvbG9yLCBob3ZlcmVkIH0gPSBidG47XG4gICAgYmcuY2xlYXIoKTtcbiAgICBiZy5maWxsU3R5bGUoZmlsbENvbG9yLCBob3ZlcmVkID8gMC45NiA6IDAuODYpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgNik7XG4gICAgYmcubGluZVN0eWxlKGhvdmVyZWQgPyAyLjUgOiAyLCBhY2NlbnRDb2xvciwgaG92ZXJlZCA/IDEgOiAwLjg1KTtcbiAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgNik7XG4gICAgYnRuLmhpdFpvbmUuc2V0U2l6ZSh3LCBoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5odWRSb290ID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDQwKTtcbiAgICB0aGlzLnRvcEJhckJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnRvcFRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0VSUEVOVCBDSEVDS01BVEUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdQcmVzc1N0YXJ0MlAsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4ZjZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwOTBkMjAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgdGhpcy50dXJuQmFubmVyQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMudHVybkJhbm5lclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW5Cb2xkLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMuY3JlYXRlQnV0dG9uKFxuICAgICAgJ1NGWDogT04nLFxuICAgICAgODQsXG4gICAgICAzMCxcbiAgICAgIDB4MzhmNmZmLFxuICAgICAgMHgwZDFiMzYsXG4gICAgICAnMTJweCcsXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMubXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgc2F2ZVByZWZzKHtcbiAgICAgICAgICBtdXRlZDogdGhpcy5tdXRlZCxcbiAgICAgICAgICBsaWdodFdpbnM6IHRoaXMubGlnaHRXaW5zLFxuICAgICAgICAgIGRhcmtXaW5zOiB0aGlzLmRhcmtXaW5zLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5yZWZyZXNoTXV0ZUJ1dHRvbkxhYmVsKCk7XG4gICAgICAgIGlmICghdGhpcy5tdXRlZCkgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfc2VsZWN0JywgMC40NSk7XG4gICAgICB9LFxuICAgICAgNDUsXG4gICAgKTtcblxuICAgIHRoaXMucmVzZXRCdG4gPSB0aGlzLmNyZWF0ZUJ1dHRvbihcbiAgICAgICdSRVNFVCcsXG4gICAgICA3NCxcbiAgICAgIDMwLFxuICAgICAgMHhmZjNkZjAsXG4gICAgICAweDIyMGQzNixcbiAgICAgICcxMnB4JyxcbiAgICAgICgpID0+IHtcbiAgICAgICAgdGhpcy5zdGFydE1hdGNoKCk7XG4gICAgICB9LFxuICAgICAgNDUsXG4gICAgKTtcblxuICAgIC8vIERhcmsgRmFjdGlvbiBQYW5lbCAoTmVvbiBWZW5vbSlcbiAgICB0aGlzLmRhcmtQYW5lbEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmRhcmtJY29uID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Rhcmtfa2luZycpLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuZGFya1RpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTkVPTiBWRU5PTScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW5Cb2xkLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogRkFDVElPTl9JTkZPLmRhcmsucHJpbWFyeUhleCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgdGhpcy5kYXJrU3RhdHVzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnV0FJVElORycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW4sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2I0OWNjOScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMuZGFya1dpbnNUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdXSU5TOiAwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6IEZBQ1RJT05fSU5GTy5kYXJrLmFjY2VudEhleCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgdGhpcy5kYXJrQ2FwdHVyZWRDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG5cbiAgICAvLyBMaWdodCBGYWN0aW9uIFBhbmVsIChDeWJlciBDb25zdHJpY3RvcilcbiAgICB0aGlzLmxpZ2h0UGFuZWxCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5saWdodEljb24gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGlnaHRfa2luZycpLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMubGlnaHRUaXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0NZQkVSIENPTlNUUklDVE9SJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbkJvbGQsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiBGQUNUSU9OX0lORk8ubGlnaHQucHJpbWFyeUhleCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgdGhpcy5saWdodFN0YXR1c1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1lPVVIgVFVSTicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW4sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2E4ZTlmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMubGlnaHRXaW5zVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnV0lOUzogMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW4sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiBGQUNUSU9OX0lORk8ubGlnaHQuYWNjZW50SGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLmxpZ2h0Q2FwdHVyZWRDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG5cbiAgICAvLyBQaWVjZSBJbnRlbCBQYW5lbFxuICAgIHRoaXMuaW50ZWxCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5pbnRlbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsaWdodF9raW5nJykuc2V0T3JpZ2luKDAuNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5pbnRlbE5hbWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTRUxFQ1QgQSBTRVJQRU5UJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbkJvbGQsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2Q2ZTZmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMuaW50ZWxSb2xlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMlAgTE9DQUwgQ0hFU1MnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTaWxrc2NyZWVuLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyM4OGE4ZDgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLmludGVsSGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1RhcCBhIHBpZWNlIHRvIHNlZSBtb3ZlcycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW4sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgIGNvbG9yOiAnIzdhOTRiZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgdGhpcy5odWRSb290LmFkZChbXG4gICAgICB0aGlzLnRvcEJhckJnLFxuICAgICAgdGhpcy50b3BUaXRsZVRleHQsXG4gICAgICB0aGlzLnR1cm5CYW5uZXJCZyxcbiAgICAgIHRoaXMudHVybkJhbm5lclRleHQsXG4gICAgICB0aGlzLmRhcmtQYW5lbEJnLFxuICAgICAgdGhpcy5kYXJrSWNvbixcbiAgICAgIHRoaXMuZGFya1RpdGxlVGV4dCxcbiAgICAgIHRoaXMuZGFya1N0YXR1c1RleHQsXG4gICAgICB0aGlzLmRhcmtXaW5zVGV4dCxcbiAgICAgIHRoaXMuZGFya0NhcHR1cmVkQ29udGFpbmVyLFxuICAgICAgdGhpcy5saWdodFBhbmVsQmcsXG4gICAgICB0aGlzLmxpZ2h0SWNvbixcbiAgICAgIHRoaXMubGlnaHRUaXRsZVRleHQsXG4gICAgICB0aGlzLmxpZ2h0U3RhdHVzVGV4dCxcbiAgICAgIHRoaXMubGlnaHRXaW5zVGV4dCxcbiAgICAgIHRoaXMubGlnaHRDYXB0dXJlZENvbnRhaW5lcixcbiAgICAgIHRoaXMuaW50ZWxCZyxcbiAgICAgIHRoaXMuaW50ZWxTcHJpdGUsXG4gICAgICB0aGlzLmludGVsTmFtZVRleHQsXG4gICAgICB0aGlzLmludGVsUm9sZVRleHQsXG4gICAgICB0aGlzLmludGVsSGludFRleHQsXG4gICAgXSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVG9hc3QoKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg1NSkuc2V0QWxwaGEoMCk7XG4gICAgdGhpcy50b2FzdEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnRvYXN0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnUHJlc3NTdGFydDJQLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICBzdHJva2U6ICcjMDYwODE0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLnRvYXN0Q29udGFpbmVyLmFkZChbdGhpcy50b2FzdEJnLCB0aGlzLnRvYXN0VGV4dF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBjb2xvckhleDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUd2Vlbikge1xuICAgICAgdGhpcy50b2FzdFR3ZWVuLnN0b3AoKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRleHQuc2V0VGV4dChtZXNzYWdlKTtcbiAgICB0aGlzLnRvYXN0VGV4dC5zZXRDb2xvcihjb2xvckhleCk7XG4gICAgY29uc3QgcGFkWCA9IDI0O1xuICAgIGNvbnN0IHBhZFkgPSAxMjtcbiAgICBjb25zdCB0dyA9IHRoaXMudG9hc3RUZXh0LndpZHRoICsgcGFkWCAqIDI7XG4gICAgY29uc3QgdGggPSB0aGlzLnRvYXN0VGV4dC5oZWlnaHQgKyBwYWRZICogMjtcblxuICAgIHRoaXMudG9hc3RCZy5jbGVhcigpO1xuICAgIHRoaXMudG9hc3RCZy5maWxsU3R5bGUoMHgwNzBiMWEsIDAuOTIpO1xuICAgIHRoaXMudG9hc3RCZy5maWxsUm91bmRlZFJlY3QoLXR3IC8gMiwgLXRoIC8gMiwgdHcsIHRoLCA4KTtcbiAgICB0aGlzLnRvYXN0QmcubGluZVN0eWxlKDIsIFBoYXNlci5EaXNwbGF5LkNvbG9yLkhleFN0cmluZ1RvQ29sb3IoY29sb3JIZXgpLmNvbG9yLCAwLjk1KTtcbiAgICB0aGlzLnRvYXN0Qmcuc3Ryb2tlUm91bmRlZFJlY3QoLXR3IC8gMiwgLXRoIC8gMiwgdHcsIHRoLCA4KTtcblxuICAgIGNvbnN0IGN4ID0gdGhpcy5tZXRyaWNzLmJvYXJkWCArIHRoaXMubWV0cmljcy5ib2FyZFNpemUgLyAyO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5tZXRyaWNzLmJvYXJkWSArIHRoaXMubWV0cmljcy5ib2FyZFNpemUgKiAwLjQ1O1xuICAgIHRoaXMudG9hc3RDb250YWluZXIuc2V0UG9zaXRpb24oY3gsIGN5KTtcbiAgICB0aGlzLnRvYXN0Q29udGFpbmVyLnNldEFscGhhKDEpO1xuICAgIHRoaXMudG9hc3RDb250YWluZXIuc2V0U2NhbGUoMC45Mik7XG5cbiAgICB0aGlzLnRvYXN0VHdlZW4gPSB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy50b2FzdENvbnRhaW5lcixcbiAgICAgIHNjYWxlWDogMSxcbiAgICAgIHNjYWxlWTogMSxcbiAgICAgIHk6IGN5IC0gMTYsXG4gICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgZWFzZTogJ0JhY2suT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy50b2FzdFR3ZWVuID0gdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiB0aGlzLnRvYXN0Q29udGFpbmVyLFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIGRlbGF5OiA5NTAsXG4gICAgICAgICAgZHVyYXRpb246IDMyMCxcbiAgICAgICAgICBlYXNlOiAnU2luZS5JbicsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUaXRsZU92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoODApO1xuICAgIHRoaXMudGl0bGVEaW0gPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIDB4MDQwNjEwLCAwLjcyKS5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy50aXRsZUNhcmRCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLnRpdGxlSGVhZGluZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0VSUEVOVFxcbkNIRUNLTUFURScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ByZXNzU3RhcnQyUCwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICczMHB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhmNmZmJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBsaW5lU3BhY2luZzogMTAsXG4gICAgICAgIHN0cm9rZTogJyNmZjNkZjAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy50aXRsZVN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMi1QTEFZRVIgTkVPTiBTRVJQRU5UIENIRVNTJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbkJvbGQsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDE2NicsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnRpdGxlTGlnaHRJbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGlnaHRfa2luZycpLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMudGl0bGVEYXJrSW1nID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Rhcmtfa2luZycpLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy50aXRsZVZzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVlMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdQcmVzc1N0YXJ0MlAsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyNmZjNkZjAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy50aXRsZUxpZ2h0TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0NZQkVSXFxuQ09OU1RSSUNUT1InLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTaWxrc2NyZWVuQm9sZCwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhmNmZmJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMudGl0bGVEYXJrTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ05FT05cXG5WRU5PTScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NpbGtzY3JlZW5Cb2xkLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyNmZjNkZjAnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy50aXRsZUhpbnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdMT0NBTCAyLVBMQVlFUiBcdTIwMjIgUEFTUyAmIFBMQVkgXHUyMDIyIE5PIEFJJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjOWRiOGUwJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuc3RhcnRCdG4gPSB0aGlzLmNyZWF0ZUJ1dHRvbihcbiAgICAgICdQTEFZIE1BVENIJyxcbiAgICAgIDIxMCxcbiAgICAgIDQ4LFxuICAgICAgMHgyYmZmODgsXG4gICAgICAweDBjMjgyNCxcbiAgICAgICcxNnB4JyxcbiAgICAgICgpID0+IHRoaXMuc3RhcnRNYXRjaCgpLFxuICAgICAgODUsXG4gICAgKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZChbXG4gICAgICB0aGlzLnRpdGxlRGltLFxuICAgICAgdGhpcy50aXRsZUNhcmRCZyxcbiAgICAgIHRoaXMudGl0bGVIZWFkaW5nLFxuICAgICAgdGhpcy50aXRsZVN1YixcbiAgICAgIHRoaXMudGl0bGVMaWdodEltZyxcbiAgICAgIHRoaXMudGl0bGVEYXJrSW1nLFxuICAgICAgdGhpcy50aXRsZVZzVGV4dCxcbiAgICAgIHRoaXMudGl0bGVMaWdodExhYmVsLFxuICAgICAgdGhpcy50aXRsZURhcmtMYWJlbCxcbiAgICAgIHRoaXMudGl0bGVIaW50VGV4dCxcbiAgICAgIHRoaXMuc3RhcnRCdG4uY29udGFpbmVyLFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFZpY3RvcnlPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMudmljdG9yeU92ZXJsYXkgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoOTApO1xuICAgIHRoaXMudmljdG9yeURpbSA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCAxMDAsIDEwMCwgMHgwNDA2MTAsIDAuNzgpLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLnZpY3RvcnlDYXJkQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgdGhpcy52aWN0b3J5SGVhZGVyID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdDSEVDS01BVEUhJywge1xuICAgICAgICBmb250RmFtaWx5OiAnUHJlc3NTdGFydDJQLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzI2cHgnLFxuICAgICAgICBjb2xvcjogJyNmZmQxNjYnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIHN0cm9rZTogJyMwOTBkMjAnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy52aWN0b3J5RW1ibGVtID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xpZ2h0X2tpbmcnKS5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMudmljdG9yeVN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ1lCRVIgQ09OU1RSSUNUT1IgV0lOUyEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTaWxrc2NyZWVuQm9sZCwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhmNmZmJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMudmljdG9yeVN0YXRzID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTaWxrc2NyZWVuLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNjMmQ4ZjgnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIGxpbmVTcGFjaW5nOiA2LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMucGxheUFnYWluQnRuID0gdGhpcy5jcmVhdGVCdXR0b24oXG4gICAgICAnUExBWSBBR0FJTicsXG4gICAgICAyMTAsXG4gICAgICA0NixcbiAgICAgIDB4MzhmNmZmLFxuICAgICAgMHgwYzIyMzgsXG4gICAgICAnMTZweCcsXG4gICAgICAoKSA9PiB0aGlzLnN0YXJ0TWF0Y2goKSxcbiAgICAgIDk1LFxuICAgICk7XG5cbiAgICB0aGlzLnZpY3RvcnlPdmVybGF5LmFkZChbXG4gICAgICB0aGlzLnZpY3RvcnlEaW0sXG4gICAgICB0aGlzLnZpY3RvcnlDYXJkQmcsXG4gICAgICB0aGlzLnZpY3RvcnlIZWFkZXIsXG4gICAgICB0aGlzLnZpY3RvcnlFbWJsZW0sXG4gICAgICB0aGlzLnZpY3RvcnlTdWIsXG4gICAgICB0aGlzLnZpY3RvcnlTdGF0cyxcbiAgICAgIHRoaXMucGxheUFnYWluQnRuLmNvbnRhaW5lcixcbiAgICBdKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlT3ZlcmxheVZpc2liaWxpdHkoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuc2V0VmlzaWJsZSh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy52aWN0b3J5T3ZlcmxheS5zZXRWaXNpYmxlKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFZpY3RvcnlPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IHdpbm5lciA9IHRoaXMuZW5naW5lLndpbm5lcjtcbiAgICBjb25zdCBpc1N0YWxlbWF0ZSA9IHRoaXMuZW5naW5lLnN0YXR1cyA9PT0gJ3N0YWxlbWF0ZScgfHwgIXdpbm5lcjtcblxuICAgIGlmIChpc1N0YWxlbWF0ZSkge1xuICAgICAgdGhpcy52aWN0b3J5SGVhZGVyLnNldFRleHQoJ1NUQUxFTUFURScpO1xuICAgICAgdGhpcy52aWN0b3J5SGVhZGVyLnNldENvbG9yKCcjZmZkMTY2Jyk7XG4gICAgICB0aGlzLnZpY3RvcnlTdWIuc2V0VGV4dCgnRFJBVyBcdTIwMTQgTk8gTEVHQUwgTU9WRVMnKTtcbiAgICAgIHRoaXMudmljdG9yeVN1Yi5zZXRDb2xvcignI2M4ZGFmNScpO1xuICAgICAgdGhpcy52aWN0b3J5RW1ibGVtLnNldFRleHR1cmUoJ2xpZ2h0X2tpbmcnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZkluZm8gPSBGQUNUSU9OX0lORk9bd2lubmVyXTtcbiAgICAgIHRoaXMudmljdG9yeUhlYWRlci5zZXRUZXh0KFxuICAgICAgICB0aGlzLmVuZ2luZS5zdGF0dXMgPT09ICdraW5nX2NhcHR1cmVkJyA/ICdLSU5HIENBUFRVUkVEIScgOiAnQ0hFQ0tNQVRFIScsXG4gICAgICApO1xuICAgICAgdGhpcy52aWN0b3J5SGVhZGVyLnNldENvbG9yKCcjZmZkMTY2Jyk7XG4gICAgICB0aGlzLnZpY3RvcnlTdWIuc2V0VGV4dChgJHtmSW5mby5uYW1lfSBXSU5TIWApO1xuICAgICAgdGhpcy52aWN0b3J5U3ViLnNldENvbG9yKGZJbmZvLnByaW1hcnlIZXgpO1xuICAgICAgdGhpcy52aWN0b3J5RW1ibGVtLnNldFRleHR1cmUod2lubmVyID09PSAnbGlnaHQnID8gJ2xpZ2h0X2tpbmcnIDogJ2Rhcmtfa2luZycpO1xuICAgIH1cblxuICAgIHRoaXMudmljdG9yeVN0YXRzLnNldFRleHQoXG4gICAgICBgTU9WRVM6ICR7dGhpcy5lbmdpbmUubW92ZUhpc3RvcnkubGVuZ3RofSAgIHwgICBDT05TVFJJQ1RPUiAke3RoaXMubGlnaHRXaW5zfSAtICR7dGhpcy5kYXJrV2luc30gVkVOT01gLFxuICAgICk7XG5cbiAgICBpZiAodGhpcy5tZXRyaWNzKSB7XG4gICAgICB0aGlzLmxheW91dFZpY3RvcnlPdmVybGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoTXV0ZUJ1dHRvbkxhYmVsKCk6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi5sYWJlbC5zZXRUZXh0KHRoaXMubXV0ZWQgPyAnU0ZYOiBPRkYnIDogJ1NGWDogT04nKTtcbiAgICB0aGlzLm11dGVCdG4uYWNjZW50Q29sb3IgPSB0aGlzLm11dGVkID8gMHg2YzdhOTkgOiAweDM4ZjZmZjtcbiAgICB0aGlzLnJlZHJhd0J1dHRvbih0aGlzLm11dGVCdG4pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSHVkVGV4dCgpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmVuZ2luZS50dXJuO1xuICAgIGNvbnN0IGZJbmZvID0gRkFDVElPTl9JTkZPW2FjdGl2ZV07XG4gICAgY29uc3QgaW5DaGVjayA9IHRoaXMuZW5naW5lLnN0YXR1cyA9PT0gJ2NoZWNrJztcblxuICAgIGlmICh0aGlzLmVuZ2luZS5pc0dhbWVPdmVyKCkpIHtcbiAgICAgIHRoaXMudHVybkJhbm5lclRleHQuc2V0VGV4dChcbiAgICAgICAgdGhpcy5lbmdpbmUud2lubmVyXG4gICAgICAgICAgPyBgJHtGQUNUSU9OX0lORk9bdGhpcy5lbmdpbmUud2lubmVyXS5zaG9ydE5hbWV9IFZJQ1RPUllgXG4gICAgICAgICAgOiAnU1RBTEVNQVRFIERSQVcnLFxuICAgICAgKTtcbiAgICAgIHRoaXMudHVybkJhbm5lclRleHQuc2V0Q29sb3IoJyNmZmQxNjYnKTtcbiAgICB9IGVsc2UgaWYgKGluQ2hlY2spIHtcbiAgICAgIHRoaXMudHVybkJhbm5lclRleHQuc2V0VGV4dChgJHtmSW5mby5zaG9ydE5hbWV9IElOIENIRUNLIWApO1xuICAgICAgdGhpcy50dXJuQmFubmVyVGV4dC5zZXRDb2xvcignI2ZmNGQ2ZCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1cm5CYW5uZXJUZXh0LnNldFRleHQoYCR7ZkluZm8uc2hvcnROYW1lfSBUVVJOYCk7XG4gICAgICB0aGlzLnR1cm5CYW5uZXJUZXh0LnNldENvbG9yKGZJbmZvLnByaW1hcnlIZXgpO1xuICAgIH1cblxuICAgIHRoaXMuZGFya1N0YXR1c1RleHQuc2V0VGV4dChcbiAgICAgIGFjdGl2ZSA9PT0gJ2RhcmsnICYmICF0aGlzLmVuZ2luZS5pc0dhbWVPdmVyKClcbiAgICAgICAgPyBpbkNoZWNrXG4gICAgICAgICAgPyAnSU4gQ0hFQ0shJ1xuICAgICAgICAgIDogJ1lPVVIgVFVSTidcbiAgICAgICAgOiAnV0FJVElORycsXG4gICAgKTtcbiAgICB0aGlzLmRhcmtTdGF0dXNUZXh0LnNldENvbG9yKFxuICAgICAgYWN0aXZlID09PSAnZGFyaycgPyAoaW5DaGVjayA/ICcjZmY0ZDZkJyA6ICcjMmJmZjg4JykgOiAnIzhkNzlhOCcsXG4gICAgKTtcbiAgICB0aGlzLmRhcmtXaW5zVGV4dC5zZXRUZXh0KGBXSU5TOiAke3RoaXMuZGFya1dpbnN9YCk7XG5cbiAgICB0aGlzLmxpZ2h0U3RhdHVzVGV4dC5zZXRUZXh0KFxuICAgICAgYWN0aXZlID09PSAnbGlnaHQnICYmICF0aGlzLmVuZ2luZS5pc0dhbWVPdmVyKClcbiAgICAgICAgPyBpbkNoZWNrXG4gICAgICAgICAgPyAnSU4gQ0hFQ0shJ1xuICAgICAgICAgIDogJ1lPVVIgVFVSTidcbiAgICAgICAgOiAnV0FJVElORycsXG4gICAgKTtcbiAgICB0aGlzLmxpZ2h0U3RhdHVzVGV4dC5zZXRDb2xvcihcbiAgICAgIGFjdGl2ZSA9PT0gJ2xpZ2h0JyA/IChpbkNoZWNrID8gJyNmZjRkNmQnIDogJyNmZmQxNjYnKSA6ICcjNmQ4ZmIwJyxcbiAgICApO1xuICAgIHRoaXMubGlnaHRXaW5zVGV4dC5zZXRUZXh0KGBXSU5TOiAke3RoaXMubGlnaHRXaW5zfWApO1xuXG4gICAgaWYgKHRoaXMubWV0cmljcykge1xuICAgICAgdGhpcy5kcmF3SHVkQ2hyb21lKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSW50ZWxQYW5lbChwaWVjZTogUGllY2UgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCFwaWVjZSkge1xuICAgICAgdGhpcy5pbnRlbFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIGNvbnN0IGxhc3QgPSB0aGlzLmVuZ2luZS5sYXN0TW92ZTtcbiAgICAgIGlmIChsYXN0KSB7XG4gICAgICAgIGNvbnN0IG1ldGEgPSBQSUVDRV9DQVRBTE9HW2xhc3QucGllY2UuZmFjdGlvbl1bbGFzdC5waWVjZS5yb2xlXTtcbiAgICAgICAgdGhpcy5pbnRlbE5hbWVUZXh0LnNldFRleHQoYExBU1Q6ICR7bWV0YS5zZXJwZW50TmFtZS50b1VwcGVyQ2FzZSgpfWApO1xuICAgICAgICB0aGlzLmludGVsTmFtZVRleHQuc2V0Q29sb3IoRkFDVElPTl9JTkZPW2xhc3QucGllY2UuZmFjdGlvbl0ucHJpbWFyeUhleCk7XG4gICAgICAgIHRoaXMuaW50ZWxSb2xlVGV4dC5zZXRUZXh0KFxuICAgICAgICAgIGAke3NxdWFyZU5hbWUobGFzdC5mcm9tLnJvdywgbGFzdC5mcm9tLmNvbCl9IFx1MjE5MiAke3NxdWFyZU5hbWUobGFzdC50by5yb3csIGxhc3QudG8uY29sKX1gLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLmludGVsSGludFRleHQuc2V0VGV4dCgnVGFwIHlvdXIgc2VycGVudCB0byBtb3ZlJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmludGVsTmFtZVRleHQuc2V0VGV4dCgnU0VSUEVOVCBJTlRFTCcpO1xuICAgICAgICB0aGlzLmludGVsTmFtZVRleHQuc2V0Q29sb3IoJyNkNmU2ZmYnKTtcbiAgICAgICAgdGhpcy5pbnRlbFJvbGVUZXh0LnNldFRleHQoJzJQIExPQ0FMIENIRVNTJyk7XG4gICAgICAgIHRoaXMuaW50ZWxIaW50VGV4dC5zZXRUZXh0KCdUYXAgYSBwaWVjZSB0byBzZWUgbW92ZXMnKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBtZXRhID0gUElFQ0VfQ0FUQUxPR1twaWVjZS5mYWN0aW9uXVtwaWVjZS5yb2xlXTtcbiAgICBjb25zdCBmSW5mbyA9IEZBQ1RJT05fSU5GT1twaWVjZS5mYWN0aW9uXTtcbiAgICB0aGlzLmludGVsU3ByaXRlLnNldFRleHR1cmUobWV0YS50ZXh0dXJlS2V5KS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMuaW50ZWxOYW1lVGV4dC5zZXRUZXh0KG1ldGEuc2VycGVudE5hbWUudG9VcHBlckNhc2UoKSk7XG4gICAgdGhpcy5pbnRlbE5hbWVUZXh0LnNldENvbG9yKGZJbmZvLnByaW1hcnlIZXgpO1xuICAgIHRoaXMuaW50ZWxSb2xlVGV4dC5zZXRUZXh0KGAke21ldGEucm9sZU5hbWUudG9VcHBlckNhc2UoKX0gWyR7bWV0YS5iYWRnZX1dYCk7XG4gICAgdGhpcy5pbnRlbEhpbnRUZXh0LnNldFRleHQobWV0YS5tb3ZlSGludCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hDYXB0dXJlZFRyYXlzKCk6IHZvaWQge1xuICAgIHRoaXMucG9wdWxhdGVDYXB0dXJlZENvbnRhaW5lcih0aGlzLmRhcmtDYXB0dXJlZENvbnRhaW5lciwgdGhpcy5lbmdpbmUuY2FwdHVyZWRCeS5kYXJrLCAnZGFyaycpO1xuICAgIHRoaXMucG9wdWxhdGVDYXB0dXJlZENvbnRhaW5lcih0aGlzLmxpZ2h0Q2FwdHVyZWRDb250YWluZXIsIHRoaXMuZW5naW5lLmNhcHR1cmVkQnkubGlnaHQsICdsaWdodCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUNhcHR1cmVkQ29udGFpbmVyKFxuICAgIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcixcbiAgICBwaWVjZXM6IFBpZWNlW10sXG4gICAgY2FwdHVyZXI6IEZhY3Rpb24sXG4gICk6IHZvaWQge1xuICAgIGNvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgaWYgKCF0aGlzLm1ldHJpY3MpIHJldHVybjtcblxuICAgIGNvbnN0IHsgaXNQb3J0cmFpdCwgbGVmdFBhbmVsVyB9ID0gdGhpcy5tZXRyaWNzO1xuICAgIGNvbnN0IGljb25TaXplID0gaXNQb3J0cmFpdCA/IDIwIDogMjQ7XG4gICAgY29uc3QgZ2FwID0gMztcbiAgICBjb25zdCBtYXhDb2xzID0gaXNQb3J0cmFpdFxuICAgICAgPyBNYXRoLm1heCg2LCBNYXRoLmZsb29yKCh0aGlzLm1ldHJpY3MudyAtIDIwMCkgLyAoaWNvblNpemUgKyBnYXApKSlcbiAgICAgIDogTWF0aC5tYXgoNCwgTWF0aC5mbG9vcigobGVmdFBhbmVsVyAtIDI0KSAvIChpY29uU2l6ZSArIGdhcCkpKTtcblxuICAgIHBpZWNlcy5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG1ldGEgPSBQSUVDRV9DQVRBTE9HW3AuZmFjdGlvbl1bcC5yb2xlXTtcbiAgICAgIGNvbnN0IGNvbCA9IGlkeCAlIG1heENvbHM7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGlkeCAvIG1heENvbHMpO1xuICAgICAgY29uc3QgaW1nID0gdGhpcy5hZGQuaW1hZ2UoXG4gICAgICAgIGNvbCAqIChpY29uU2l6ZSArIGdhcCkgKyBpY29uU2l6ZSAvIDIsXG4gICAgICAgIHJvdyAqIChpY29uU2l6ZSArIGdhcCkgKyBpY29uU2l6ZSAvIDIsXG4gICAgICAgIG1ldGEudGV4dHVyZUtleSxcbiAgICAgICk7XG4gICAgICBpbWcuc2V0U2NhbGUoaWNvblNpemUgLyAyNTYpO1xuICAgICAgaW1nLnNldE9yaWdpbigwLjUpO1xuICAgICAgY29udGFpbmVyLmFkZChpbWcpO1xuICAgIH0pO1xuXG4gICAgaWYgKHBpZWNlcy5sZW5ndGggPT09IDApIHtcbiAgICAgIGNvbnN0IGVtcHR5VHh0ID0gdGhpcy5hZGQudGV4dCgwLCA0LCAnTk8gQ0FQVFVSRVMgWUVUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU2lsa3NjcmVlbiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgY29sb3I6IGNhcHR1cmVyID09PSAnZGFyaycgPyAnIzZjNTM4NScgOiAnIzRiNmU4ZicsXG4gICAgICB9KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoZW1wdHlUeHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZU1ldHJpY3ModzogbnVtYmVyLCBoOiBudW1iZXIpOiBCb2FyZE1ldHJpY3Mge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAqIDEuMDUgfHwgdyA8IDY2MDtcbiAgICBjb25zdCBtYXJnaW4gPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oMTgsIE1hdGguZmxvb3IoTWF0aC5taW4odywgaCkgKiAwLjAxOCkpKTtcbiAgICBjb25zdCB0b3BCYXJIID0gaXNQb3J0cmFpdCA/IDQ0IDogTWF0aC5tYXgoNDQsIE1hdGgubWluKDU0LCBNYXRoLnJvdW5kKGggKiAwLjA3NSkpKTtcblxuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICBjb25zdCBzdHJpcEggPSBNYXRoLm1heCg2NiwgTWF0aC5taW4oODIsIE1hdGgucm91bmQoaCAqIDAuMTA1KSkpO1xuICAgICAgY29uc3QgaW50ZWxIID0gNDI7XG4gICAgICBjb25zdCBhdmFpbEJvYXJkSCA9IGggLSB0b3BCYXJIIC0gc3RyaXBIICogMiAtIGludGVsSCAtIG1hcmdpbiAqIDUgLSAyNDtcbiAgICAgIGNvbnN0IGF2YWlsQm9hcmRXID0gdyAtIG1hcmdpbiAqIDIgLSAyNDtcbiAgICAgIGNvbnN0IHJhd0JvYXJkID0gTWF0aC5tYXgoMjI0LCBNYXRoLm1pbihhdmFpbEJvYXJkVywgYXZhaWxCb2FyZEgpKTtcbiAgICAgIGNvbnN0IHRpbGVTaXplID0gTWF0aC5mbG9vcihyYXdCb2FyZCAvIDgpO1xuICAgICAgY29uc3QgYm9hcmRTaXplID0gdGlsZVNpemUgKiA4O1xuXG4gICAgICBjb25zdCBib2FyZFggPSBNYXRoLnJvdW5kKCh3IC0gYm9hcmRTaXplKSAvIDIpO1xuICAgICAgY29uc3QgZGFya1kgPSB0b3BCYXJIICsgbWFyZ2luO1xuICAgICAgY29uc3QgYm9hcmRZID0gTWF0aC5yb3VuZChcbiAgICAgICAgZGFya1kgKyBzdHJpcEggKyBtYXJnaW4gKyBNYXRoLm1heCgxMCwgKGF2YWlsQm9hcmRIIC0gYm9hcmRTaXplKSAvIDIpLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGxpZ2h0WSA9IGJvYXJkWSArIGJvYXJkU2l6ZSArIDE4ICsgbWFyZ2luO1xuXG4gICAgICByZXR1cm4ge1xuICAgICAgICB3LFxuICAgICAgICBoLFxuICAgICAgICBpc1BvcnRyYWl0OiB0cnVlLFxuICAgICAgICBib2FyZFgsXG4gICAgICAgIGJvYXJkWSxcbiAgICAgICAgYm9hcmRTaXplLFxuICAgICAgICB0aWxlU2l6ZSxcbiAgICAgICAgdG9wQmFySCxcbiAgICAgICAgbWFyZ2luLFxuICAgICAgICBsZWZ0UGFuZWxYOiBtYXJnaW4sXG4gICAgICAgIGxlZnRQYW5lbFk6IGRhcmtZLFxuICAgICAgICBsZWZ0UGFuZWxXOiB3IC0gbWFyZ2luICogMixcbiAgICAgICAgbGVmdFBhbmVsSDogc3RyaXBILFxuICAgICAgICByaWdodFBhbmVsWDogbWFyZ2luLFxuICAgICAgICByaWdodFBhbmVsWTogbGlnaHRZLFxuICAgICAgICByaWdodFBhbmVsVzogdyAtIG1hcmdpbiAqIDIsXG4gICAgICAgIHJpZ2h0UGFuZWxIOiBzdHJpcEgsXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIExhbmRzY2FwZSBsYXlvdXRcbiAgICBjb25zdCBhdmFpbEggPSBoIC0gdG9wQmFySCAtIG1hcmdpbiAqIDIgLSAyODtcbiAgICBjb25zdCBtaW5TaWRlVyA9IE1hdGgubWluKDIzMCwgTWF0aC5tYXgoMTUyLCBNYXRoLnJvdW5kKHcgKiAwLjE5KSkpO1xuICAgIGNvbnN0IGF2YWlsVyA9IHcgLSBtaW5TaWRlVyAqIDIgLSBtYXJnaW4gKiA0IC0gMjg7XG4gICAgY29uc3QgcmF3Qm9hcmQgPSBNYXRoLm1heCgyNDAsIE1hdGgubWluKGF2YWlsSCwgYXZhaWxXKSk7XG4gICAgY29uc3QgdGlsZVNpemUgPSBNYXRoLmZsb29yKHJhd0JvYXJkIC8gOCk7XG4gICAgY29uc3QgYm9hcmRTaXplID0gdGlsZVNpemUgKiA4O1xuXG4gICAgY29uc3QgYm9hcmRYID0gTWF0aC5yb3VuZCgodyAtIGJvYXJkU2l6ZSkgLyAyKTtcbiAgICBjb25zdCBib2FyZFkgPSBNYXRoLnJvdW5kKHRvcEJhckggKyBtYXJnaW4gKyAoaCAtIHRvcEJhckggLSBtYXJnaW4gKiAyIC0gYm9hcmRTaXplKSAvIDIpO1xuXG4gICAgY29uc3Qgc2lkZVcgPSBNYXRoLm1pbigyNDgsIE1hdGgubWF4KDE0OCwgYm9hcmRYIC0gbWFyZ2luICogMiAtIDE0KSk7XG4gICAgY29uc3QgcGFuZWxIID0gTWF0aC5taW4oYm9hcmRTaXplLCA0MjApO1xuICAgIGNvbnN0IHBhbmVsWSA9IE1hdGgucm91bmQoYm9hcmRZICsgKGJvYXJkU2l6ZSAtIHBhbmVsSCkgLyAyKTtcblxuICAgIHJldHVybiB7XG4gICAgICB3LFxuICAgICAgaCxcbiAgICAgIGlzUG9ydHJhaXQ6IGZhbHNlLFxuICAgICAgYm9hcmRYLFxuICAgICAgYm9hcmRZLFxuICAgICAgYm9hcmRTaXplLFxuICAgICAgdGlsZVNpemUsXG4gICAgICB0b3BCYXJILFxuICAgICAgbWFyZ2luLFxuICAgICAgbGVmdFBhbmVsWDogYm9hcmRYIC0gc2lkZVcgLSBtYXJnaW4gLSAxMixcbiAgICAgIGxlZnRQYW5lbFk6IHBhbmVsWSxcbiAgICAgIGxlZnRQYW5lbFc6IHNpZGVXLFxuICAgICAgbGVmdFBhbmVsSDogcGFuZWxILFxuICAgICAgcmlnaHRQYW5lbFg6IGJvYXJkWCArIGJvYXJkU2l6ZSArIG1hcmdpbiArIDEyLFxuICAgICAgcmlnaHRQYW5lbFk6IHBhbmVsWSxcbiAgICAgIHJpZ2h0UGFuZWxXOiBzaWRlVyxcbiAgICAgIHJpZ2h0UGFuZWxIOiBwYW5lbEgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlMYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm1ldHJpY3MgPSB0aGlzLmNvbXB1dGVNZXRyaWNzKHcsIGgpO1xuICAgIGNvbnN0IG0gPSB0aGlzLm1ldHJpY3M7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGNvdmVyXG4gICAgY29uc3QgYmdUZXggPSB0aGlzLnRleHR1cmVzLmdldCgnY3liZXJfZ3JpZF9iZycpLmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICBpZiAoYmdUZXggJiYgYmdUZXgud2lkdGggJiYgYmdUZXguaGVpZ2h0KSB7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyBiZ1RleC53aWR0aCwgaCAvIGJnVGV4LmhlaWdodCk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShzY2FsZSkuc2V0QWxwaGEoMC43OCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIENSVCBzY2FubGluZXNcbiAgICB0aGlzLnNjYW5saW5lT3ZlcmxheS5jbGVhcigpO1xuICAgIHRoaXMuc2NhbmxpbmVPdmVybGF5LmZpbGxTdHlsZSgweDAwMDAwMCwgMC4xMik7XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBoOyB5ICs9IDQpIHtcbiAgICAgIHRoaXMuc2NhbmxpbmVPdmVybGF5LmZpbGxSZWN0KDAsIHksIHcsIDEpO1xuICAgIH1cblxuICAgIC8vIEJvYXJkIGhpdCB6b25lXG4gICAgdGhpcy5ib2FyZEhpdFpvbmVcbiAgICAgIC5zZXRQb3NpdGlvbihtLmJvYXJkWCwgbS5ib2FyZFkpXG4gICAgICAuc2V0U2l6ZShtLmJvYXJkU2l6ZSwgbS5ib2FyZFNpemUpO1xuXG4gICAgLy8gQ29vcmRpbmF0ZSBsYWJlbHNcbiAgICBjb25zdCBjb29yZFNpemUgPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oMTMsIE1hdGgucm91bmQobS50aWxlU2l6ZSAqIDAuMikpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgLy8gRmlsZXMgQS4uSCBhbG9uZyBib3R0b21cbiAgICAgIGNvbnN0IGZpbGVUeHQgPSB0aGlzLmNvb3JkTGFiZWxzW2ldO1xuICAgICAgZmlsZVR4dC5zZXRUZXh0KFN0cmluZy5mcm9tQ2hhckNvZGUoNjUgKyBpKSk7XG4gICAgICBmaWxlVHh0LnNldEZvbnRTaXplKGAke2Nvb3JkU2l6ZX1weGApO1xuICAgICAgZmlsZVR4dC5zZXRQb3NpdGlvbihcbiAgICAgICAgbS5ib2FyZFggKyAoaSArIDAuNSkgKiBtLnRpbGVTaXplLFxuICAgICAgICBtLmJvYXJkWSArIG0uYm9hcmRTaXplICsgMTAsXG4gICAgICApO1xuXG4gICAgICAvLyBSYW5rcyA4Li4xIGFsb25nIGxlZnRcbiAgICAgIGNvbnN0IHJhbmtUeHQgPSB0aGlzLmNvb3JkTGFiZWxzWzggKyBpXTtcbiAgICAgIHJhbmtUeHQuc2V0VGV4dChTdHJpbmcoOCAtIGkpKTtcbiAgICAgIHJhbmtUeHQuc2V0Rm9udFNpemUoYCR7Y29vcmRTaXplfXB4YCk7XG4gICAgICByYW5rVHh0LnNldFBvc2l0aW9uKFxuICAgICAgICBtLmJvYXJkWCAtIDEwLFxuICAgICAgICBtLmJvYXJkWSArIChpICsgMC41KSAqIG0udGlsZVNpemUsXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIExheW91dCBIVUQgZWxlbWVudHNcbiAgICB0aGlzLmxheW91dEh1ZCgpO1xuICAgIHRoaXMuZHJhd0JvYXJkKCk7XG4gICAgdGhpcy5kcmF3SGlnaGxpZ2h0cygpO1xuICAgIHRoaXMuc3luY1BpZWNlUG9zaXRpb25zKHRydWUpO1xuICAgIHRoaXMucmVmcmVzaENhcHR1cmVkVHJheXMoKTtcbiAgICB0aGlzLmxheW91dFRpdGxlT3ZlcmxheSgpO1xuICAgIHRoaXMubGF5b3V0VmljdG9yeU92ZXJsYXkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0SHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSB0aGlzLm1ldHJpY3M7XG5cbiAgICAvLyBUb3AgYmFyIGVsZW1lbnRzXG4gICAgY29uc3QgY29tcGFjdFRpdGxlID0gbS53IDwgNTIwO1xuICAgIHRoaXMudG9wVGl0bGVUZXh0LnNldEZvbnRTaXplKGNvbXBhY3RUaXRsZSA/ICcxMHB4JyA6IG0udyA8IDg0MCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG4gICAgdGhpcy50b3BUaXRsZVRleHQuc2V0UG9zaXRpb24obS5tYXJnaW4sIG0udG9wQmFySCAvIDIpO1xuXG4gICAgdGhpcy5yZXNldEJ0bi5jb250YWluZXIuc2V0UG9zaXRpb24obS53IC0gbS5tYXJnaW4gLSB0aGlzLnJlc2V0QnRuLndpZHRoIC8gMiwgbS50b3BCYXJIIC8gMik7XG4gICAgdGhpcy5tdXRlQnRuLmNvbnRhaW5lci5zZXRQb3NpdGlvbihcbiAgICAgIHRoaXMucmVzZXRCdG4uY29udGFpbmVyLnggLSB0aGlzLnJlc2V0QnRuLndpZHRoIC8gMiAtIDggLSB0aGlzLm11dGVCdG4ud2lkdGggLyAyLFxuICAgICAgbS50b3BCYXJIIC8gMixcbiAgICApO1xuXG4gICAgY29uc3QgdHVyblZpc2libGUgPSAhbS5pc1BvcnRyYWl0O1xuICAgIHRoaXMudHVybkJhbm5lclRleHQuc2V0VmlzaWJsZSh0dXJuVmlzaWJsZSk7XG4gICAgdGhpcy50dXJuQmFubmVyQmcuc2V0VmlzaWJsZSh0dXJuVmlzaWJsZSk7XG4gICAgaWYgKHR1cm5WaXNpYmxlKSB7XG4gICAgICB0aGlzLnR1cm5CYW5uZXJUZXh0LnNldEZvbnRTaXplKG0udyA8IDg2MCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG4gICAgICB0aGlzLnR1cm5CYW5uZXJUZXh0LnNldFBvc2l0aW9uKG0udyAvIDIsIG0udG9wQmFySCAvIDIpO1xuICAgIH1cblxuICAgIGlmIChtLmlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIFBvcnRyYWl0IHRvcCBzdHJpcDogRGFyayBWZW5vbVxuICAgICAgY29uc3QgZHkgPSBtLmxlZnRQYW5lbFk7XG4gICAgICB0aGlzLmRhcmtJY29uLnNldFBvc2l0aW9uKG0ubGVmdFBhbmVsWCArIDI2LCBkeSArIG0ubGVmdFBhbmVsSCAvIDIpLnNldFNjYWxlKDQ0IC8gMjU2KTtcbiAgICAgIHRoaXMuZGFya1RpdGxlVGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUoJzEycHgnKVxuICAgICAgICAuc2V0UG9zaXRpb24obS5sZWZ0UGFuZWxYICsgNTQsIGR5ICsgMTkpO1xuICAgICAgdGhpcy5kYXJrU3RhdHVzVGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUoJzEwcHgnKVxuICAgICAgICAuc2V0UG9zaXRpb24obS5sZWZ0UGFuZWxYICsgNTQsIGR5ICsgMzcpO1xuICAgICAgdGhpcy5kYXJrV2luc1RleHRcbiAgICAgICAgLnNldEZvbnRTaXplKCcxMHB4JylcbiAgICAgICAgLnNldFBvc2l0aW9uKG0ubGVmdFBhbmVsWCArIDU0LCBkeSArIDUzKTtcbiAgICAgIHRoaXMuZGFya0NhcHR1cmVkQ29udGFpbmVyLnNldFBvc2l0aW9uKG0ubGVmdFBhbmVsWCArIDE3OCwgZHkgKyAxNik7XG5cbiAgICAgIC8vIFBvcnRyYWl0IGJvdHRvbSBzdHJpcDogTGlnaHQgQ29uc3RyaWN0b3JcbiAgICAgIGNvbnN0IGx5ID0gbS5yaWdodFBhbmVsWTtcbiAgICAgIHRoaXMubGlnaHRJY29uLnNldFBvc2l0aW9uKG0ucmlnaHRQYW5lbFggKyAyNiwgbHkgKyBtLnJpZ2h0UGFuZWxIIC8gMikuc2V0U2NhbGUoNDQgLyAyNTYpO1xuICAgICAgdGhpcy5saWdodFRpdGxlVGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUoJzEycHgnKVxuICAgICAgICAuc2V0UG9zaXRpb24obS5yaWdodFBhbmVsWCArIDU0LCBseSArIDE5KTtcbiAgICAgIHRoaXMubGlnaHRTdGF0dXNUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZSgnMTBweCcpXG4gICAgICAgIC5zZXRQb3NpdGlvbihtLnJpZ2h0UGFuZWxYICsgNTQsIGx5ICsgMzcpO1xuICAgICAgdGhpcy5saWdodFdpbnNUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZSgnMTBweCcpXG4gICAgICAgIC5zZXRQb3NpdGlvbihtLnJpZ2h0UGFuZWxYICsgNTQsIGx5ICsgNTMpO1xuICAgICAgdGhpcy5saWdodENhcHR1cmVkQ29udGFpbmVyLnNldFBvc2l0aW9uKG0ucmlnaHRQYW5lbFggKyAxOTgsIGx5ICsgMTYpO1xuXG4gICAgICAvLyBDb21wYWN0IGludGVsIHN0cmlwIGJlbG93IExpZ2h0IHBhbmVsXG4gICAgICBjb25zdCBpeSA9IGx5ICsgbS5yaWdodFBhbmVsSCArIDg7XG4gICAgICB0aGlzLmludGVsU3ByaXRlLnNldFBvc2l0aW9uKG0ucmlnaHRQYW5lbFggKyAyMCwgaXkgKyAxOCkuc2V0U2NhbGUoMjggLyAyNTYpO1xuICAgICAgdGhpcy5pbnRlbE5hbWVUZXh0LnNldEZvbnRTaXplKCcxMXB4Jykuc2V0UG9zaXRpb24obS5yaWdodFBhbmVsWCArIDQyLCBpeSArIDExKTtcbiAgICAgIHRoaXMuaW50ZWxSb2xlVGV4dC5zZXRGb250U2l6ZSgnMTBweCcpLnNldFBvc2l0aW9uKG0ucmlnaHRQYW5lbFggKyA0MiwgaXkgKyAyNik7XG4gICAgICB0aGlzLmludGVsSGludFRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIExhbmRzY2FwZSBMZWZ0IFBhbmVsOiBEYXJrIFZlbm9tXG4gICAgICBjb25zdCBseCA9IG0ubGVmdFBhbmVsWDtcbiAgICAgIGNvbnN0IGx5ID0gbS5sZWZ0UGFuZWxZO1xuICAgICAgY29uc3QgbHcgPSBtLmxlZnRQYW5lbFc7XG5cbiAgICAgIHRoaXMuZGFya0ljb24uc2V0UG9zaXRpb24obHggKyBsdyAvIDIsIGx5ICsgNDQpLnNldFNjYWxlKDU2IC8gMjU2KTtcbiAgICAgIHRoaXMuZGFya1RpdGxlVGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUobHcgPCAxODAgPyAnMTFweCcgOiAnMTNweCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihseCArIGx3IC8gMiwgbHkgKyA4Nik7XG4gICAgICB0aGlzLmRhcmtTdGF0dXNUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZSgnMTFweCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihseCArIGx3IC8gMiwgbHkgKyAxMDgpO1xuICAgICAgdGhpcy5kYXJrV2luc1RleHRcbiAgICAgICAgLnNldEZvbnRTaXplKCcxMXB4JylcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldFBvc2l0aW9uKGx4ICsgbHcgLyAyLCBseSArIDEyOCk7XG4gICAgICB0aGlzLmRhcmtDYXB0dXJlZENvbnRhaW5lci5zZXRQb3NpdGlvbihseCArIDEyLCBseSArIDE1Mik7XG5cbiAgICAgIC8vIExhbmRzY2FwZSBSaWdodCBQYW5lbDogTGlnaHQgQ29uc3RyaWN0b3IgKHRvcCB+NjIlKSArIEludGVsIEJveCAoYm90dG9tIH4zNCUpXG4gICAgICBjb25zdCByeCA9IG0ucmlnaHRQYW5lbFg7XG4gICAgICBjb25zdCByeSA9IG0ucmlnaHRQYW5lbFk7XG4gICAgICBjb25zdCBydyA9IG0ucmlnaHRQYW5lbFc7XG4gICAgICBjb25zdCBsaWdodENhcmRIID0gTWF0aC5yb3VuZChtLnJpZ2h0UGFuZWxIICogMC42NCk7XG4gICAgICBjb25zdCBpbnRlbFkgPSByeSArIGxpZ2h0Q2FyZEggKyAxMjtcbiAgICAgIGNvbnN0IGludGVsSCA9IG0ucmlnaHRQYW5lbEggLSBsaWdodENhcmRIIC0gMTI7XG5cbiAgICAgIHRoaXMubGlnaHRJY29uLnNldFBvc2l0aW9uKHJ4ICsgcncgLyAyLCByeSArIDQyKS5zZXRTY2FsZSg1NCAvIDI1Nik7XG4gICAgICB0aGlzLmxpZ2h0VGl0bGVUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZShydyA8IDE4NSA/ICcxMHB4JyA6ICcxMnB4JylcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldFBvc2l0aW9uKHJ4ICsgcncgLyAyLCByeSArIDgyKTtcbiAgICAgIHRoaXMubGlnaHRTdGF0dXNUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZSgnMTFweCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihyeCArIHJ3IC8gMiwgcnkgKyAxMDIpO1xuICAgICAgdGhpcy5saWdodFdpbnNUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZSgnMTFweCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihyeCArIHJ3IC8gMiwgcnkgKyAxMjApO1xuICAgICAgdGhpcy5saWdodENhcHR1cmVkQ29udGFpbmVyLnNldFBvc2l0aW9uKHJ4ICsgMTIsIHJ5ICsgMTQwKTtcblxuICAgICAgLy8gSW50ZWwgQm94XG4gICAgICB0aGlzLmludGVsU3ByaXRlLnNldFBvc2l0aW9uKHJ4ICsgMjgsIGludGVsWSArIGludGVsSCAvIDIpLnNldFNjYWxlKDQ0IC8gMjU2KTtcbiAgICAgIHRoaXMuaW50ZWxOYW1lVGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUocncgPCAxODUgPyAnMTBweCcgOiAnMTFweCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgICAuc2V0UG9zaXRpb24ocnggKyA1NiwgaW50ZWxZICsgaW50ZWxIICogMC4yOCk7XG4gICAgICB0aGlzLmludGVsUm9sZVRleHRcbiAgICAgICAgLnNldEZvbnRTaXplKCcxMHB4JylcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAgIC5zZXRQb3NpdGlvbihyeCArIDU2LCBpbnRlbFkgKyBpbnRlbEggKiAwLjUyKTtcbiAgICAgIHRoaXMuaW50ZWxIaW50VGV4dFxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAuc2V0Rm9udFNpemUoJzlweCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgICAuc2V0UG9zaXRpb24ocnggKyA1NiwgaW50ZWxZICsgaW50ZWxIICogMC43Nik7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3SHVkQ2hyb21lKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIdWRDaHJvbWUoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMubWV0cmljcztcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmVuZ2luZS50dXJuO1xuICAgIGNvbnN0IG92ZXIgPSB0aGlzLmVuZ2luZS5pc0dhbWVPdmVyKCk7XG5cbiAgICAvLyBUb3AgYmFyXG4gICAgdGhpcy50b3BCYXJCZy5jbGVhcigpO1xuICAgIHRoaXMudG9wQmFyQmcuZmlsbFN0eWxlKDB4MDYwYTE4LCAwLjkpO1xuICAgIHRoaXMudG9wQmFyQmcuZmlsbFJlY3QoMCwgMCwgbS53LCBtLnRvcEJhckgpO1xuICAgIHRoaXMudG9wQmFyQmcubGluZVN0eWxlKDEuNSwgMHgyNjM4NjYsIDAuOSk7XG4gICAgdGhpcy50b3BCYXJCZy5saW5lQmV0d2VlbigwLCBtLnRvcEJhckgsIG0udywgbS50b3BCYXJIKTtcblxuICAgIC8vIENlbnRlciB0dXJuIGJhbm5lciBwaWxsIChsYW5kc2NhcGUpXG4gICAgdGhpcy50dXJuQmFubmVyQmcuY2xlYXIoKTtcbiAgICBpZiAoIW0uaXNQb3J0cmFpdCkge1xuICAgICAgY29uc3QgYncgPSBNYXRoLm1heCgxODAsIHRoaXMudHVybkJhbm5lclRleHQud2lkdGggKyAzMik7XG4gICAgICBjb25zdCBiaCA9IDI4O1xuICAgICAgY29uc3QgYnggPSBtLncgLyAyIC0gYncgLyAyO1xuICAgICAgY29uc3QgYnkgPSAobS50b3BCYXJIIC0gYmgpIC8gMjtcbiAgICAgIGNvbnN0IGJvcmRlckNvbCA9XG4gICAgICAgIHRoaXMuZW5naW5lLnN0YXR1cyA9PT0gJ2NoZWNrJ1xuICAgICAgICAgID8gMHhmZjRkNmRcbiAgICAgICAgICA6IEZBQ1RJT05fSU5GT1thY3RpdmVdLnByaW1hcnlJbnQ7XG4gICAgICB0aGlzLnR1cm5CYW5uZXJCZy5maWxsU3R5bGUoMHgwYjEyMjgsIDAuOTQpO1xuICAgICAgdGhpcy50dXJuQmFubmVyQmcuZmlsbFJvdW5kZWRSZWN0KGJ4LCBieSwgYncsIGJoLCA2KTtcbiAgICAgIHRoaXMudHVybkJhbm5lckJnLmxpbmVTdHlsZSgyLCBib3JkZXJDb2wsIDAuOTUpO1xuICAgICAgdGhpcy50dXJuQmFubmVyQmcuc3Ryb2tlUm91bmRlZFJlY3QoYngsIGJ5LCBidywgYmgsIDYpO1xuICAgIH1cblxuICAgIC8vIERhcmsgcGFuZWxcbiAgICBjb25zdCBkYXJrQWN0aXZlID0gIW92ZXIgJiYgYWN0aXZlID09PSAnZGFyayc7XG4gICAgdGhpcy5kYXJrUGFuZWxCZy5jbGVhcigpO1xuICAgIHRoaXMuZGFya1BhbmVsQmcuZmlsbFN0eWxlKEZBQ1RJT05fSU5GTy5kYXJrLnBhbmVsQmcsIGRhcmtBY3RpdmUgPyAwLjkyIDogMC43Mik7XG4gICAgdGhpcy5kYXJrUGFuZWxCZy5maWxsUm91bmRlZFJlY3QoXG4gICAgICBtLmxlZnRQYW5lbFgsXG4gICAgICBtLmxlZnRQYW5lbFksXG4gICAgICBtLmxlZnRQYW5lbFcsXG4gICAgICBtLmxlZnRQYW5lbEgsXG4gICAgICAxMCxcbiAgICApO1xuICAgIHRoaXMuZGFya1BhbmVsQmcubGluZVN0eWxlKFxuICAgICAgZGFya0FjdGl2ZSA/IDIuNSA6IDEuNSxcbiAgICAgIGRhcmtBY3RpdmUgPyBGQUNUSU9OX0lORk8uZGFyay5wcmltYXJ5SW50IDogMHg0YjI2NjMsXG4gICAgICBkYXJrQWN0aXZlID8gMSA6IDAuNzUsXG4gICAgKTtcbiAgICB0aGlzLmRhcmtQYW5lbEJnLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgbS5sZWZ0UGFuZWxYLFxuICAgICAgbS5sZWZ0UGFuZWxZLFxuICAgICAgbS5sZWZ0UGFuZWxXLFxuICAgICAgbS5sZWZ0UGFuZWxILFxuICAgICAgMTAsXG4gICAgKTtcblxuICAgIC8vIExpZ2h0IHBhbmVsXG4gICAgY29uc3QgbGlnaHRBY3RpdmUgPSAhb3ZlciAmJiBhY3RpdmUgPT09ICdsaWdodCc7XG4gICAgY29uc3QgbGlnaHRIID0gbS5pc1BvcnRyYWl0ID8gbS5yaWdodFBhbmVsSCA6IE1hdGgucm91bmQobS5yaWdodFBhbmVsSCAqIDAuNjQpO1xuICAgIHRoaXMubGlnaHRQYW5lbEJnLmNsZWFyKCk7XG4gICAgdGhpcy5saWdodFBhbmVsQmcuZmlsbFN0eWxlKEZBQ1RJT05fSU5GTy5saWdodC5wYW5lbEJnLCBsaWdodEFjdGl2ZSA/IDAuOTIgOiAwLjcyKTtcbiAgICB0aGlzLmxpZ2h0UGFuZWxCZy5maWxsUm91bmRlZFJlY3QoXG4gICAgICBtLnJpZ2h0UGFuZWxYLFxuICAgICAgbS5yaWdodFBhbmVsWSxcbiAgICAgIG0ucmlnaHRQYW5lbFcsXG4gICAgICBsaWdodEgsXG4gICAgICAxMCxcbiAgICApO1xuICAgIHRoaXMubGlnaHRQYW5lbEJnLmxpbmVTdHlsZShcbiAgICAgIGxpZ2h0QWN0aXZlID8gMi41IDogMS41LFxuICAgICAgbGlnaHRBY3RpdmUgPyBGQUNUSU9OX0lORk8ubGlnaHQucHJpbWFyeUludCA6IDB4MWY0OTY4LFxuICAgICAgbGlnaHRBY3RpdmUgPyAxIDogMC43NSxcbiAgICApO1xuICAgIHRoaXMubGlnaHRQYW5lbEJnLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgbS5yaWdodFBhbmVsWCxcbiAgICAgIG0ucmlnaHRQYW5lbFksXG4gICAgICBtLnJpZ2h0UGFuZWxXLFxuICAgICAgbGlnaHRILFxuICAgICAgMTAsXG4gICAgKTtcblxuICAgIC8vIEludGVsIGJveFxuICAgIHRoaXMuaW50ZWxCZy5jbGVhcigpO1xuICAgIGlmIChtLmlzUG9ydHJhaXQpIHtcbiAgICAgIGNvbnN0IGl5ID0gbS5yaWdodFBhbmVsWSArIG0ucmlnaHRQYW5lbEggKyA4O1xuICAgICAgdGhpcy5pbnRlbEJnLmZpbGxTdHlsZSgweDA5MTEyNCwgMC44Nik7XG4gICAgICB0aGlzLmludGVsQmcuZmlsbFJvdW5kZWRSZWN0KG0ucmlnaHRQYW5lbFgsIGl5LCBtLnJpZ2h0UGFuZWxXLCAzNiwgOCk7XG4gICAgICB0aGlzLmludGVsQmcubGluZVN0eWxlKDEuNSwgMHgyZTRhN2QsIDAuODUpO1xuICAgICAgdGhpcy5pbnRlbEJnLnN0cm9rZVJvdW5kZWRSZWN0KG0ucmlnaHRQYW5lbFgsIGl5LCBtLnJpZ2h0UGFuZWxXLCAzNiwgOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGludGVsWSA9IG0ucmlnaHRQYW5lbFkgKyBsaWdodEggKyAxMjtcbiAgICAgIGNvbnN0IGludGVsSCA9IG0ucmlnaHRQYW5lbEggLSBsaWdodEggLSAxMjtcbiAgICAgIHRoaXMuaW50ZWxCZy5maWxsU3R5bGUoMHgwOTExMjQsIDAuODYpO1xuICAgICAgdGhpcy5pbnRlbEJnLmZpbGxSb3VuZGVkUmVjdChtLnJpZ2h0UGFuZWxYLCBpbnRlbFksIG0ucmlnaHRQYW5lbFcsIGludGVsSCwgMTApO1xuICAgICAgdGhpcy5pbnRlbEJnLmxpbmVTdHlsZSgxLjUsIDB4MmU0YTdkLCAwLjg1KTtcbiAgICAgIHRoaXMuaW50ZWxCZy5zdHJva2VSb3VuZGVkUmVjdChtLnJpZ2h0UGFuZWxYLCBpbnRlbFksIG0ucmlnaHRQYW5lbFcsIGludGVsSCwgMTApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JvYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgZyA9IHRoaXMuYm9hcmRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgYmV6ZWxQYWQgPSAxODtcbiAgICBjb25zdCBhY3RpdmVCb3JkZXIgPVxuICAgICAgdGhpcy5lbmdpbmUuc3RhdHVzID09PSAnY2hlY2snXG4gICAgICAgID8gMHhmZjRkNmRcbiAgICAgICAgOiBGQUNUSU9OX0lORk9bdGhpcy5lbmdpbmUudHVybl0ucHJpbWFyeUludDtcblxuICAgIC8vIE91dGVyIG5lb24gZ2xvdyBmcmFtZVxuICAgIGcuZmlsbFN0eWxlKDB4MDUwODE0LCAwLjk0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIG0uYm9hcmRYIC0gYmV6ZWxQYWQsXG4gICAgICBtLmJvYXJkWSAtIGJlemVsUGFkLFxuICAgICAgbS5ib2FyZFNpemUgKyBiZXplbFBhZCAqIDIsXG4gICAgICBtLmJvYXJkU2l6ZSArIGJlemVsUGFkICogMixcbiAgICAgIDEyLFxuICAgICk7XG4gICAgZy5saW5lU3R5bGUoMywgYWN0aXZlQm9yZGVyLCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICBtLmJvYXJkWCAtIGJlemVsUGFkLFxuICAgICAgbS5ib2FyZFkgLSBiZXplbFBhZCxcbiAgICAgIG0uYm9hcmRTaXplICsgYmV6ZWxQYWQgKiAyLFxuICAgICAgbS5ib2FyZFNpemUgKyBiZXplbFBhZCAqIDIsXG4gICAgICAxMixcbiAgICApO1xuICAgIGcubGluZVN0eWxlKDEsIDB4MmE0MDZlLCAwLjg1KTtcbiAgICBnLnN0cm9rZVJlY3QobS5ib2FyZFggLSAyLCBtLmJvYXJkWSAtIDIsIG0uYm9hcmRTaXplICsgNCwgbS5ib2FyZFNpemUgKyA0KTtcblxuICAgIC8vIDh4OCBDeWJlciB0aWxlc1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgODsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgICBjb25zdCBpc0xpZ2h0U3EgPSAociArIGMpICUgMiA9PT0gMDtcbiAgICAgICAgY29uc3QgeCA9IG0uYm9hcmRYICsgYyAqIG0udGlsZVNpemU7XG4gICAgICAgIGNvbnN0IHkgPSBtLmJvYXJkWSArIHIgKiBtLnRpbGVTaXplO1xuXG4gICAgICAgIGcuZmlsbFN0eWxlKGlzTGlnaHRTcSA/IDB4MWEyNjQ3IDogMHgwZDEyMjYsIDEpO1xuICAgICAgICBnLmZpbGxSZWN0KHgsIHksIG0udGlsZVNpemUsIG0udGlsZVNpemUpO1xuXG4gICAgICAgIC8vIFN1YnRsZSBpbm5lciBjaXJjdWl0IGJldmVsXG4gICAgICAgIGcubGluZVN0eWxlKDEsIGlzTGlnaHRTcSA/IDB4Mjk0MTczIDogMHgxNjIwNDAsIDAuNTUpO1xuICAgICAgICBnLnN0cm9rZVJlY3QoeCArIDEsIHkgKyAxLCBtLnRpbGVTaXplIC0gMiwgbS50aWxlU2l6ZSAtIDIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hpZ2hsaWdodHMoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMubWV0cmljcztcbiAgICBjb25zdCBnID0gdGhpcy5oaWdobGlnaHRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogNS4yKTtcblxuICAgIC8vIDEuIExhc3QgbW92ZSB0cmFjZVxuICAgIGlmICh0aGlzLmVuZ2luZS5sYXN0TW92ZSkge1xuICAgICAgY29uc3QgbG0gPSB0aGlzLmVuZ2luZS5sYXN0TW92ZTtcbiAgICAgIGNvbnN0IGNvbCA9IEZBQ1RJT05fSU5GT1tsbS5waWVjZS5mYWN0aW9uXS5hY2NlbnRJbnQ7XG4gICAgICBmb3IgKGNvbnN0IHNxIG9mIFtsbS5mcm9tLCBsbS50b10pIHtcbiAgICAgICAgZy5maWxsU3R5bGUoY29sLCAwLjE0KTtcbiAgICAgICAgZy5maWxsUmVjdChcbiAgICAgICAgICBtLmJvYXJkWCArIHNxLmNvbCAqIG0udGlsZVNpemUsXG4gICAgICAgICAgbS5ib2FyZFkgKyBzcS5yb3cgKiBtLnRpbGVTaXplLFxuICAgICAgICAgIG0udGlsZVNpemUsXG4gICAgICAgICAgbS50aWxlU2l6ZSxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBLaW5nIGluIENoZWNrIHB1bHNpbmcgYWxhcm1cbiAgICBpZiAodGhpcy5lbmdpbmUuc3RhdHVzID09PSAnY2hlY2snIHx8IHRoaXMuZW5naW5lLnN0YXR1cyA9PT0gJ2NoZWNrbWF0ZScpIHtcbiAgICAgIGNvbnN0IGtpbmdQb3MgPSB0aGlzLmVuZ2luZS5maW5kS2luZyh0aGlzLmVuZ2luZS50dXJuKTtcbiAgICAgIGlmIChraW5nUG9zKSB7XG4gICAgICAgIGNvbnN0IGt4ID0gbS5ib2FyZFggKyBraW5nUG9zLmNvbCAqIG0udGlsZVNpemU7XG4gICAgICAgIGNvbnN0IGt5ID0gbS5ib2FyZFkgKyBraW5nUG9zLnJvdyAqIG0udGlsZVNpemU7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmYyZTU1LCAwLjI1ICsgMC4xOCAqIHB1bHNlKTtcbiAgICAgICAgZy5maWxsUmVjdChreCwga3ksIG0udGlsZVNpemUsIG0udGlsZVNpemUpO1xuICAgICAgICBnLmxpbmVTdHlsZSgzLCAweGZmNGQ2ZCwgMC43ICsgMC4zICogcHVsc2UpO1xuICAgICAgICBnLnN0cm9rZVJlY3Qoa3ggKyAyLCBreSArIDIsIG0udGlsZVNpemUgLSA0LCBtLnRpbGVTaXplIC0gNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gU2VsZWN0ZWQgc3F1YXJlXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWQpIHtcbiAgICAgIGNvbnN0IHN4ID0gbS5ib2FyZFggKyB0aGlzLnNlbGVjdGVkLmNvbCAqIG0udGlsZVNpemU7XG4gICAgICBjb25zdCBzeSA9IG0uYm9hcmRZICsgdGhpcy5zZWxlY3RlZC5yb3cgKiBtLnRpbGVTaXplO1xuICAgICAgY29uc3Qgc2VsQ29sID0gRkFDVElPTl9JTkZPW3RoaXMuZW5naW5lLnR1cm5dLnByaW1hcnlJbnQ7XG4gICAgICBnLmZpbGxTdHlsZShzZWxDb2wsIDAuMik7XG4gICAgICBnLmZpbGxSZWN0KHN4LCBzeSwgbS50aWxlU2l6ZSwgbS50aWxlU2l6ZSk7XG4gICAgICBnLmxpbmVTdHlsZSgzLCBzZWxDb2wsIDAuOCArIDAuMiAqIHB1bHNlKTtcbiAgICAgIGcuc3Ryb2tlUmVjdChzeCArIDIsIHN5ICsgMiwgbS50aWxlU2l6ZSAtIDQsIG0udGlsZVNpemUgLSA0KTtcbiAgICB9XG5cbiAgICAvLyA0LiBMZWdhbCBtb3ZlIGRlc3RpbmF0aW9uc1xuICAgIGZvciAoY29uc3QgbW92ZSBvZiB0aGlzLmxlZ2FsTW92ZXMpIHtcbiAgICAgIGNvbnN0IHR4ID0gbS5ib2FyZFggKyBtb3ZlLnRvLmNvbCAqIG0udGlsZVNpemU7XG4gICAgICBjb25zdCB0eSA9IG0uYm9hcmRZICsgbW92ZS50by5yb3cgKiBtLnRpbGVTaXplO1xuICAgICAgY29uc3QgY3ggPSB0eCArIG0udGlsZVNpemUgLyAyO1xuICAgICAgY29uc3QgY3kgPSB0eSArIG0udGlsZVNpemUgLyAyO1xuXG4gICAgICBpZiAobW92ZS5jYXB0dXJlZCkge1xuICAgICAgICAvLyBDYXB0dXJlIHRhcmdldCBicmFja2V0c1xuICAgICAgICBnLmZpbGxTdHlsZSgweGZmMmU2MywgMC4yICsgMC4xMiAqIHB1bHNlKTtcbiAgICAgICAgZy5maWxsUmVjdCh0eCArIDIsIHR5ICsgMiwgbS50aWxlU2l6ZSAtIDQsIG0udGlsZVNpemUgLSA0KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHhmZjNkZjAsIDAuNzUgKyAwLjI1ICogcHVsc2UpO1xuICAgICAgICBjb25zdCBiciA9IE1hdGgubWF4KDgsIG0udGlsZVNpemUgKiAwLjIyKTtcbiAgICAgICAgLy8gNCBjb3JuZXIgYnJhY2tldHNcbiAgICAgICAgZy5saW5lQmV0d2Vlbih0eCArIDQsIHR5ICsgNCwgdHggKyA0ICsgYnIsIHR5ICsgNCk7XG4gICAgICAgIGcubGluZUJldHdlZW4odHggKyA0LCB0eSArIDQsIHR4ICsgNCwgdHkgKyA0ICsgYnIpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHR4ICsgbS50aWxlU2l6ZSAtIDQsIHR5ICsgNCwgdHggKyBtLnRpbGVTaXplIC0gNCAtIGJyLCB0eSArIDQpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHR4ICsgbS50aWxlU2l6ZSAtIDQsIHR5ICsgNCwgdHggKyBtLnRpbGVTaXplIC0gNCwgdHkgKyA0ICsgYnIpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHR4ICsgNCwgdHkgKyBtLnRpbGVTaXplIC0gNCwgdHggKyA0ICsgYnIsIHR5ICsgbS50aWxlU2l6ZSAtIDQpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHR4ICsgNCwgdHkgKyBtLnRpbGVTaXplIC0gNCwgdHggKyA0LCB0eSArIG0udGlsZVNpemUgLSA0IC0gYnIpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHR4ICsgbS50aWxlU2l6ZSAtIDQsIHR5ICsgbS50aWxlU2l6ZSAtIDQsIHR4ICsgbS50aWxlU2l6ZSAtIDQgLSBiciwgdHkgKyBtLnRpbGVTaXplIC0gNCk7XG4gICAgICAgIGcubGluZUJldHdlZW4odHggKyBtLnRpbGVTaXplIC0gNCwgdHkgKyBtLnRpbGVTaXplIC0gNCwgdHggKyBtLnRpbGVTaXplIC0gNCwgdHkgKyBtLnRpbGVTaXplIC0gNCAtIGJyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFF1aWV0IG1vdmUgbmVvbiByaW5nICsgY29yZSBkb3RcbiAgICAgICAgY29uc3QgZG90Q29sID0gRkFDVElPTl9JTkZPW3RoaXMuZW5naW5lLnR1cm5dLmFjY2VudEludDtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgZG90Q29sLCAwLjU1ICsgMC4zICogcHVsc2UpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShjeCwgY3ksIG0udGlsZVNpemUgKiAwLjIyKTtcbiAgICAgICAgZy5maWxsU3R5bGUoZG90Q29sLCAwLjc1KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgbS50aWxlU2l6ZSAqIDAuMTEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIEtleWJvYXJkIC8gR2FtZXBhZCBjdXJzb3IgcmV0aWNsZVxuICAgIGlmICh0aGlzLmN1cnNvckFjdGl2ZSkge1xuICAgICAgY29uc3QgY3ggPSBtLmJvYXJkWCArIHRoaXMuY3Vyc29yUG9zLmNvbCAqIG0udGlsZVNpemU7XG4gICAgICBjb25zdCBjeSA9IG0uYm9hcmRZICsgdGhpcy5jdXJzb3JQb3Mucm93ICogbS50aWxlU2l6ZTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmQxNjYsIDAuOSk7XG4gICAgICBnLnN0cm9rZVJlY3QoY3ggKyAzLCBjeSArIDMsIG0udGlsZVNpemUgLSA2LCBtLnRpbGVTaXplIC0gNik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRUaXRsZU92ZXJsYXkoKTogdm9pZCB7XG4gICAgY29uc3QgeyB3LCBoIH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgdGhpcy50aXRsZURpbS5zZXRTaXplKHcsIGgpO1xuXG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbig1MjAsIHcgLSAzMik7XG4gICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbig0MjAsIGggLSA0MCk7XG4gICAgY29uc3QgY3ggPSB3IC8gMjtcbiAgICBjb25zdCBjeSA9IGggLyAyO1xuXG4gICAgdGhpcy50aXRsZUNhcmRCZy5jbGVhcigpO1xuICAgIHRoaXMudGl0bGVDYXJkQmcuZmlsbFN0eWxlKDB4MDcwYjFhLCAwLjk0KTtcbiAgICB0aGlzLnRpdGxlQ2FyZEJnLmZpbGxSb3VuZGVkUmVjdChjeCAtIGNhcmRXIC8gMiwgY3kgLSBjYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMTQpO1xuICAgIHRoaXMudGl0bGVDYXJkQmcubGluZVN0eWxlKDMsIDB4MzhmNmZmLCAwLjk1KTtcbiAgICB0aGlzLnRpdGxlQ2FyZEJnLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBjeSAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG4gICAgdGhpcy50aXRsZUNhcmRCZy5saW5lU3R5bGUoMS41LCAweGZmM2RmMCwgMC43KTtcbiAgICB0aGlzLnRpdGxlQ2FyZEJnLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgY3ggLSBjYXJkVyAvIDIgKyA2LFxuICAgICAgY3kgLSBjYXJkSCAvIDIgKyA2LFxuICAgICAgY2FyZFcgLSAxMixcbiAgICAgIGNhcmRIIC0gMTIsXG4gICAgICAxMCxcbiAgICApO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IGNhcmRXIDwgMzgwIHx8IGNhcmRIIDwgMzgwO1xuICAgIHRoaXMudGl0bGVIZWFkaW5nXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxOHB4JyA6ICcyOHB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3kgLSBjYXJkSCAqIDAuMzEpO1xuICAgIHRoaXMudGl0bGVTdWJcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEzcHgnKVxuICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSAtIGNhcmRIICogMC4xMyk7XG5cbiAgICBjb25zdCBpY29uU2NhbGUgPSAoY29tcGFjdCA/IDU2IDogODQpIC8gMjU2O1xuICAgIGNvbnN0IHNwcmVhZCA9IE1hdGgubWluKDExMCwgY2FyZFcgKiAwLjI1KTtcbiAgICB0aGlzLnRpdGxlTGlnaHRJbWcuc2V0UG9zaXRpb24oY3ggLSBzcHJlYWQsIGN5ICsgY2FyZEggKiAwLjAyKS5zZXRTY2FsZShpY29uU2NhbGUpO1xuICAgIHRoaXMudGl0bGVEYXJrSW1nLnNldFBvc2l0aW9uKGN4ICsgc3ByZWFkLCBjeSArIGNhcmRIICogMC4wMikuc2V0U2NhbGUoaWNvblNjYWxlKTtcbiAgICB0aGlzLnRpdGxlVnNUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTRweCcgOiAnMThweCcpLnNldFBvc2l0aW9uKGN4LCBjeSArIGNhcmRIICogMC4wMik7XG5cbiAgICB0aGlzLnRpdGxlTGlnaHRMYWJlbC5zZXRQb3NpdGlvbihjeCAtIHNwcmVhZCwgY3kgKyBjYXJkSCAqIDAuMTcpO1xuICAgIHRoaXMudGl0bGVEYXJrTGFiZWwuc2V0UG9zaXRpb24oY3ggKyBzcHJlYWQsIGN5ICsgY2FyZEggKiAwLjE3KTtcbiAgICB0aGlzLnRpdGxlSGludFRleHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzlweCcgOiAnMTFweCcpXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5ICsgY2FyZEggKiAwLjI4KTtcblxuICAgIHRoaXMuc3RhcnRCdG4uY29udGFpbmVyLnNldFBvc2l0aW9uKGN4LCBjeSArIGNhcmRIICogMC40MCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFZpY3RvcnlPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IHsgdywgaCB9ID0gdGhpcy5tZXRyaWNzO1xuICAgIHRoaXMudmljdG9yeURpbS5zZXRTaXplKHcsIGgpO1xuXG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbig0ODAsIHcgLSAzMik7XG4gICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbigzNjAsIGggLSA0MCk7XG4gICAgY29uc3QgY3ggPSB3IC8gMjtcbiAgICBjb25zdCBjeSA9IGggLyAyO1xuXG4gICAgY29uc3QgYm9yZGVyQ29sID0gdGhpcy5lbmdpbmUud2lubmVyXG4gICAgICA/IEZBQ1RJT05fSU5GT1t0aGlzLmVuZ2luZS53aW5uZXJdLnByaW1hcnlJbnRcbiAgICAgIDogMHhmZmQxNjY7XG5cbiAgICB0aGlzLnZpY3RvcnlDYXJkQmcuY2xlYXIoKTtcbiAgICB0aGlzLnZpY3RvcnlDYXJkQmcuZmlsbFN0eWxlKDB4MDcwYjFhLCAwLjk1KTtcbiAgICB0aGlzLnZpY3RvcnlDYXJkQmcuZmlsbFJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBjeSAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG4gICAgdGhpcy52aWN0b3J5Q2FyZEJnLmxpbmVTdHlsZSgzLCBib3JkZXJDb2wsIDAuOTUpO1xuICAgIHRoaXMudmljdG9yeUNhcmRCZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIGNhcmRXIC8gMiwgY3kgLSBjYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMTQpO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IGNhcmRXIDwgMzYwIHx8IGNhcmRIIDwgMzQwO1xuICAgIHRoaXMudmljdG9yeUhlYWRlclxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTdweCcgOiAnMjRweCcpXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5IC0gY2FyZEggKiAwLjMyKTtcbiAgICB0aGlzLnZpY3RvcnlFbWJsZW1cbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3kgLSBjYXJkSCAqIDAuMDUpXG4gICAgICAuc2V0U2NhbGUoKGNvbXBhY3QgPyA2OCA6IDk2KSAvIDI1Nik7XG4gICAgdGhpcy52aWN0b3J5U3ViXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMnB4JyA6ICcxNnB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3kgKyBjYXJkSCAqIDAuMTYpO1xuICAgIHRoaXMudmljdG9yeVN0YXRzXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3kgKyBjYXJkSCAqIDAuMjcpO1xuICAgIHRoaXMucGxheUFnYWluQnRuLmNvbnRhaW5lci5zZXRQb3NpdGlvbihjeCwgY3kgKyBjYXJkSCAqIDAuNDApO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdzZnhfc2VsZWN0J1xuICB8ICdzZnhfbW92ZSdcbiAgfCAnc2Z4X2NhcHR1cmUnXG4gIHwgJ3NmeF9jaGVjaydcbiAgfCAnc2Z4X3Byb21vdGUnXG4gIHwgJ3NmeF92aWN0b3J5J1xuICB8ICdzZnhfaW52YWxpZCc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBQaGFzZXIuU2NlbmU7XG4gIHByaXZhdGUgYmdtOiBQaGFzZXIuU291bmQuQmFzZVNvdW5kIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbXV0ZWQ6IGJvb2xlYW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZDogYm9vbGVhbiA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBQaGFzZXIuU2NlbmUsIGluaXRpYWxNdXRlZDogYm9vbGVhbikge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLm11dGVkID0gaW5pdGlhbE11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudW5sb2NrZWQpIHtcbiAgICAgIGlmICghdGhpcy5tdXRlZCAmJiB0aGlzLmJnbSAmJiAhdGhpcy5iZ20uaXNQbGF5aW5nKSB7XG4gICAgICAgIHRoaXMuYmdtLnBsYXkoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG5cbiAgICBjb25zdCBzbSA9IHRoaXMuc2NlbmUuc291bmQ7XG4gICAgaWYgKHNtICYmICdjb250ZXh0JyBpbiBzbSkge1xuICAgICAgY29uc3QgY3R4ID0gKHNtIGFzIFBoYXNlci5Tb3VuZC5XZWJBdWRpb1NvdW5kTWFuYWdlcikuY29udGV4dDtcbiAgICAgIGlmIChjdHggJiYgY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBjdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghdGhpcy5iZ20gJiYgdGhpcy5zY2VuZS5jYWNoZS5hdWRpby5leGlzdHMoJ2JnbV9hcmNhZGUnKSkge1xuICAgICAgdGhpcy5iZ20gPSB0aGlzLnNjZW5lLnNvdW5kLmFkZCgnYmdtX2FyY2FkZScsIHtcbiAgICAgICAgbG9vcDogdHJ1ZSxcbiAgICAgICAgdm9sdW1lOiAwLjI0LFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmJnbSAmJiAhdGhpcy5tdXRlZCAmJiAhdGhpcy5iZ20uaXNQbGF5aW5nKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldE11dGVkKG11dGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVkID0gbXV0ZTtcbiAgICBpZiAodGhpcy5iZ20pIHtcbiAgICAgIGlmIChtdXRlKSB7XG4gICAgICAgIGlmICh0aGlzLmJnbS5pc1BsYXlpbmcpIHRoaXMuYmdtLnBhdXNlKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudW5sb2NrZWQpIHtcbiAgICAgICAgaWYgKHRoaXMuYmdtLmlzUGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy5iZ20ucmVzdW1lKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuYmdtLmlzUGxheWluZykge1xuICAgICAgICAgIHRoaXMuYmdtLnBsYXkoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuc2V0TXV0ZWQoIXRoaXMubXV0ZWQpO1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIHBsYXlTZngoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuNTUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCB8fCAhdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5zY2VuZS5jYWNoZS5hdWRpby5leGlzdHMoa2V5KSkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLnNjZW5lLnNvdW5kLnBsYXkoa2V5LCB7IHZvbHVtZSB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBhdWRpbyBlcnJvcnMgb24gbG9ja2VkIGNvbnRleHRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYmdtKSB7XG4gICAgICB0aGlzLmJnbS5zdG9wKCk7XG4gICAgICB0aGlzLmJnbS5kZXN0cm95KCk7XG4gICAgICB0aGlzLmJnbSA9IG51bGw7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQ2hlc3NNb3ZlLFxuICBGYWN0aW9uLFxuICBHYW1lU3RhdHVzLFxuICBQaWVjZSxcbiAgUGllY2VSb2xlLFxuICBTcXVhcmVQb3MsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgdHlwZSBCb2FyZEdyaWQgPSAoUGllY2UgfCBudWxsKVtdW107XG5cbmNvbnN0IEJBQ0tfUkFOSzogUGllY2VSb2xlW10gPSBbJ1InLCAnTicsICdCJywgJ1EnLCAnSycsICdCJywgJ04nLCAnUiddO1xuXG5leHBvcnQgZnVuY3Rpb24gb3Bwb3NpdGVGYWN0aW9uKGY6IEZhY3Rpb24pOiBGYWN0aW9uIHtcbiAgcmV0dXJuIGYgPT09ICdsaWdodCcgPyAnZGFyaycgOiAnbGlnaHQnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaW5Cb3VuZHMocm93OiBudW1iZXIsIGNvbDogbnVtYmVyKTogYm9vbGVhbiB7XG4gIHJldHVybiByb3cgPj0gMCAmJiByb3cgPCA4ICYmIGNvbCA+PSAwICYmIGNvbCA8IDg7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzcXVhcmVOYW1lKHJvdzogbnVtYmVyLCBjb2w6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGZpbGUgPSBTdHJpbmcuZnJvbUNoYXJDb2RlKDY1ICsgY29sKTtcbiAgY29uc3QgcmFuayA9IFN0cmluZyg4IC0gcm93KTtcbiAgcmV0dXJuIGAke2ZpbGV9JHtyYW5rfWA7XG59XG5cbmV4cG9ydCBjbGFzcyBDaGVzc0VuZ2luZSB7XG4gIHB1YmxpYyBib2FyZDogQm9hcmRHcmlkID0gW107XG4gIHB1YmxpYyB0dXJuOiBGYWN0aW9uID0gJ2xpZ2h0JztcbiAgcHVibGljIHN0YXR1czogR2FtZVN0YXR1cyA9ICdwbGF5aW5nJztcbiAgcHVibGljIHdpbm5lcjogRmFjdGlvbiB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgbGFzdE1vdmU6IENoZXNzTW92ZSB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgbW92ZUhpc3Rvcnk6IENoZXNzTW92ZVtdID0gW107XG4gIHB1YmxpYyBjYXB0dXJlZEJ5OiBSZWNvcmQ8RmFjdGlvbiwgUGllY2VbXT4gPSB7IGxpZ2h0OiBbXSwgZGFyazogW10gfTtcbiAgcHVibGljIGVuUGFzc2FudFRhcmdldDogU3F1YXJlUG9zIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5yZXNldCgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMuYm9hcmQgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiA4IH0sICgpID0+IEFycmF5PFBpZWNlIHwgbnVsbD4oOCkuZmlsbChudWxsKSk7XG4gICAgbGV0IGlkQ291bnRlciA9IDE7XG5cbiAgICAvLyBEYXJrIC8gTmVvbiBWZW5vbSBhdCB0b3AgKHJvd3MgMCBhbmQgMSlcbiAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCA4OyBjb2wrKykge1xuICAgICAgdGhpcy5ib2FyZFswXVtjb2xdID0ge1xuICAgICAgICBpZDogYGRfJHtpZENvdW50ZXIrK31gLFxuICAgICAgICBmYWN0aW9uOiAnZGFyaycsXG4gICAgICAgIHJvbGU6IEJBQ0tfUkFOS1tjb2xdLFxuICAgICAgICBoYXNNb3ZlZDogZmFsc2UsXG4gICAgICB9O1xuICAgICAgdGhpcy5ib2FyZFsxXVtjb2xdID0ge1xuICAgICAgICBpZDogYGRfJHtpZENvdW50ZXIrK31gLFxuICAgICAgICBmYWN0aW9uOiAnZGFyaycsXG4gICAgICAgIHJvbGU6ICdQJyxcbiAgICAgICAgaGFzTW92ZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICAvLyBMaWdodCAvIEN5YmVyIENvbnN0cmljdG9yIGF0IGJvdHRvbSAocm93cyA2IGFuZCA3KVxuICAgIGZvciAobGV0IGNvbCA9IDA7IGNvbCA8IDg7IGNvbCsrKSB7XG4gICAgICB0aGlzLmJvYXJkWzZdW2NvbF0gPSB7XG4gICAgICAgIGlkOiBgbF8ke2lkQ291bnRlcisrfWAsXG4gICAgICAgIGZhY3Rpb246ICdsaWdodCcsXG4gICAgICAgIHJvbGU6ICdQJyxcbiAgICAgICAgaGFzTW92ZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYm9hcmRbN11bY29sXSA9IHtcbiAgICAgICAgaWQ6IGBsXyR7aWRDb3VudGVyKyt9YCxcbiAgICAgICAgZmFjdGlvbjogJ2xpZ2h0JyxcbiAgICAgICAgcm9sZTogQkFDS19SQU5LW2NvbF0sXG4gICAgICAgIGhhc01vdmVkOiBmYWxzZSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgdGhpcy50dXJuID0gJ2xpZ2h0JztcbiAgICB0aGlzLnN0YXR1cyA9ICdwbGF5aW5nJztcbiAgICB0aGlzLndpbm5lciA9IG51bGw7XG4gICAgdGhpcy5sYXN0TW92ZSA9IG51bGw7XG4gICAgdGhpcy5tb3ZlSGlzdG9yeSA9IFtdO1xuICAgIHRoaXMuY2FwdHVyZWRCeSA9IHsgbGlnaHQ6IFtdLCBkYXJrOiBbXSB9O1xuICAgIHRoaXMuZW5QYXNzYW50VGFyZ2V0ID0gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQaWVjZShyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiBQaWVjZSB8IG51bGwge1xuICAgIGlmICghaW5Cb3VuZHMocm93LCBjb2wpKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5ib2FyZFtyb3ddW2NvbF07XG4gIH1cblxuICBwdWJsaWMgZmluZEtpbmcoZmFjdGlvbjogRmFjdGlvbiwgZ3JpZDogQm9hcmRHcmlkID0gdGhpcy5ib2FyZCk6IFNxdWFyZVBvcyB8IG51bGwge1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgODsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgICBjb25zdCBwID0gZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKHAgJiYgcC5mYWN0aW9uID09PSBmYWN0aW9uICYmIHAucm9sZSA9PT0gJ0snKSB7XG4gICAgICAgICAgcmV0dXJuIHsgcm93OiByLCBjb2w6IGMgfTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBpc1NxdWFyZUF0dGFja2VkKFxuICAgIHJvdzogbnVtYmVyLFxuICAgIGNvbDogbnVtYmVyLFxuICAgIGJ5RmFjdGlvbjogRmFjdGlvbixcbiAgICBncmlkOiBCb2FyZEdyaWQgPSB0aGlzLmJvYXJkLFxuICApOiBib29sZWFuIHtcbiAgICAvLyAxLiBQYXduIGF0dGFja3NcbiAgICBjb25zdCBwYXduU291cmNlUm93ID0gYnlGYWN0aW9uID09PSAnbGlnaHQnID8gcm93ICsgMSA6IHJvdyAtIDE7XG4gICAgZm9yIChjb25zdCBkYyBvZiBbLTEsIDFdKSB7XG4gICAgICBjb25zdCBjID0gY29sICsgZGM7XG4gICAgICBpZiAoaW5Cb3VuZHMocGF3blNvdXJjZVJvdywgYykpIHtcbiAgICAgICAgY29uc3QgcCA9IGdyaWRbcGF3blNvdXJjZVJvd11bY107XG4gICAgICAgIGlmIChwICYmIHAuZmFjdGlvbiA9PT0gYnlGYWN0aW9uICYmIHAucm9sZSA9PT0gJ1AnKSByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBLbmlnaHQgYXR0YWNrc1xuICAgIGNvbnN0IGtuaWdodE9mZnNldHMgPSBbXG4gICAgICBbLTIsIC0xXSwgWy0yLCAxXSwgWy0xLCAtMl0sIFstMSwgMl0sXG4gICAgICBbMSwgLTJdLCBbMSwgMl0sIFsyLCAtMV0sIFsyLCAxXSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgW2RyLCBkY10gb2Yga25pZ2h0T2Zmc2V0cykge1xuICAgICAgY29uc3QgciA9IHJvdyArIGRyO1xuICAgICAgY29uc3QgYyA9IGNvbCArIGRjO1xuICAgICAgaWYgKGluQm91bmRzKHIsIGMpKSB7XG4gICAgICAgIGNvbnN0IHAgPSBncmlkW3JdW2NdO1xuICAgICAgICBpZiAocCAmJiBwLmZhY3Rpb24gPT09IGJ5RmFjdGlvbiAmJiBwLnJvbGUgPT09ICdOJykgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gS2luZyBhdHRhY2tzXG4gICAgZm9yIChsZXQgZHIgPSAtMTsgZHIgPD0gMTsgZHIrKykge1xuICAgICAgZm9yIChsZXQgZGMgPSAtMTsgZGMgPD0gMTsgZGMrKykge1xuICAgICAgICBpZiAoZHIgPT09IDAgJiYgZGMgPT09IDApIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCByID0gcm93ICsgZHI7XG4gICAgICAgIGNvbnN0IGMgPSBjb2wgKyBkYztcbiAgICAgICAgaWYgKGluQm91bmRzKHIsIGMpKSB7XG4gICAgICAgICAgY29uc3QgcCA9IGdyaWRbcl1bY107XG4gICAgICAgICAgaWYgKHAgJiYgcC5mYWN0aW9uID09PSBieUZhY3Rpb24gJiYgcC5yb2xlID09PSAnSycpIHJldHVybiB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gUm9vayAvIFF1ZWVuIG9ydGhvZ29uYWwgcmF5c1xuICAgIGNvbnN0IG9ydGhvRGlycyA9IFtbLTEsIDBdLCBbMSwgMF0sIFswLCAtMV0sIFswLCAxXV07XG4gICAgZm9yIChjb25zdCBbZHIsIGRjXSBvZiBvcnRob0RpcnMpIHtcbiAgICAgIGxldCByID0gcm93ICsgZHI7XG4gICAgICBsZXQgYyA9IGNvbCArIGRjO1xuICAgICAgd2hpbGUgKGluQm91bmRzKHIsIGMpKSB7XG4gICAgICAgIGNvbnN0IHAgPSBncmlkW3JdW2NdO1xuICAgICAgICBpZiAocCkge1xuICAgICAgICAgIGlmIChwLmZhY3Rpb24gPT09IGJ5RmFjdGlvbiAmJiAocC5yb2xlID09PSAnUicgfHwgcC5yb2xlID09PSAnUScpKSByZXR1cm4gdHJ1ZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICByICs9IGRyO1xuICAgICAgICBjICs9IGRjO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIEJpc2hvcCAvIFF1ZWVuIGRpYWdvbmFsIHJheXNcbiAgICBjb25zdCBkaWFnRGlycyA9IFtbLTEsIC0xXSwgWy0xLCAxXSwgWzEsIC0xXSwgWzEsIDFdXTtcbiAgICBmb3IgKGNvbnN0IFtkciwgZGNdIG9mIGRpYWdEaXJzKSB7XG4gICAgICBsZXQgciA9IHJvdyArIGRyO1xuICAgICAgbGV0IGMgPSBjb2wgKyBkYztcbiAgICAgIHdoaWxlIChpbkJvdW5kcyhyLCBjKSkge1xuICAgICAgICBjb25zdCBwID0gZ3JpZFtyXVtjXTtcbiAgICAgICAgaWYgKHApIHtcbiAgICAgICAgICBpZiAocC5mYWN0aW9uID09PSBieUZhY3Rpb24gJiYgKHAucm9sZSA9PT0gJ0InIHx8IHAucm9sZSA9PT0gJ1EnKSkgcmV0dXJuIHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgciArPSBkcjtcbiAgICAgICAgYyArPSBkYztcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgaXNJbkNoZWNrKGZhY3Rpb246IEZhY3Rpb24sIGdyaWQ6IEJvYXJkR3JpZCA9IHRoaXMuYm9hcmQpOiBib29sZWFuIHtcbiAgICBjb25zdCBraW5nUG9zID0gdGhpcy5maW5kS2luZyhmYWN0aW9uLCBncmlkKTtcbiAgICBpZiAoIWtpbmdQb3MpIHJldHVybiBmYWxzZTtcbiAgICByZXR1cm4gdGhpcy5pc1NxdWFyZUF0dGFja2VkKGtpbmdQb3Mucm93LCBraW5nUG9zLmNvbCwgb3Bwb3NpdGVGYWN0aW9uKGZhY3Rpb24pLCBncmlkKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvbmVCb2FyZChncmlkOiBCb2FyZEdyaWQpOiBCb2FyZEdyaWQge1xuICAgIHJldHVybiBncmlkLm1hcCgocm93KSA9PiByb3cubWFwKChwKSA9PiAocCA/IHsgLi4ucCB9IDogbnVsbCkpKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlNb3ZlVG9HcmlkKGdyaWQ6IEJvYXJkR3JpZCwgbW92ZTogQ2hlc3NNb3ZlKTogdm9pZCB7XG4gICAgY29uc3QgbW92aW5nID0gZ3JpZFttb3ZlLmZyb20ucm93XVttb3ZlLmZyb20uY29sXTtcbiAgICBpZiAoIW1vdmluZykgcmV0dXJuO1xuXG4gICAgZ3JpZFttb3ZlLmZyb20ucm93XVttb3ZlLmZyb20uY29sXSA9IG51bGw7XG5cbiAgICBpZiAobW92ZS5pc0VuUGFzc2FudCkge1xuICAgICAgZ3JpZFttb3ZlLmZyb20ucm93XVttb3ZlLnRvLmNvbF0gPSBudWxsO1xuICAgIH1cblxuICAgIGlmIChtb3ZlLmlzQ2FzdGxlKSB7XG4gICAgICBjb25zdCByYW5rUm93ID0gbW92ZS5mcm9tLnJvdztcbiAgICAgIGlmIChtb3ZlLmlzQ2FzdGxlID09PSAna2luZ3NpZGUnKSB7XG4gICAgICAgIGNvbnN0IHJvb2sgPSBncmlkW3JhbmtSb3ddWzddO1xuICAgICAgICBncmlkW3JhbmtSb3ddWzddID0gbnVsbDtcbiAgICAgICAgaWYgKHJvb2spIHtcbiAgICAgICAgICByb29rLmhhc01vdmVkID0gdHJ1ZTtcbiAgICAgICAgICBncmlkW3JhbmtSb3ddWzVdID0gcm9vaztcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgcm9vayA9IGdyaWRbcmFua1Jvd11bMF07XG4gICAgICAgIGdyaWRbcmFua1Jvd11bMF0gPSBudWxsO1xuICAgICAgICBpZiAocm9vaykge1xuICAgICAgICAgIHJvb2suaGFzTW92ZWQgPSB0cnVlO1xuICAgICAgICAgIGdyaWRbcmFua1Jvd11bM10gPSByb29rO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgbW92aW5nLmhhc01vdmVkID0gdHJ1ZTtcbiAgICBpZiAobW92ZS5wcm9tb3Rpb24pIHtcbiAgICAgIG1vdmluZy5yb2xlID0gbW92ZS5wcm9tb3Rpb247XG4gICAgfVxuICAgIGdyaWRbbW92ZS50by5yb3ddW21vdmUudG8uY29sXSA9IG1vdmluZztcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UHNldWRvTGVnYWxNb3Zlcyhyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiBDaGVzc01vdmVbXSB7XG4gICAgY29uc3QgcGllY2UgPSB0aGlzLmJvYXJkW3Jvd11bY29sXTtcbiAgICBpZiAoIXBpZWNlKSByZXR1cm4gW107XG5cbiAgICBjb25zdCBtb3ZlczogQ2hlc3NNb3ZlW10gPSBbXTtcbiAgICBjb25zdCBlbmVteSA9IG9wcG9zaXRlRmFjdGlvbihwaWVjZS5mYWN0aW9uKTtcblxuICAgIGNvbnN0IGFkZE1vdmUgPSAoXG4gICAgICB0b1JvdzogbnVtYmVyLFxuICAgICAgdG9Db2w6IG51bWJlcixcbiAgICAgIGV4dHJhPzogUGFydGlhbDxDaGVzc01vdmU+LFxuICAgICk6IHZvaWQgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5ib2FyZFt0b1Jvd11bdG9Db2xdO1xuICAgICAgbW92ZXMucHVzaCh7XG4gICAgICAgIGZyb206IHsgcm93LCBjb2wgfSxcbiAgICAgICAgdG86IHsgcm93OiB0b1JvdywgY29sOiB0b0NvbCB9LFxuICAgICAgICBwaWVjZSxcbiAgICAgICAgY2FwdHVyZWQ6IGV4dHJhPy5jYXB0dXJlZCA/PyAodGFyZ2V0ID8/IHVuZGVmaW5lZCksXG4gICAgICAgIC4uLmV4dHJhLFxuICAgICAgfSk7XG4gICAgfTtcblxuICAgIGlmIChwaWVjZS5yb2xlID09PSAnUCcpIHtcbiAgICAgIGNvbnN0IGRpciA9IHBpZWNlLmZhY3Rpb24gPT09ICdsaWdodCcgPyAtMSA6IDE7XG4gICAgICBjb25zdCBzdGFydFJvdyA9IHBpZWNlLmZhY3Rpb24gPT09ICdsaWdodCcgPyA2IDogMTtcbiAgICAgIGNvbnN0IHByb21vUm93ID0gcGllY2UuZmFjdGlvbiA9PT0gJ2xpZ2h0JyA/IDAgOiA3O1xuXG4gICAgICAvLyBTaW5nbGUgZm9yd2FyZCBzdGVwXG4gICAgICBjb25zdCBvbmVSb3cgPSByb3cgKyBkaXI7XG4gICAgICBpZiAoaW5Cb3VuZHMob25lUm93LCBjb2wpICYmICF0aGlzLmJvYXJkW29uZVJvd11bY29sXSkge1xuICAgICAgICBhZGRNb3ZlKG9uZVJvdywgY29sLCB7XG4gICAgICAgICAgcHJvbW90aW9uOiBvbmVSb3cgPT09IHByb21vUm93ID8gJ1EnIDogdW5kZWZpbmVkLFxuICAgICAgICB9KTtcblxuICAgICAgICAvLyBEb3VibGUgZm9yd2FyZCBzdGVwIGZyb20gc3RhcnRpbmcgcmFua1xuICAgICAgICBjb25zdCB0d29Sb3cgPSByb3cgKyBkaXIgKiAyO1xuICAgICAgICBpZiAocm93ID09PSBzdGFydFJvdyAmJiBpbkJvdW5kcyh0d29Sb3csIGNvbCkgJiYgIXRoaXMuYm9hcmRbdHdvUm93XVtjb2xdKSB7XG4gICAgICAgICAgYWRkTW92ZSh0d29Sb3csIGNvbCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gRGlhZ29uYWwgY2FwdHVyZXMgKyBlbiBwYXNzYW50XG4gICAgICBmb3IgKGNvbnN0IGRjIG9mIFstMSwgMV0pIHtcbiAgICAgICAgY29uc3QgYyA9IGNvbCArIGRjO1xuICAgICAgICBpZiAoIWluQm91bmRzKG9uZVJvdywgYykpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmJvYXJkW29uZVJvd11bY107XG4gICAgICAgIGlmICh0YXJnZXQgJiYgdGFyZ2V0LmZhY3Rpb24gPT09IGVuZW15KSB7XG4gICAgICAgICAgYWRkTW92ZShvbmVSb3csIGMsIHtcbiAgICAgICAgICAgIGNhcHR1cmVkOiB0YXJnZXQsXG4gICAgICAgICAgICBwcm9tb3Rpb246IG9uZVJvdyA9PT0gcHJvbW9Sb3cgPyAnUScgOiB1bmRlZmluZWQsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoXG4gICAgICAgICAgdGhpcy5lblBhc3NhbnRUYXJnZXQgJiZcbiAgICAgICAgICB0aGlzLmVuUGFzc2FudFRhcmdldC5yb3cgPT09IG9uZVJvdyAmJlxuICAgICAgICAgIHRoaXMuZW5QYXNzYW50VGFyZ2V0LmNvbCA9PT0gY1xuICAgICAgICApIHtcbiAgICAgICAgICBjb25zdCBlcFZpY3RpbSA9IHRoaXMuYm9hcmRbcm93XVtjXTtcbiAgICAgICAgICBpZiAoZXBWaWN0aW0gJiYgZXBWaWN0aW0uZmFjdGlvbiA9PT0gZW5lbXkgJiYgZXBWaWN0aW0ucm9sZSA9PT0gJ1AnKSB7XG4gICAgICAgICAgICBhZGRNb3ZlKG9uZVJvdywgYywge1xuICAgICAgICAgICAgICBjYXB0dXJlZDogZXBWaWN0aW0sXG4gICAgICAgICAgICAgIGlzRW5QYXNzYW50OiB0cnVlLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4gbW92ZXM7XG4gICAgfVxuXG4gICAgaWYgKHBpZWNlLnJvbGUgPT09ICdOJykge1xuICAgICAgY29uc3Qgb2Zmc2V0cyA9IFtcbiAgICAgICAgWy0yLCAtMV0sIFstMiwgMV0sIFstMSwgLTJdLCBbLTEsIDJdLFxuICAgICAgICBbMSwgLTJdLCBbMSwgMl0sIFsyLCAtMV0sIFsyLCAxXSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtkciwgZGNdIG9mIG9mZnNldHMpIHtcbiAgICAgICAgY29uc3QgciA9IHJvdyArIGRyO1xuICAgICAgICBjb25zdCBjID0gY29sICsgZGM7XG4gICAgICAgIGlmICghaW5Cb3VuZHMociwgYykpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmJvYXJkW3JdW2NdO1xuICAgICAgICBpZiAoIXRhcmdldCB8fCB0YXJnZXQuZmFjdGlvbiA9PT0gZW5lbXkpIHtcbiAgICAgICAgICBhZGRNb3ZlKHIsIGMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4gbW92ZXM7XG4gICAgfVxuXG4gICAgaWYgKHBpZWNlLnJvbGUgPT09ICdLJykge1xuICAgICAgZm9yIChsZXQgZHIgPSAtMTsgZHIgPD0gMTsgZHIrKykge1xuICAgICAgICBmb3IgKGxldCBkYyA9IC0xOyBkYyA8PSAxOyBkYysrKSB7XG4gICAgICAgICAgaWYgKGRyID09PSAwICYmIGRjID09PSAwKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCByID0gcm93ICsgZHI7XG4gICAgICAgICAgY29uc3QgYyA9IGNvbCArIGRjO1xuICAgICAgICAgIGlmICghaW5Cb3VuZHMociwgYykpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuYm9hcmRbcl1bY107XG4gICAgICAgICAgaWYgKCF0YXJnZXQgfHwgdGFyZ2V0LmZhY3Rpb24gPT09IGVuZW15KSB7XG4gICAgICAgICAgICBhZGRNb3ZlKHIsIGMpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDYXN0bGluZ1xuICAgICAgaWYgKCFwaWVjZS5oYXNNb3ZlZCAmJiAhdGhpcy5pc0luQ2hlY2socGllY2UuZmFjdGlvbikpIHtcbiAgICAgICAgY29uc3QgaG9tZVJvdyA9IHBpZWNlLmZhY3Rpb24gPT09ICdsaWdodCcgPyA3IDogMDtcbiAgICAgICAgaWYgKHJvdyA9PT0gaG9tZVJvdyAmJiBjb2wgPT09IDQpIHtcbiAgICAgICAgICAvLyBLaW5nc2lkZVxuICAgICAgICAgIGNvbnN0IGtSb29rID0gdGhpcy5ib2FyZFtob21lUm93XVs3XTtcbiAgICAgICAgICBpZiAoXG4gICAgICAgICAgICBrUm9vayAmJlxuICAgICAgICAgICAga1Jvb2suZmFjdGlvbiA9PT0gcGllY2UuZmFjdGlvbiAmJlxuICAgICAgICAgICAga1Jvb2sucm9sZSA9PT0gJ1InICYmXG4gICAgICAgICAgICAha1Jvb2suaGFzTW92ZWQgJiZcbiAgICAgICAgICAgICF0aGlzLmJvYXJkW2hvbWVSb3ddWzVdICYmXG4gICAgICAgICAgICAhdGhpcy5ib2FyZFtob21lUm93XVs2XSAmJlxuICAgICAgICAgICAgIXRoaXMuaXNTcXVhcmVBdHRhY2tlZChob21lUm93LCA1LCBlbmVteSkgJiZcbiAgICAgICAgICAgICF0aGlzLmlzU3F1YXJlQXR0YWNrZWQoaG9tZVJvdywgNiwgZW5lbXkpXG4gICAgICAgICAgKSB7XG4gICAgICAgICAgICBhZGRNb3ZlKGhvbWVSb3csIDYsIHsgaXNDYXN0bGU6ICdraW5nc2lkZScgfSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIC8vIFF1ZWVuc2lkZVxuICAgICAgICAgIGNvbnN0IHFSb29rID0gdGhpcy5ib2FyZFtob21lUm93XVswXTtcbiAgICAgICAgICBpZiAoXG4gICAgICAgICAgICBxUm9vayAmJlxuICAgICAgICAgICAgcVJvb2suZmFjdGlvbiA9PT0gcGllY2UuZmFjdGlvbiAmJlxuICAgICAgICAgICAgcVJvb2sucm9sZSA9PT0gJ1InICYmXG4gICAgICAgICAgICAhcVJvb2suaGFzTW92ZWQgJiZcbiAgICAgICAgICAgICF0aGlzLmJvYXJkW2hvbWVSb3ddWzFdICYmXG4gICAgICAgICAgICAhdGhpcy5ib2FyZFtob21lUm93XVsyXSAmJlxuICAgICAgICAgICAgIXRoaXMuYm9hcmRbaG9tZVJvd11bM10gJiZcbiAgICAgICAgICAgICF0aGlzLmlzU3F1YXJlQXR0YWNrZWQoaG9tZVJvdywgMywgZW5lbXkpICYmXG4gICAgICAgICAgICAhdGhpcy5pc1NxdWFyZUF0dGFja2VkKGhvbWVSb3csIDIsIGVuZW15KVxuICAgICAgICAgICkge1xuICAgICAgICAgICAgYWRkTW92ZShob21lUm93LCAyLCB7IGlzQ2FzdGxlOiAncXVlZW5zaWRlJyB9KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBtb3ZlcztcbiAgICB9XG5cbiAgICAvLyBTbGlkaW5nIHBpZWNlczogUiwgQiwgUVxuICAgIGNvbnN0IGRpcnM6IFtudW1iZXIsIG51bWJlcl1bXSA9IFtdO1xuICAgIGlmIChwaWVjZS5yb2xlID09PSAnUicgfHwgcGllY2Uucm9sZSA9PT0gJ1EnKSB7XG4gICAgICBkaXJzLnB1c2goWy0xLCAwXSwgWzEsIDBdLCBbMCwgLTFdLCBbMCwgMV0pO1xuICAgIH1cbiAgICBpZiAocGllY2Uucm9sZSA9PT0gJ0InIHx8IHBpZWNlLnJvbGUgPT09ICdRJykge1xuICAgICAgZGlycy5wdXNoKFstMSwgLTFdLCBbLTEsIDFdLCBbMSwgLTFdLCBbMSwgMV0pO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2RyLCBkY10gb2YgZGlycykge1xuICAgICAgbGV0IHIgPSByb3cgKyBkcjtcbiAgICAgIGxldCBjID0gY29sICsgZGM7XG4gICAgICB3aGlsZSAoaW5Cb3VuZHMociwgYykpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5ib2FyZFtyXVtjXTtcbiAgICAgICAgaWYgKCF0YXJnZXQpIHtcbiAgICAgICAgICBhZGRNb3ZlKHIsIGMpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmICh0YXJnZXQuZmFjdGlvbiA9PT0gZW5lbXkpIHtcbiAgICAgICAgICAgIGFkZE1vdmUociwgYyk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIHIgKz0gZHI7XG4gICAgICAgIGMgKz0gZGM7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIG1vdmVzO1xuICB9XG5cbiAgcHVibGljIGdldExlZ2FsTW92ZXMocm93OiBudW1iZXIsIGNvbDogbnVtYmVyKTogQ2hlc3NNb3ZlW10ge1xuICAgIGNvbnN0IHBpZWNlID0gdGhpcy5ib2FyZFtyb3ddW2NvbF07XG4gICAgaWYgKCFwaWVjZSkgcmV0dXJuIFtdO1xuXG4gICAgY29uc3QgcHNldWRvID0gdGhpcy5nZXRQc2V1ZG9MZWdhbE1vdmVzKHJvdywgY29sKTtcbiAgICByZXR1cm4gcHNldWRvLmZpbHRlcigobW92ZSkgPT4ge1xuICAgICAgLy8gRGlyZWN0IGtpbmcgY2FwdHVyZSBpcyBhbHdheXMgYW4gaW1tZWRpYXRlIHdpbm5pbmcgbW92ZVxuICAgICAgaWYgKG1vdmUuY2FwdHVyZWQgJiYgbW92ZS5jYXB0dXJlZC5yb2xlID09PSAnSycpIHJldHVybiB0cnVlO1xuICAgICAgY29uc3Qgc2ltID0gdGhpcy5jbG9uZUJvYXJkKHRoaXMuYm9hcmQpO1xuICAgICAgdGhpcy5hcHBseU1vdmVUb0dyaWQoc2ltLCBtb3ZlKTtcbiAgICAgIHJldHVybiAhdGhpcy5pc0luQ2hlY2socGllY2UuZmFjdGlvbiwgc2ltKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBbGxMZWdhbE1vdmVzKGZhY3Rpb246IEZhY3Rpb24pOiBDaGVzc01vdmVbXSB7XG4gICAgY29uc3QgYWxsOiBDaGVzc01vdmVbXSA9IFtdO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgODsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5ib2FyZFtyXVtjXTtcbiAgICAgICAgaWYgKHAgJiYgcC5mYWN0aW9uID09PSBmYWN0aW9uKSB7XG4gICAgICAgICAgYWxsLnB1c2goLi4udGhpcy5nZXRMZWdhbE1vdmVzKHIsIGMpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYWxsO1xuICB9XG5cbiAgcHVibGljIGlzR2FtZU92ZXIoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMuc3RhdHVzID09PSAnY2hlY2ttYXRlJyB8fFxuICAgICAgdGhpcy5zdGF0dXMgPT09ICdraW5nX2NhcHR1cmVkJyB8fFxuICAgICAgdGhpcy5zdGF0dXMgPT09ICdzdGFsZW1hdGUnXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBtYWtlTW92ZShcbiAgICBmcm9tUm93OiBudW1iZXIsXG4gICAgZnJvbUNvbDogbnVtYmVyLFxuICAgIHRvUm93OiBudW1iZXIsXG4gICAgdG9Db2w6IG51bWJlcixcbiAgKTogQ2hlc3NNb3ZlIHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuaXNHYW1lT3ZlcigpKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBwaWVjZSA9IHRoaXMuYm9hcmRbZnJvbVJvd11bZnJvbUNvbF07XG4gICAgaWYgKCFwaWVjZSB8fCBwaWVjZS5mYWN0aW9uICE9PSB0aGlzLnR1cm4pIHJldHVybiBudWxsO1xuXG4gICAgY29uc3QgbGVnYWwgPSB0aGlzLmdldExlZ2FsTW92ZXMoZnJvbVJvdywgZnJvbUNvbCk7XG4gICAgY29uc3QgY2hvc2VuID0gbGVnYWwuZmluZCgobSkgPT4gbS50by5yb3cgPT09IHRvUm93ICYmIG0udG8uY29sID09PSB0b0NvbCk7XG4gICAgaWYgKCFjaG9zZW4pIHJldHVybiBudWxsO1xuXG4gICAgY29uc3QgbW92ZXJGYWN0aW9uID0gcGllY2UuZmFjdGlvbjtcbiAgICBjb25zdCBuZXh0RmFjdGlvbiA9IG9wcG9zaXRlRmFjdGlvbihtb3ZlckZhY3Rpb24pO1xuXG4gICAgLy8gVXBkYXRlIGVuIHBhc3NhbnQgdGFyZ2V0XG4gICAgaWYgKHBpZWNlLnJvbGUgPT09ICdQJyAmJiBNYXRoLmFicyh0b1JvdyAtIGZyb21Sb3cpID09PSAyKSB7XG4gICAgICB0aGlzLmVuUGFzc2FudFRhcmdldCA9IHsgcm93OiAoZnJvbVJvdyArIHRvUm93KSAvIDIsIGNvbDogZnJvbUNvbCB9O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVuUGFzc2FudFRhcmdldCA9IG51bGw7XG4gICAgfVxuXG4gICAgLy8gUmVjb3JkIGNhcHR1cmVkIHBpZWNlXG4gICAgaWYgKGNob3Nlbi5jYXB0dXJlZCkge1xuICAgICAgdGhpcy5jYXB0dXJlZEJ5W21vdmVyRmFjdGlvbl0ucHVzaCh7IC4uLmNob3Nlbi5jYXB0dXJlZCB9KTtcbiAgICB9XG5cbiAgICAvLyBBcHBseSBtb3ZlIG9uIGxpdmUgYm9hcmRcbiAgICB0aGlzLmFwcGx5TW92ZVRvR3JpZCh0aGlzLmJvYXJkLCBjaG9zZW4pO1xuICAgIHRoaXMubGFzdE1vdmUgPSBjaG9zZW47XG4gICAgdGhpcy5tb3ZlSGlzdG9yeS5wdXNoKGNob3Nlbik7XG5cbiAgICAvLyBJbnN0YW50IHdpbiBpZiBlbmVteSBLaW5nIHdhcyBjYXB0dXJlZFxuICAgIGlmIChjaG9zZW4uY2FwdHVyZWQgJiYgY2hvc2VuLmNhcHR1cmVkLnJvbGUgPT09ICdLJykge1xuICAgICAgdGhpcy5zdGF0dXMgPSAna2luZ19jYXB0dXJlZCc7XG4gICAgICB0aGlzLndpbm5lciA9IG1vdmVyRmFjdGlvbjtcbiAgICAgIHJldHVybiBjaG9zZW47XG4gICAgfVxuXG4gICAgLy8gU3dpdGNoIHR1cm5cbiAgICB0aGlzLnR1cm4gPSBuZXh0RmFjdGlvbjtcblxuICAgIC8vIEV2YWx1YXRlIGNoZWNrIC8gY2hlY2ttYXRlIC8gc3RhbGVtYXRlIGZvciBuZXh0IHBsYXllclxuICAgIGNvbnN0IG9wcG9uZW50SW5DaGVjayA9IHRoaXMuaXNJbkNoZWNrKG5leHRGYWN0aW9uKTtcbiAgICBjb25zdCBvcHBvbmVudE1vdmVzID0gdGhpcy5nZXRBbGxMZWdhbE1vdmVzKG5leHRGYWN0aW9uKTtcblxuICAgIGlmIChvcHBvbmVudE1vdmVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgaWYgKG9wcG9uZW50SW5DaGVjaykge1xuICAgICAgICB0aGlzLnN0YXR1cyA9ICdjaGVja21hdGUnO1xuICAgICAgICB0aGlzLndpbm5lciA9IG1vdmVyRmFjdGlvbjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhdHVzID0gJ3N0YWxlbWF0ZSc7XG4gICAgICAgIHRoaXMud2lubmVyID0gbnVsbDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKG9wcG9uZW50SW5DaGVjaykge1xuICAgICAgdGhpcy5zdGF0dXMgPSAnY2hlY2snO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXR1cyA9ICdwbGF5aW5nJztcbiAgICB9XG5cbiAgICByZXR1cm4gY2hvc2VuO1xuICB9XG59XG4iLCAiY29uc3QgbWVtb3J5U3RvcmUgPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nPigpO1xuY29uc3QgU1RPUkFHRV9LRVkgPSAnc2VycGVudF9jaGVja21hdGVfcHJlZnNfdjEnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNhdmVkUHJlZnMge1xuICBtdXRlZDogYm9vbGVhbjtcbiAgbGlnaHRXaW5zOiBudW1iZXI7XG4gIGRhcmtXaW5zOiBudW1iZXI7XG59XG5cbmNvbnN0IERFRkFVTFRfUFJFRlM6IFNhdmVkUHJlZnMgPSB7XG4gIG11dGVkOiBmYWxzZSxcbiAgbGlnaHRXaW5zOiAwLFxuICBkYXJrV2luczogMCxcbn07XG5cbmZ1bmN0aW9uIHNhZmVMb2NhbEdldChrZXk6IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICB0cnkge1xuICAgIHJldHVybiB3aW5kb3cubG9jYWxTdG9yYWdlLmdldEl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIG1lbW9yeVN0b3JlLmdldChrZXkpID8/IG51bGw7XG4gIH1cbn1cblxuZnVuY3Rpb24gc2FmZUxvY2FsU2V0KGtleTogc3RyaW5nLCB2YWw6IHN0cmluZyk6IHZvaWQge1xuICBtZW1vcnlTdG9yZS5zZXQoa2V5LCB2YWwpO1xuICB0cnkge1xuICAgIHdpbmRvdy5sb2NhbFN0b3JhZ2Uuc2V0SXRlbShrZXksIHZhbCk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFNhbmRib3hlZCBpZnJhbWUgZmFsbGJhY2sgdXNlcyBpbi1tZW1vcnkgbWFwXG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcmVmcygpOiBQcm9taXNlPFNhdmVkUHJlZnM+IHtcbiAgbGV0IHJhdzogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGNvbnN0IHBmU3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAocGZTdG9yYWdlICYmIHR5cGVvZiBwZlN0b3JhZ2UuZ2V0ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgdHJ5IHtcbiAgICAgIHJhdyA9IGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIHBmU3RvcmFnZS5nZXQoU1RPUkFHRV9LRVkpLFxuICAgICAgICBuZXcgUHJvbWlzZTxudWxsPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKG51bGwpLCAzNTApKSxcbiAgICAgIF0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmF3ID0gbnVsbDtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgcmF3ID0gc2FmZUxvY2FsR2V0KFNUT1JBR0VfS0VZKTtcbiAgfVxuXG4gIGlmICghcmF3KSByZXR1cm4geyAuLi5ERUZBVUxUX1BSRUZTIH07XG4gIHRyeSB7XG4gICAgY29uc3QgcGFyc2VkID0gSlNPTi5wYXJzZShyYXcpIGFzIFBhcnRpYWw8U2F2ZWRQcmVmcz47XG4gICAgcmV0dXJuIHtcbiAgICAgIG11dGVkOiBCb29sZWFuKHBhcnNlZC5tdXRlZCksXG4gICAgICBsaWdodFdpbnM6IHR5cGVvZiBwYXJzZWQubGlnaHRXaW5zID09PSAnbnVtYmVyJyA/IHBhcnNlZC5saWdodFdpbnMgOiAwLFxuICAgICAgZGFya1dpbnM6IHR5cGVvZiBwYXJzZWQuZGFya1dpbnMgPT09ICdudW1iZXInID8gcGFyc2VkLmRhcmtXaW5zIDogMCxcbiAgICB9O1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX1BSRUZTIH07XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNhdmVQcmVmcyhwcmVmczogU2F2ZWRQcmVmcyk6IHZvaWQge1xuICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkocHJlZnMpO1xuICBjb25zdCBwZlN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgaWYgKHBmU3RvcmFnZSAmJiB0eXBlb2YgcGZTdG9yYWdlLnNldCA9PT0gJ2Z1bmN0aW9uJykge1xuICAgIHBmU3RvcmFnZS5zZXQoU1RPUkFHRV9LRVksIHNlcmlhbGl6ZWQpLmNhdGNoKCgpID0+IHtcbiAgICAgIHNhZmVMb2NhbFNldChTVE9SQUdFX0tFWSwgc2VyaWFsaXplZCk7XG4gICAgfSk7XG4gIH0gZWxzZSB7XG4gICAgc2FmZUxvY2FsU2V0KFNUT1JBR0VfS0VZLCBzZXJpYWxpemVkKTtcbiAgfVxufVxuIiwgImV4cG9ydCB0eXBlIEZhY3Rpb24gPSAnbGlnaHQnIHwgJ2RhcmsnO1xuXG5leHBvcnQgdHlwZSBQaWVjZVJvbGUgPSAnSycgfCAnUScgfCAnUicgfCAnQicgfCAnTicgfCAnUCc7XG5cbmV4cG9ydCB0eXBlIEdhbWVTdGF0dXMgPVxuICB8ICdwbGF5aW5nJ1xuICB8ICdjaGVjaydcbiAgfCAnY2hlY2ttYXRlJ1xuICB8ICdraW5nX2NhcHR1cmVkJ1xuICB8ICdzdGFsZW1hdGUnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFBpZWNlIHtcbiAgaWQ6IHN0cmluZztcbiAgZmFjdGlvbjogRmFjdGlvbjtcbiAgcm9sZTogUGllY2VSb2xlO1xuICBoYXNNb3ZlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTcXVhcmVQb3Mge1xuICByb3c6IG51bWJlcjsgLy8gMCA9IHJhbmsgOCAodG9wKSwgNyA9IHJhbmsgMSAoYm90dG9tKVxuICBjb2w6IG51bWJlcjsgLy8gMCA9IGZpbGUgQSAobGVmdCksIDcgPSBmaWxlIEggKHJpZ2h0KVxufVxuXG5leHBvcnQgaW50ZXJmYWNlIENoZXNzTW92ZSB7XG4gIGZyb206IFNxdWFyZVBvcztcbiAgdG86IFNxdWFyZVBvcztcbiAgcGllY2U6IFBpZWNlO1xuICBjYXB0dXJlZD86IFBpZWNlO1xuICBpc0VuUGFzc2FudD86IGJvb2xlYW47XG4gIGlzQ2FzdGxlPzogJ2tpbmdzaWRlJyB8ICdxdWVlbnNpZGUnO1xuICBwcm9tb3Rpb24/OiBQaWVjZVJvbGU7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGllY2VNZXRhIHtcbiAgc2VycGVudE5hbWU6IHN0cmluZztcbiAgcm9sZU5hbWU6IHN0cmluZztcbiAgYmFkZ2U6IFBpZWNlUm9sZTtcbiAgdGV4dHVyZUtleTogc3RyaW5nO1xuICBtb3ZlSGludDogc3RyaW5nO1xuICB2YWx1ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEZhY3Rpb25NZXRhIHtcbiAgaWQ6IEZhY3Rpb247XG4gIG5hbWU6IHN0cmluZztcbiAgc2hvcnROYW1lOiBzdHJpbmc7XG4gIHByaW1hcnlIZXg6IHN0cmluZztcbiAgcHJpbWFyeUludDogbnVtYmVyO1xuICBhY2NlbnRIZXg6IHN0cmluZztcbiAgYWNjZW50SW50OiBudW1iZXI7XG4gIHBhbmVsQmc6IG51bWJlcjtcbiAgYmFkZ2VCZzogbnVtYmVyO1xufVxuXG5leHBvcnQgY29uc3QgRkFDVElPTl9JTkZPOiBSZWNvcmQ8RmFjdGlvbiwgRmFjdGlvbk1ldGE+ID0ge1xuICBsaWdodDoge1xuICAgIGlkOiAnbGlnaHQnLFxuICAgIG5hbWU6ICdDWUJFUiBDT05TVFJJQ1RPUicsXG4gICAgc2hvcnROYW1lOiAnQ09OU1RSSUNUT1InLFxuICAgIHByaW1hcnlIZXg6ICcjMzhmNmZmJyxcbiAgICBwcmltYXJ5SW50OiAweDM4ZjZmZixcbiAgICBhY2NlbnRIZXg6ICcjZmZkMTY2JyxcbiAgICBhY2NlbnRJbnQ6IDB4ZmZkMTY2LFxuICAgIHBhbmVsQmc6IDB4MDkxNjI4LFxuICAgIGJhZGdlQmc6IDB4MGMyNDNhLFxuICB9LFxuICBkYXJrOiB7XG4gICAgaWQ6ICdkYXJrJyxcbiAgICBuYW1lOiAnTkVPTiBWRU5PTScsXG4gICAgc2hvcnROYW1lOiAnVkVOT00nLFxuICAgIHByaW1hcnlIZXg6ICcjZmYzZGYwJyxcbiAgICBwcmltYXJ5SW50OiAweGZmM2RmMCxcbiAgICBhY2NlbnRIZXg6ICcjMmJmZjg4JyxcbiAgICBhY2NlbnRJbnQ6IDB4MmJmZjg4LFxuICAgIHBhbmVsQmc6IDB4MWEwYTI4LFxuICAgIGJhZGdlQmc6IDB4MmEwZjNjLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFBJRUNFX0NBVEFMT0c6IFJlY29yZDxGYWN0aW9uLCBSZWNvcmQ8UGllY2VSb2xlLCBQaWVjZU1ldGE+PiA9IHtcbiAgbGlnaHQ6IHtcbiAgICBLOiB7XG4gICAgICBzZXJwZW50TmFtZTogJ0FwZXggU2VycGVudCcsXG4gICAgICByb2xlTmFtZTogJ0tpbmcnLFxuICAgICAgYmFkZ2U6ICdLJyxcbiAgICAgIHRleHR1cmVLZXk6ICdsaWdodF9raW5nJyxcbiAgICAgIG1vdmVIaW50OiAnMSBzcSBhbnkgZGlyZWN0aW9uJyxcbiAgICAgIHZhbHVlOiAwLFxuICAgIH0sXG4gICAgUToge1xuICAgICAgc2VycGVudE5hbWU6ICdSZWdhbCBDb2lsJyxcbiAgICAgIHJvbGVOYW1lOiAnUXVlZW4nLFxuICAgICAgYmFkZ2U6ICdRJyxcbiAgICAgIHRleHR1cmVLZXk6ICdsaWdodF9xdWVlbicsXG4gICAgICBtb3ZlSGludDogJ0FueSBsaW5lIG9yIGRpYWdvbmFsJyxcbiAgICAgIHZhbHVlOiA5LFxuICAgIH0sXG4gICAgUjoge1xuICAgICAgc2VycGVudE5hbWU6ICdUaXRhbiBCaW5kZXInLFxuICAgICAgcm9sZU5hbWU6ICdSb29rJyxcbiAgICAgIGJhZGdlOiAnUicsXG4gICAgICB0ZXh0dXJlS2V5OiAnbGlnaHRfcm9vaycsXG4gICAgICBtb3ZlSGludDogJ1N0cmFpZ2h0IGxpbmVzJyxcbiAgICAgIHZhbHVlOiA1LFxuICAgIH0sXG4gICAgQjoge1xuICAgICAgc2VycGVudE5hbWU6ICdDcmltc29uIFNjYWxlJyxcbiAgICAgIHJvbGVOYW1lOiAnQmlzaG9wJyxcbiAgICAgIGJhZGdlOiAnQicsXG4gICAgICB0ZXh0dXJlS2V5OiAnbGlnaHRfYmlzaG9wJyxcbiAgICAgIG1vdmVIaW50OiAnRGlhZ29uYWxzJyxcbiAgICAgIHZhbHVlOiAzLFxuICAgIH0sXG4gICAgTjoge1xuICAgICAgc2VycGVudE5hbWU6ICdDeWJlciBTdHJpa2VyJyxcbiAgICAgIHJvbGVOYW1lOiAnS25pZ2h0JyxcbiAgICAgIGJhZGdlOiAnTicsXG4gICAgICB0ZXh0dXJlS2V5OiAnbGlnaHRfa25pZ2h0JyxcbiAgICAgIG1vdmVIaW50OiAnTC1zaGFwZSBqdW1wJyxcbiAgICAgIHZhbHVlOiAzLFxuICAgIH0sXG4gICAgUDoge1xuICAgICAgc2VycGVudE5hbWU6ICdOZW9uIFJ1bm5lcicsXG4gICAgICByb2xlTmFtZTogJ1Bhd24nLFxuICAgICAgYmFkZ2U6ICdQJyxcbiAgICAgIHRleHR1cmVLZXk6ICdsaWdodF9wYXduJyxcbiAgICAgIG1vdmVIaW50OiAnMSBmb3J3YXJkLCBkaWFnIGF0dGFjaycsXG4gICAgICB2YWx1ZTogMSxcbiAgICB9LFxuICB9LFxuICBkYXJrOiB7XG4gICAgSzoge1xuICAgICAgc2VycGVudE5hbWU6ICdTb3ZlcmVpZ24gVmlwZXInLFxuICAgICAgcm9sZU5hbWU6ICdLaW5nJyxcbiAgICAgIGJhZGdlOiAnSycsXG4gICAgICB0ZXh0dXJlS2V5OiAnZGFya19raW5nJyxcbiAgICAgIG1vdmVIaW50OiAnMSBzcSBhbnkgZGlyZWN0aW9uJyxcbiAgICAgIHZhbHVlOiAwLFxuICAgIH0sXG4gICAgUToge1xuICAgICAgc2VycGVudE5hbWU6ICdFbXByZXNzIEZhbmcnLFxuICAgICAgcm9sZU5hbWU6ICdRdWVlbicsXG4gICAgICBiYWRnZTogJ1EnLFxuICAgICAgdGV4dHVyZUtleTogJ2RhcmtfcXVlZW4nLFxuICAgICAgbW92ZUhpbnQ6ICdBbnkgbGluZSBvciBkaWFnb25hbCcsXG4gICAgICB2YWx1ZTogOSxcbiAgICB9LFxuICAgIFI6IHtcbiAgICAgIHNlcnBlbnROYW1lOiAnQWJ5c3NhbCBDb2lsJyxcbiAgICAgIHJvbGVOYW1lOiAnUm9vaycsXG4gICAgICBiYWRnZTogJ1InLFxuICAgICAgdGV4dHVyZUtleTogJ2Rhcmtfcm9vaycsXG4gICAgICBtb3ZlSGludDogJ1N0cmFpZ2h0IGxpbmVzJyxcbiAgICAgIHZhbHVlOiA1LFxuICAgIH0sXG4gICAgQjoge1xuICAgICAgc2VycGVudE5hbWU6ICdQcmlzbSBTZXJwZW50JyxcbiAgICAgIHJvbGVOYW1lOiAnQmlzaG9wJyxcbiAgICAgIGJhZGdlOiAnQicsXG4gICAgICB0ZXh0dXJlS2V5OiAnZGFya19iaXNob3AnLFxuICAgICAgbW92ZUhpbnQ6ICdEaWFnb25hbHMnLFxuICAgICAgdmFsdWU6IDMsXG4gICAgfSxcbiAgICBOOiB7XG4gICAgICBzZXJwZW50TmFtZTogJ1NoYWRvdyBTdHJpa2VyJyxcbiAgICAgIHJvbGVOYW1lOiAnS25pZ2h0JyxcbiAgICAgIGJhZGdlOiAnTicsXG4gICAgICB0ZXh0dXJlS2V5OiAnZGFya19rbmlnaHQnLFxuICAgICAgbW92ZUhpbnQ6ICdMLXNoYXBlIGp1bXAnLFxuICAgICAgdmFsdWU6IDMsXG4gICAgfSxcbiAgICBQOiB7XG4gICAgICBzZXJwZW50TmFtZTogJ1NwYXJrIEhhdGNobGluZycsXG4gICAgICByb2xlTmFtZTogJ1Bhd24nLFxuICAgICAgYmFkZ2U6ICdQJyxcbiAgICAgIHRleHR1cmVLZXk6ICdkYXJrX3Bhd24nLFxuICAgICAgbW92ZUhpbnQ6ICcxIGZvcndhcmQsIGRpYWcgYXR0YWNrJyxcbiAgICAgIHZhbHVlOiAxLFxuICAgIH0sXG4gIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcbiAgc2NvcmU6IG51bWJlcjtcbiAgbGl2ZXM6IG51bWJlcjtcbiAgcGxheWVyOiB7IHJvdzogbnVtYmVyOyBjb2w6IG51bWJlcjsgZmFjdGlvbjogRmFjdGlvbiB9IHwgbnVsbDtcbiAgdHVybjogRmFjdGlvbjtcbiAgc3RhdHVzOiBHYW1lU3RhdHVzO1xuICB3aW5uZXI6IEZhY3Rpb24gfCBudWxsO1xuICBtb3ZlQ291bnQ6IG51bWJlcjtcbiAgc2VsZWN0ZWQ6IFNxdWFyZVBvcyB8IG51bGw7XG4gIGxlZ2FsTW92ZUNvdW50OiBudW1iZXI7XG4gIGxpZ2h0V2luczogbnVtYmVyO1xuICBkYXJrV2luczogbnVtYmVyO1xuICBtdXRlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90O1xuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZDtcbiAgcGF1c2UoKTogdm9pZDtcbiAgcmVzdW1lKCk6IHZvaWQ7XG4gIHN0YXJ0TWF0Y2goKTogdm9pZDtcbiAgdHJ5TW92ZShmcm9tUm93OiBudW1iZXIsIGZyb21Db2w6IG51bWJlciwgdG9Sb3c6IG51bWJlciwgdG9Db2w6IG51bWJlcik6IGJvb2xlYW47XG4gIHNlbGVjdFNxdWFyZShyb3c6IG51bWJlciwgY29sOiBudW1iZXIpOiB2b2lkO1xufVxuXG5kZWNsYXJlIGdsb2JhbCB7XG4gIGludGVyZmFjZSBXaW5kb3cge1xuICAgIGdhbWU/OiBHYW1lSGFuZGxlO1xuICAgIHBpbGxvd2ZvcnQ/OiB7XG4gICAgICBzdG9yYWdlPzoge1xuICAgICAgICBnZXQ/OiAoa2V5OiBzdHJpbmcpID0+IFByb21pc2U8c3RyaW5nIHwgbnVsbD47XG4gICAgICAgIHNldD86IChrZXk6IHN0cmluZywgdmFsdWU6IHN0cmluZykgPT4gUHJvbWlzZTx2b2lkPjtcbiAgICAgIH07XG4gICAgICBnYW1lcGFkPzoge1xuICAgICAgICBzZXRDb250cm9scz86IChjb25maWc6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICB9O1xuICAgICAgbXVsdGlwbGF5ZXI/OiB1bmtub3duO1xuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDV1osTUFBTSxrQkFBTixNQUFzQjtBQUFBLElBQ25CO0FBQUEsSUFDQSxNQUFxQztBQUFBLElBQ3JDLFFBQWlCO0FBQUEsSUFDakIsV0FBb0I7QUFBQSxJQUU1QixZQUFZLE9BQXFCLGNBQXVCO0FBQ3RELFdBQUssUUFBUTtBQUNiLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVPLFVBQW1CO0FBQ3hCLGFBQU8sS0FBSztBQUFBLElBQ2Q7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixVQUFJLEtBQUssVUFBVTtBQUNqQixZQUFJLENBQUMsS0FBSyxTQUFTLEtBQUssT0FBTyxDQUFDLEtBQUssSUFBSSxXQUFXO0FBQ2xELGVBQUssSUFBSSxLQUFLO0FBQUEsUUFDaEI7QUFDQTtBQUFBLE1BQ0Y7QUFDQSxXQUFLLFdBQVc7QUFFaEIsWUFBTSxLQUFLLEtBQUssTUFBTTtBQUN0QixVQUFJLE1BQU0sYUFBYSxJQUFJO0FBQ3pCLGNBQU0sTUFBTyxHQUF5QztBQUN0RCxZQUFJLE9BQU8sSUFBSSxVQUFVLGFBQWE7QUFDcEMsY0FBSSxPQUFPLEVBQUUsTUFBTSxNQUFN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Q3BDLFdBQUssYUFBYSxVQUFVLFlBQVksSUFBSSxLQUFLLFFBQVEsR0FBSTtBQUFBLElBQy9EO0FBQUEsRUFDRjs7O0FENTREQSxpQkFBZSxPQUFzQjtBQUVuQyxRQUFJLFNBQVMsU0FBUyxTQUFTLE1BQU0sT0FBTztBQUMxQyxVQUFJO0FBQ0YsY0FBTSxRQUFRLEtBQUs7QUFBQSxVQUNqQixTQUFTLE1BQU07QUFBQSxVQUNmLElBQUksUUFBUSxDQUFDLFlBQVksV0FBVyxTQUFTLElBQUksQ0FBQztBQUFBLFFBQ3BELENBQUM7QUFBQSxNQUNILFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLFVBQU0sYUFBYSxJQUFJLFdBQVc7QUFFbEMsVUFBTSxPQUFPLElBQUksZUFBQUksUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxNQUNWO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxVQUFVO0FBQUEsSUFDcEIsQ0FBQztBQUdELFFBQUksS0FBSyxRQUFRO0FBQ2YsV0FBSyxPQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3RELFVBQUUsZUFBZTtBQUFBLE1BQ25CLENBQUM7QUFBQSxJQUNIO0FBR0EsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLFdBQVcsaUJBQWlCO0FBQUEsTUFDckM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsbUJBQVcsUUFBUSxPQUFPO0FBQUEsTUFDNUI7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxZQUFZO0FBQUEsTUFDL0I7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxZQUFZO0FBQUEsTUFDaEM7QUFBQSxNQUNBLGFBQWE7QUFDWCxtQkFBVyxXQUFXO0FBQUEsTUFDeEI7QUFBQSxNQUNBLFFBQVEsU0FBaUIsU0FBaUIsT0FBZSxPQUFlO0FBQ3RFLGVBQU8sV0FBVyxjQUFjLFNBQVMsU0FBUyxPQUFPLEtBQUs7QUFBQSxNQUNoRTtBQUFBLE1BQ0EsYUFBYSxLQUFhLEtBQWE7QUFDckMsbUJBQVcsbUJBQW1CLEtBQUssR0FBRztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJtZXRhIiwgInJhd0JvYXJkIiwgInRpbGVTaXplIiwgImJvYXJkU2l6ZSIsICJib2FyZFgiLCAiYm9hcmRZIiwgIlBoYXNlciJdCn0K

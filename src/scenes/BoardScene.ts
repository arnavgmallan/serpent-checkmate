import Phaser from 'phaser';
import { AudioController } from '../audio';
import { ChessEngine, squareName } from '../chess';
import { loadPrefs, savePrefs } from '../platform';
import {
  ChessMove,
  FACTION_INFO,
  Faction,
  GameStateSnapshot,
  PIECE_CATALOG,
  Piece,
  SquarePos,
} from '../types';

interface PieceVisual {
  piece: Piece;
  row: number;
  col: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  badgeBg: Phaser.GameObjects.Rectangle;
  badgeText: Phaser.GameObjects.Text;
}

interface BoardMetrics {
  w: number;
  h: number;
  isPortrait: boolean;
  boardX: number;
  boardY: number;
  boardSize: number;
  tileSize: number;
  topBarH: number;
  margin: number;
  leftPanelX: number;
  leftPanelY: number;
  leftPanelW: number;
  leftPanelH: number;
  rightPanelX: number;
  rightPanelY: number;
  rightPanelW: number;
  rightPanelH: number;
}

interface ButtonObj {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  width: number;
  height: number;
  accentColor: number;
  fillColor: number;
  hovered: boolean;
  onClick: () => void;
}

export class BoardScene extends Phaser.Scene {
  public engine = new ChessEngine();
  private audio!: AudioController;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private selected: SquarePos | null = null;
  private legalMoves: ChessMove[] = [];
  private isAnimatingMove = false;
  private pulseTime = 0;

  // Saved stats & prefs
  private lightWins = 0;
  private darkWins = 0;
  private muted = false;

  // Optional keyboard / gamepad cursor
  private cursorPos: SquarePos = { row: 6, col: 4 };
  private cursorActive = false;
  private gpCooldown = 0;

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private scanlineOverlay!: Phaser.GameObjects.Graphics;
  private boardGfx!: Phaser.GameObjects.Graphics;
  private highlightGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private coordLabels: Phaser.GameObjects.Text[] = [];
  private pieceVisuals = new Map<string, PieceVisual>();
  private boardHitZone!: Phaser.GameObjects.Zone;

  // HUD elements
  private hudRoot!: Phaser.GameObjects.Container;
  private topBarBg!: Phaser.GameObjects.Graphics;
  private topTitleText!: Phaser.GameObjects.Text;
  private turnBannerBg!: Phaser.GameObjects.Graphics;
  private turnBannerText!: Phaser.GameObjects.Text;
  private muteBtn!: ButtonObj;
  private resetBtn!: ButtonObj;

  // Faction panels
  private darkPanelBg!: Phaser.GameObjects.Graphics;
  private darkIcon!: Phaser.GameObjects.Image;
  private darkTitleText!: Phaser.GameObjects.Text;
  private darkStatusText!: Phaser.GameObjects.Text;
  private darkWinsText!: Phaser.GameObjects.Text;
  private darkCapturedContainer!: Phaser.GameObjects.Container;

  private lightPanelBg!: Phaser.GameObjects.Graphics;
  private lightIcon!: Phaser.GameObjects.Image;
  private lightTitleText!: Phaser.GameObjects.Text;
  private lightStatusText!: Phaser.GameObjects.Text;
  private lightWinsText!: Phaser.GameObjects.Text;
  private lightCapturedContainer!: Phaser.GameObjects.Container;

  // Selected piece intel readout
  private intelBg!: Phaser.GameObjects.Graphics;
  private intelSprite!: Phaser.GameObjects.Image;
  private intelNameText!: Phaser.GameObjects.Text;
  private intelRoleText!: Phaser.GameObjects.Text;
  private intelHintText!: Phaser.GameObjects.Text;

  // Floating event toast (Check!, Capture!, Promoted!)
  private toastContainer!: Phaser.GameObjects.Container;
  private toastBg!: Phaser.GameObjects.Graphics;
  private toastText!: Phaser.GameObjects.Text;
  private toastTween: Phaser.Tweens.Tween | null = null;

  // Title overlay
  private titleOverlay!: Phaser.GameObjects.Container;
  private titleDim!: Phaser.GameObjects.Rectangle;
  private titleCardBg!: Phaser.GameObjects.Graphics;
  private titleHeading!: Phaser.GameObjects.Text;
  private titleSub!: Phaser.GameObjects.Text;
  private titleLightImg!: Phaser.GameObjects.Image;
  private titleDarkImg!: Phaser.GameObjects.Image;
  private titleVsText!: Phaser.GameObjects.Text;
  private titleLightLabel!: Phaser.GameObjects.Text;
  private titleDarkLabel!: Phaser.GameObjects.Text;
  private titleHintText!: Phaser.GameObjects.Text;
  private startBtn!: ButtonObj;

  // Victory / Gameover overlay
  private victoryOverlay!: Phaser.GameObjects.Container;
  private victoryDim!: Phaser.GameObjects.Rectangle;
  private victoryCardBg!: Phaser.GameObjects.Graphics;
  private victoryHeader!: Phaser.GameObjects.Text;
  private victorySub!: Phaser.GameObjects.Text;
  private victoryEmblem!: Phaser.GameObjects.Image;
  private victoryStats!: Phaser.GameObjects.Text;
  private playAgainBtn!: ButtonObj;

  // Particles
  private sparks: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: number;
    radius: number;
  }> = [];

  private metrics!: BoardMetrics;
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'BoardScene' });
  }

  public init(): void {
    this.screen = 'title';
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

  public preload(): void {
    this.load.image('cyber_grid_bg', 'assets/backgrounds/cyber_grid_bg.png');

    const roles = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
    for (const side of ['light', 'dark']) {
      for (const role of roles) {
        const key = `${side}_${role}`;
        this.load.image(key, `assets/sprites/${key}.png`);
      }
    }

    this.load.audio('bgm_arcade', 'assets/audio/bgm_arcade.mp3');
    this.load.audio('sfx_select', 'assets/audio/sfx_select.wav');
    this.load.audio('sfx_move', 'assets/audio/sfx_move.wav');
    this.load.audio('sfx_capture', 'assets/audio/sfx_capture.wav');
    this.load.audio('sfx_check', 'assets/audio/sfx_check.wav');
    this.load.audio('sfx_promote', 'assets/audio/sfx_promote.wav');
    this.load.audio('sfx_victory', 'assets/audio/sfx_victory.wav');
    this.load.audio('sfx_invalid', 'assets/audio/sfx_invalid.wav');
  }

  public create(): void {
    this.audio = new AudioController(this, this.muted);

    // Hydrate saved preferences without blocking boot
    loadPrefs().then((prefs) => {
      this.muted = prefs.muted;
      this.lightWins = prefs.lightWins;
      this.darkWins = prefs.darkWins;
      this.audio.setMuted(this.muted);
      this.refreshMuteButtonLabel();
      this.refreshHudText();
    });

    // Background
    this.bgImage = this.add.image(0, 0, 'cyber_grid_bg').setOrigin(0.5).setDepth(0);
    this.scanlineOverlay = this.add.graphics().setDepth(1);

    // Board graphics & hit zone
    this.boardGfx = this.add.graphics().setDepth(10);
    this.highlightGfx = this.add.graphics().setDepth(12);
    this.fxGfx = this.add.graphics().setDepth(35);

    this.boardHitZone = this.add
      .zone(0, 0, 100, 100)
      .setOrigin(0, 0)
      .setDepth(25)
      .setInteractive({ useHandCursor: true });

    this.boardHitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      if (this.screen !== 'playing' || this.isAnimatingMove) return;
      this.cursorActive = false;
      const col = Math.floor((pointer.x - this.metrics.boardX) / this.metrics.tileSize);
      const row = Math.floor((pointer.y - this.metrics.boardY) / this.metrics.tileSize);
      if (row >= 0 && row < 8 && col >= 0 && col < 8) {
        this.handleSquareTap(row, col);
      }
    });

    // Coordinate labels (8 files + 8 ranks)
    for (let i = 0; i < 16; i++) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'SilkscreenBold, monospace',
          fontSize: '12px',
          color: '#6e8ec4',
        })
        .setOrigin(0.5)
        .setDepth(11);
      this.coordLabels.push(txt);
    }

    // Create HUD, overlays, and initial pieces
    this.buildHud();
    this.buildToast();
    this.buildTitleOverlay();
    this.buildVictoryOverlay();
    this.rebuildPiecesFromBoard();
    this.setupKeyboardInput();

    // Layout for current viewport & register resize handler
    this.applyLayout(this.scale.width, this.scale.height);
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
        this.onResizeBound = undefined;
      }
      this.audio.destroy();
    });

    this.refreshHudText();
    this.refreshIntelPanel(null);
    this.updateOverlayVisibility();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.pulseTime += dt;

    // Update particles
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

    // Redraw pulsing board highlights when playing
    if (this.screen === 'playing') {
      this.drawHighlights();
      this.pollGamepad(dt);
    }
  }

  public simStep(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds / 0.016));
    for (let i = 0; i < steps; i++) {
      this.update(0, 16);
    }
  }

  public getStateSnapshot(): GameStateSnapshot {
    const activeKing = this.engine.findKing(this.engine.turn);
    return {
      screen: this.screen,
      score:
        this.engine.capturedBy.light.length + this.engine.capturedBy.dark.length,
      lives: this.engine.isGameOver() ? 0 : 1,
      player: activeKing
        ? { row: activeKing.row, col: activeKing.col, faction: this.engine.turn }
        : null,
      turn: this.engine.turn,
      status: this.engine.status,
      winner: this.engine.winner,
      moveCount: this.engine.moveHistory.length,
      selected: this.selected ? { ...this.selected } : null,
      legalMoveCount: this.legalMoves.length,
      lightWins: this.lightWins,
      darkWins: this.darkWins,
      muted: this.muted,
    };
  }

  public startMatch(): void {
    this.audio.unlockAndStartBgm();
    this.engine.reset();
    this.selected = null;
    this.legalMoves = [];
    this.isAnimatingMove = false;
    this.screen = 'playing';
    this.rebuildPiecesFromBoard();
    this.updateOverlayVisibility();
    this.drawBoard();
    this.drawHighlights();
    this.refreshHudText();
    this.refreshCapturedTrays();
    this.refreshIntelPanel(null);
    this.audio.playSfx('sfx_select', 0.55);
  }

  public tryMoveDirect(
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number,
  ): boolean {
    if (this.screen !== 'playing') return false;
    const move = this.engine.makeMove(fromRow, fromCol, toRow, toCol);
    if (!move) return false;
    this.selected = null;
    this.legalMoves = [];
    this.executeMoveVisuals(move, true);
    return true;
  }

  public selectSquareDirect(row: number, col: number): void {
    if (this.screen !== 'playing') return;
    this.handleSquareTap(row, col);
  }

  private setupKeyboardInput(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    kb.on('keydown', (event: KeyboardEvent) => {
      this.audio.unlockAndStartBgm();

      if (this.screen === 'title') {
        if (event.code === 'Enter' || event.code === 'Space') {
          this.startMatch();
        }
        return;
      }

      if (this.screen === 'gameover') {
        if (event.code === 'Enter' || event.code === 'Space') {
          this.startMatch();
        }
        return;
      }

      if (this.isAnimatingMove) return;

      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.cursorActive = true;
        this.cursorPos.row = (this.cursorPos.row + 7) % 8;
        this.audio.playSfx('sfx_select', 0.25);
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        this.cursorActive = true;
        this.cursorPos.row = (this.cursorPos.row + 1) % 8;
        this.audio.playSfx('sfx_select', 0.25);
      } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
        this.cursorActive = true;
        this.cursorPos.col = (this.cursorPos.col + 7) % 8;
        this.audio.playSfx('sfx_select', 0.25);
      } else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
        this.cursorActive = true;
        this.cursorPos.col = (this.cursorPos.col + 1) % 8;
        this.audio.playSfx('sfx_select', 0.25);
      } else if (event.code === 'Enter' || event.code === 'Space') {
        this.cursorActive = true;
        this.handleSquareTap(this.cursorPos.row, this.cursorPos.col);
      } else if (event.code === 'Escape') {
        this.selected = null;
        this.legalMoves = [];
        this.refreshIntelPanel(null);
      }
    });
  }

  private pollGamepad(dt: number): void {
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
      this.audio.playSfx('sfx_select', 0.25);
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

  private handleSquareTap(row: number, col: number): void {
    const clickedPiece = this.engine.getPiece(row, col);

    // 1. If a piece is already selected, check if tapping a legal destination
    if (this.selected) {
      const targetMove = this.legalMoves.find(
        (m) => m.to.row === row && m.to.col === col,
      );
      if (targetMove) {
        const executed = this.engine.makeMove(
          this.selected.row,
          this.selected.col,
          row,
          col,
        );
        if (executed) {
          this.selected = null;
          this.legalMoves = [];
          this.executeMoveVisuals(executed, false);
          return;
        }
      }

      // Clicking same square deselects
      if (this.selected.row === row && this.selected.col === col) {
        this.selected = null;
        this.legalMoves = [];
        this.syncPiecePositions(false);
        this.refreshIntelPanel(null);
        this.drawHighlights();
        return;
      }
    }

    // 2. Selecting own faction's piece
    if (clickedPiece && clickedPiece.faction === this.engine.turn) {
      this.selected = { row, col };
      this.legalMoves = this.engine.getLegalMoves(row, col);
      this.audio.playSfx('sfx_select', 0.5);
      this.syncPiecePositions(false);
      this.refreshIntelPanel(clickedPiece);
      this.drawHighlights();
      return;
    }

    // 3. Tapping an enemy piece without a valid capture just inspects it
    if (clickedPiece) {
      this.selected = null;
      this.legalMoves = [];
      this.syncPiecePositions(false);
      this.refreshIntelPanel(clickedPiece);
      this.audio.playSfx('sfx_invalid', 0.35);
      this.drawHighlights();
      return;
    }

    // 4. Empty non-legal square clears selection
    if (this.selected) {
      this.selected = null;
      this.legalMoves = [];
      this.syncPiecePositions(false);
      this.refreshIntelPanel(null);
      this.drawHighlights();
    }
  }

  private executeMoveVisuals(move: ChessMove, instant: boolean): void {
    const visual = this.pieceVisuals.get(move.piece.id);
    const dest = this.tileCenter(move.to.row, move.to.col);

    // Remove captured piece visual
    if (move.captured) {
      const capVis = this.pieceVisuals.get(move.captured.id);
      if (capVis) {
        const capPos = this.tileCenter(capVis.row, capVis.col);
        this.spawnBurst(
          capPos.x,
          capPos.y,
          FACTION_INFO[move.piece.faction].primaryInt,
          20,
        );
        capVis.container.destroy();
        this.pieceVisuals.delete(move.captured.id);
      }
    }

    // Handle castling rook visual
    if (move.isCastle) {
      const rankRow = move.from.row;
      const rookToCol = move.isCastle === 'kingside' ? 5 : 3;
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
              ease: 'Cubic.Out',
            });
          }
        }
      }
    }

    const finalizeMove = (): void => {
      this.isAnimatingMove = false;
      if (visual) {
        visual.row = move.to.row;
        visual.col = move.to.col;
        visual.container.setPosition(dest.x, dest.y);
        visual.container.setDepth(20);

        // Pawn promotion visual swap
        if (move.promotion) {
          const newMeta = PIECE_CATALOG[move.piece.faction][move.promotion];
          visual.piece.role = move.promotion;
          visual.sprite.setTexture(newMeta.textureKey);
          visual.badgeText.setText(newMeta.badge);
          this.updatePieceScale(visual);
          this.spawnBurst(dest.x, dest.y, 0xffd166, 26);
        }
      }

      // Trigger SFX, juice, and status messages
      if (this.engine.isGameOver()) {
        this.audio.playSfx('sfx_victory', 0.65);
        this.cameras.main.shake(160, 0.006);
        if (this.engine.winner === 'light') {
          this.lightWins++;
          savePrefs({
            muted: this.muted,
            lightWins: this.lightWins,
            darkWins: this.darkWins,
          });
        } else if (this.engine.winner === 'dark') {
          this.darkWins++;
          savePrefs({
            muted: this.muted,
            lightWins: this.lightWins,
            darkWins: this.darkWins,
          });
        }
        this.screen = 'gameover';
        this.refreshVictoryOverlay();
        this.updateOverlayVisibility();
      } else if (this.engine.status === 'check') {
        this.audio.playSfx('sfx_check', 0.6);
        this.cameras.main.shake(110, 0.004);
        this.showToast('CHECK!', '#ff4d6d');
      } else if (move.promotion) {
        this.audio.playSfx('sfx_promote', 0.6);
        this.showToast('PROMOTED TO QUEEN!', '#ffd166');
      } else if (move.captured) {
        this.audio.playSfx('sfx_capture', 0.58);
        this.cameras.main.shake(90, 0.003);
        const capMeta = PIECE_CATALOG[move.captured.faction][move.captured.role];
        this.showToast(`CAPTURED ${capMeta.serpentName.toUpperCase()}!`, FACTION_INFO[move.piece.faction].primaryHex);
      } else if (move.isCastle) {
        this.audio.playSfx('sfx_move', 0.55);
        this.showToast('CASTLE!', FACTION_INFO[move.piece.faction].primaryHex);
      } else {
        this.audio.playSfx('sfx_move', 0.52);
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
        ease: 'Cubic.Out',
        onComplete: finalizeMove,
      });
    } else {
      finalizeMove();
    }
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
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
        radius: 2.5 + Math.random() * 3.5,
      });
    }
  }

  private rebuildPiecesFromBoard(): void {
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

        const badgeBg = this.add
          .rectangle(0, 0, 18, 16, fInfo.badgeBg, 0.92)
          .setStrokeStyle(1.5, fInfo.primaryInt, 0.95);
        const badgeText = this.add
          .text(0, 0, meta.badge, {
            fontFamily: 'SilkscreenBold, monospace',
            fontSize: '11px',
            color: fInfo.primaryHex,
          })
          .setOrigin(0.5);

        container.add([sprite, badgeBg, badgeText]);

        this.pieceVisuals.set(piece.id, {
          piece,
          row: r,
          col: c,
          container,
          sprite,
          badgeBg,
          badgeText,
        });
      }
    }

    if (this.metrics) {
      this.syncPiecePositions(true);
    }
  }

  private updatePieceScale(vis: PieceVisual): void {
    const ts = this.metrics.tileSize;
    const heightFactor = vis.piece.role === 'P' ? 0.78 : 0.88;
    const scale = (ts * heightFactor) / 256;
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

  private syncPiecePositions(updateScale: boolean): void {
    for (const vis of this.pieceVisuals.values()) {
      const pos = this.tileCenter(vis.row, vis.col);
      const isSelected =
        this.selected &&
        this.selected.row === vis.row &&
        this.selected.col === vis.col;
      vis.container.setPosition(pos.x, pos.y - (isSelected ? 4 : 0));
      if (updateScale) {
        this.updatePieceScale(vis);
      }
    }
  }

  private tileCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: this.metrics.boardX + (col + 0.5) * this.metrics.tileSize,
      y: this.metrics.boardY + (row + 0.5) * this.metrics.tileSize,
    };
  }

  private createButton(
    text: string,
    width: number,
    height: number,
    accentColor: number,
    fillColor: number,
    fontSize: string,
    onClick: () => void,
    depth = 45,
  ): ButtonObj {
    const container = this.add.container(0, 0).setDepth(depth);
    const bg = this.add.graphics();
    const label = this.add
      .text(0, 0, text, {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize,
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const hitZone = this.add
      .zone(0, 0, width, height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    container.add([bg, label, hitZone]);

    const btn: ButtonObj = {
      container,
      bg,
      label,
      hitZone,
      width,
      height,
      accentColor,
      fillColor,
      hovered: false,
      onClick,
    };

    this.redrawButton(btn);

    hitZone.on('pointerover', () => {
      btn.hovered = true;
      this.redrawButton(btn);
    });
    hitZone.on('pointerout', () => {
      btn.hovered = false;
      this.redrawButton(btn);
    });
    hitZone.on('pointerdown', () => {
      this.audio.unlockAndStartBgm();
      btn.onClick();
    });

    return btn;
  }

  private redrawButton(btn: ButtonObj): void {
    const { bg, width: w, height: h, accentColor, fillColor, hovered } = btn;
    bg.clear();
    bg.fillStyle(fillColor, hovered ? 0.96 : 0.86);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    bg.lineStyle(hovered ? 2.5 : 2, accentColor, hovered ? 1 : 0.85);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
    btn.hitZone.setSize(w, h);
  }

  private buildHud(): void {
    this.hudRoot = this.add.container(0, 0).setDepth(40);
    this.topBarBg = this.add.graphics();
    this.topTitleText = this.add
      .text(0, 0, 'SERPENT CHECKMATE', {
        fontFamily: 'PressStart2P, monospace',
        fontSize: '14px',
        color: '#38f6ff',
        stroke: '#090d20',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);

    this.turnBannerBg = this.add.graphics();
    this.turnBannerText = this.add
      .text(0, 0, '', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.muteBtn = this.createButton(
      'SFX: ON',
      84,
      30,
      0x38f6ff,
      0x0d1b36,
      '12px',
      () => {
        this.muted = this.audio.toggleMute();
        savePrefs({
          muted: this.muted,
          lightWins: this.lightWins,
          darkWins: this.darkWins,
        });
        this.refreshMuteButtonLabel();
        if (!this.muted) this.audio.playSfx('sfx_select', 0.45);
      },
      45,
    );

    this.resetBtn = this.createButton(
      'RESET',
      74,
      30,
      0xff3df0,
      0x220d36,
      '12px',
      () => {
        this.startMatch();
      },
      45,
    );

    // Dark Faction Panel (Neon Venom)
    this.darkPanelBg = this.add.graphics();
    this.darkIcon = this.add.image(0, 0, 'dark_king').setOrigin(0.5);
    this.darkTitleText = this.add
      .text(0, 0, 'NEON VENOM', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '14px',
        color: FACTION_INFO.dark.primaryHex,
      })
      .setOrigin(0, 0.5);
    this.darkStatusText = this.add
      .text(0, 0, 'WAITING', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '11px',
        color: '#b49cc9',
      })
      .setOrigin(0, 0.5);
    this.darkWinsText = this.add
      .text(0, 0, 'WINS: 0', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '11px',
        color: FACTION_INFO.dark.accentHex,
      })
      .setOrigin(0, 0.5);
    this.darkCapturedContainer = this.add.container(0, 0);

    // Light Faction Panel (Cyber Constrictor)
    this.lightPanelBg = this.add.graphics();
    this.lightIcon = this.add.image(0, 0, 'light_king').setOrigin(0.5);
    this.lightTitleText = this.add
      .text(0, 0, 'CYBER CONSTRICTOR', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '14px',
        color: FACTION_INFO.light.primaryHex,
      })
      .setOrigin(0, 0.5);
    this.lightStatusText = this.add
      .text(0, 0, 'YOUR TURN', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '11px',
        color: '#a8e9ff',
      })
      .setOrigin(0, 0.5);
    this.lightWinsText = this.add
      .text(0, 0, 'WINS: 0', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '11px',
        color: FACTION_INFO.light.accentHex,
      })
      .setOrigin(0, 0.5);
    this.lightCapturedContainer = this.add.container(0, 0);

    // Piece Intel Panel
    this.intelBg = this.add.graphics();
    this.intelSprite = this.add.image(0, 0, 'light_king').setOrigin(0.5).setVisible(false);
    this.intelNameText = this.add
      .text(0, 0, 'SELECT A SERPENT', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '12px',
        color: '#d6e6ff',
      })
      .setOrigin(0, 0.5);
    this.intelRoleText = this.add
      .text(0, 0, '2P LOCAL CHESS', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '11px',
        color: '#88a8d8',
      })
      .setOrigin(0, 0.5);
    this.intelHintText = this.add
      .text(0, 0, 'Tap a piece to see moves', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '10px',
        color: '#7a94bd',
      })
      .setOrigin(0, 0.5);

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
      this.intelHintText,
    ]);
  }

  private buildToast(): void {
    this.toastContainer = this.add.container(0, 0).setDepth(55).setAlpha(0);
    this.toastBg = this.add.graphics();
    this.toastText = this.add
      .text(0, 0, '', {
        fontFamily: 'PressStart2P, monospace',
        fontSize: '14px',
        color: '#ffffff',
        stroke: '#060814',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.toastContainer.add([this.toastBg, this.toastText]);
  }

  private showToast(message: string, colorHex: string): void {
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
    this.toastBg.fillStyle(0x070b1a, 0.92);
    this.toastBg.fillRoundedRect(-tw / 2, -th / 2, tw, th, 8);
    this.toastBg.lineStyle(2, Phaser.Display.Color.HexStringToColor(colorHex).color, 0.95);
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
      ease: 'Back.Out',
      onComplete: () => {
        this.toastTween = this.tweens.add({
          targets: this.toastContainer,
          alpha: 0,
          delay: 950,
          duration: 320,
          ease: 'Sine.In',
        });
      },
    });
  }

  private buildTitleOverlay(): void {
    this.titleOverlay = this.add.container(0, 0).setDepth(80);
    this.titleDim = this.add.rectangle(0, 0, 100, 100, 0x040610, 0.72).setOrigin(0, 0);
    this.titleCardBg = this.add.graphics();

    this.titleHeading = this.add
      .text(0, 0, 'SERPENT\nCHECKMATE', {
        fontFamily: 'PressStart2P, monospace',
        fontSize: '30px',
        color: '#38f6ff',
        align: 'center',
        lineSpacing: 10,
        stroke: '#ff3df0',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.titleSub = this.add
      .text(0, 0, '2-PLAYER NEON SERPENT CHESS', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '14px',
        color: '#ffd166',
        align: 'center',
      })
      .setOrigin(0.5);

    this.titleLightImg = this.add.image(0, 0, 'light_king').setOrigin(0.5);
    this.titleDarkImg = this.add.image(0, 0, 'dark_king').setOrigin(0.5);

    this.titleVsText = this.add
      .text(0, 0, 'VS', {
        fontFamily: 'PressStart2P, monospace',
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#ff3df0',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.titleLightLabel = this.add
      .text(0, 0, 'CYBER\nCONSTRICTOR', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '11px',
        color: '#38f6ff',
        align: 'center',
      })
      .setOrigin(0.5);

    this.titleDarkLabel = this.add
      .text(0, 0, 'NEON\nVENOM', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '11px',
        color: '#ff3df0',
        align: 'center',
      })
      .setOrigin(0.5);

    this.titleHintText = this.add
      .text(0, 0, 'LOCAL 2-PLAYER • PASS & PLAY • NO AI', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '11px',
        color: '#9db8e0',
        align: 'center',
      })
      .setOrigin(0.5);

    this.startBtn = this.createButton(
      'PLAY MATCH',
      210,
      48,
      0x2bff88,
      0x0c2824,
      '16px',
      () => this.startMatch(),
      85,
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
      this.startBtn.container,
    ]);
  }

  private buildVictoryOverlay(): void {
    this.victoryOverlay = this.add.container(0, 0).setDepth(90);
    this.victoryDim = this.add.rectangle(0, 0, 100, 100, 0x040610, 0.78).setOrigin(0, 0);
    this.victoryCardBg = this.add.graphics();

    this.victoryHeader = this.add
      .text(0, 0, 'CHECKMATE!', {
        fontFamily: 'PressStart2P, monospace',
        fontSize: '26px',
        color: '#ffd166',
        align: 'center',
        stroke: '#090d20',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.victoryEmblem = this.add.image(0, 0, 'light_king').setOrigin(0.5);

    this.victorySub = this.add
      .text(0, 0, 'CYBER CONSTRICTOR WINS!', {
        fontFamily: 'SilkscreenBold, monospace',
        fontSize: '16px',
        color: '#38f6ff',
        align: 'center',
      })
      .setOrigin(0.5);

    this.victoryStats = this.add
      .text(0, 0, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '12px',
        color: '#c2d8f8',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5);

    this.playAgainBtn = this.createButton(
      'PLAY AGAIN',
      210,
      46,
      0x38f6ff,
      0x0c2238,
      '16px',
      () => this.startMatch(),
      95,
    );

    this.victoryOverlay.add([
      this.victoryDim,
      this.victoryCardBg,
      this.victoryHeader,
      this.victoryEmblem,
      this.victorySub,
      this.victoryStats,
      this.playAgainBtn.container,
    ]);
  }

  private updateOverlayVisibility(): void {
    this.titleOverlay.setVisible(this.screen === 'title');
    this.victoryOverlay.setVisible(this.screen === 'gameover');
  }

  private refreshVictoryOverlay(): void {
    const winner = this.engine.winner;
    const isStalemate = this.engine.status === 'stalemate' || !winner;

    if (isStalemate) {
      this.victoryHeader.setText('STALEMATE');
      this.victoryHeader.setColor('#ffd166');
      this.victorySub.setText('DRAW — NO LEGAL MOVES');
      this.victorySub.setColor('#c8daf5');
      this.victoryEmblem.setTexture('light_king');
    } else {
      const fInfo = FACTION_INFO[winner];
      this.victoryHeader.setText(
        this.engine.status === 'king_captured' ? 'KING CAPTURED!' : 'CHECKMATE!',
      );
      this.victoryHeader.setColor('#ffd166');
      this.victorySub.setText(`${fInfo.name} WINS!`);
      this.victorySub.setColor(fInfo.primaryHex);
      this.victoryEmblem.setTexture(winner === 'light' ? 'light_king' : 'dark_king');
    }

    this.victoryStats.setText(
      `MOVES: ${this.engine.moveHistory.length}   |   CONSTRICTOR ${this.lightWins} - ${this.darkWins} VENOM`,
    );

    if (this.metrics) {
      this.layoutVictoryOverlay();
    }
  }

  private refreshMuteButtonLabel(): void {
    this.muteBtn.label.setText(this.muted ? 'SFX: OFF' : 'SFX: ON');
    this.muteBtn.accentColor = this.muted ? 0x6c7a99 : 0x38f6ff;
    this.redrawButton(this.muteBtn);
  }

  private refreshHudText(): void {
    const active = this.engine.turn;
    const fInfo = FACTION_INFO[active];
    const inCheck = this.engine.status === 'check';

    if (this.engine.isGameOver()) {
      this.turnBannerText.setText(
        this.engine.winner
          ? `${FACTION_INFO[this.engine.winner].shortName} VICTORY`
          : 'STALEMATE DRAW',
      );
      this.turnBannerText.setColor('#ffd166');
    } else if (inCheck) {
      this.turnBannerText.setText(`${fInfo.shortName} IN CHECK!`);
      this.turnBannerText.setColor('#ff4d6d');
    } else {
      this.turnBannerText.setText(`${fInfo.shortName} TURN`);
      this.turnBannerText.setColor(fInfo.primaryHex);
    }

    this.darkStatusText.setText(
      active === 'dark' && !this.engine.isGameOver()
        ? inCheck
          ? 'IN CHECK!'
          : 'YOUR TURN'
        : 'WAITING',
    );
    this.darkStatusText.setColor(
      active === 'dark' ? (inCheck ? '#ff4d6d' : '#2bff88') : '#8d79a8',
    );
    this.darkWinsText.setText(`WINS: ${this.darkWins}`);

    this.lightStatusText.setText(
      active === 'light' && !this.engine.isGameOver()
        ? inCheck
          ? 'IN CHECK!'
          : 'YOUR TURN'
        : 'WAITING',
    );
    this.lightStatusText.setColor(
      active === 'light' ? (inCheck ? '#ff4d6d' : '#ffd166') : '#6d8fb0',
    );
    this.lightWinsText.setText(`WINS: ${this.lightWins}`);

    if (this.metrics) {
      this.drawHudChrome();
    }
  }

  private refreshIntelPanel(piece: Piece | null): void {
    if (!piece) {
      this.intelSprite.setVisible(false);
      const last = this.engine.lastMove;
      if (last) {
        const meta = PIECE_CATALOG[last.piece.faction][last.piece.role];
        this.intelNameText.setText(`LAST: ${meta.serpentName.toUpperCase()}`);
        this.intelNameText.setColor(FACTION_INFO[last.piece.faction].primaryHex);
        this.intelRoleText.setText(
          `${squareName(last.from.row, last.from.col)} → ${squareName(last.to.row, last.to.col)}`,
        );
        this.intelHintText.setText('Tap your serpent to move');
      } else {
        this.intelNameText.setText('SERPENT INTEL');
        this.intelNameText.setColor('#d6e6ff');
        this.intelRoleText.setText('2P LOCAL CHESS');
        this.intelHintText.setText('Tap a piece to see moves');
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

  private refreshCapturedTrays(): void {
    this.populateCapturedContainer(this.darkCapturedContainer, this.engine.capturedBy.dark, 'dark');
    this.populateCapturedContainer(this.lightCapturedContainer, this.engine.capturedBy.light, 'light');
  }

  private populateCapturedContainer(
    container: Phaser.GameObjects.Container,
    pieces: Piece[],
    capturer: Faction,
  ): void {
    container.removeAll(true);
    if (!this.metrics) return;

    const { isPortrait, leftPanelW } = this.metrics;
    const iconSize = isPortrait ? 20 : 24;
    const gap = 3;
    const maxCols = isPortrait
      ? Math.max(6, Math.floor((this.metrics.w - 200) / (iconSize + gap)))
      : Math.max(4, Math.floor((leftPanelW - 24) / (iconSize + gap)));

    pieces.forEach((p, idx) => {
      const meta = PIECE_CATALOG[p.faction][p.role];
      const col = idx % maxCols;
      const row = Math.floor(idx / maxCols);
      const img = this.add.image(
        col * (iconSize + gap) + iconSize / 2,
        row * (iconSize + gap) + iconSize / 2,
        meta.textureKey,
      );
      img.setScale(iconSize / 256);
      img.setOrigin(0.5);
      container.add(img);
    });

    if (pieces.length === 0) {
      const emptyTxt = this.add.text(0, 4, 'NO CAPTURES YET', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '10px',
        color: capturer === 'dark' ? '#6c5385' : '#4b6e8f',
      });
      container.add(emptyTxt);
    }
  }

  private computeMetrics(w: number, h: number): BoardMetrics {
    const isPortrait = h > w * 1.05 || w < 660;
    const margin = Math.max(10, Math.min(18, Math.floor(Math.min(w, h) * 0.018)));
    const topBarH = isPortrait ? 44 : Math.max(44, Math.min(54, Math.round(h * 0.075)));

    if (isPortrait) {
      const stripH = Math.max(66, Math.min(82, Math.round(h * 0.105)));
      const intelH = 42;
      const availBoardH = h - topBarH - stripH * 2 - intelH - margin * 5 - 24;
      const availBoardW = w - margin * 2 - 24;
      const rawBoard = Math.max(224, Math.min(availBoardW, availBoardH));
      const tileSize = Math.floor(rawBoard / 8);
      const boardSize = tileSize * 8;

      const boardX = Math.round((w - boardSize) / 2);
      const darkY = topBarH + margin;
      const boardY = Math.round(
        darkY + stripH + margin + Math.max(10, (availBoardH - boardSize) / 2),
      );
      const lightY = boardY + boardSize + 18 + margin;

      return {
        w,
        h,
        isPortrait: true,
        boardX,
        boardY,
        boardSize,
        tileSize,
        topBarH,
        margin,
        leftPanelX: margin,
        leftPanelY: darkY,
        leftPanelW: w - margin * 2,
        leftPanelH: stripH,
        rightPanelX: margin,
        rightPanelY: lightY,
        rightPanelW: w - margin * 2,
        rightPanelH: stripH,
      };
    }

    // Landscape layout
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
      rightPanelH: panelH,
    };
  }

  private applyLayout(w: number, h: number): void {
    this.metrics = this.computeMetrics(w, h);
    const m = this.metrics;

    // Background cover
    const bgTex = this.textures.get('cyber_grid_bg').getSourceImage() as HTMLImageElement;
    if (bgTex && bgTex.width && bgTex.height) {
      const scale = Math.max(w / bgTex.width, h / bgTex.height);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale).setAlpha(0.78);
    }

    // Subtle CRT scanlines
    this.scanlineOverlay.clear();
    this.scanlineOverlay.fillStyle(0x000000, 0.12);
    for (let y = 0; y < h; y += 4) {
      this.scanlineOverlay.fillRect(0, y, w, 1);
    }

    // Board hit zone
    this.boardHitZone
      .setPosition(m.boardX, m.boardY)
      .setSize(m.boardSize, m.boardSize);

    // Coordinate labels
    const coordSize = Math.max(10, Math.min(13, Math.round(m.tileSize * 0.2)));
    for (let i = 0; i < 8; i++) {
      // Files A..H along bottom
      const fileTxt = this.coordLabels[i];
      fileTxt.setText(String.fromCharCode(65 + i));
      fileTxt.setFontSize(`${coordSize}px`);
      fileTxt.setPosition(
        m.boardX + (i + 0.5) * m.tileSize,
        m.boardY + m.boardSize + 10,
      );

      // Ranks 8..1 along left
      const rankTxt = this.coordLabels[8 + i];
      rankTxt.setText(String(8 - i));
      rankTxt.setFontSize(`${coordSize}px`);
      rankTxt.setPosition(
        m.boardX - 10,
        m.boardY + (i + 0.5) * m.tileSize,
      );
    }

    // Layout HUD elements
    this.layoutHud();
    this.drawBoard();
    this.drawHighlights();
    this.syncPiecePositions(true);
    this.refreshCapturedTrays();
    this.layoutTitleOverlay();
    this.layoutVictoryOverlay();
  }

  private layoutHud(): void {
    const m = this.metrics;

    // Top bar elements
    const compactTitle = m.w < 520;
    this.topTitleText.setFontSize(compactTitle ? '10px' : m.w < 840 ? '12px' : '14px');
    this.topTitleText.setPosition(m.margin, m.topBarH / 2);

    this.resetBtn.container.setPosition(m.w - m.margin - this.resetBtn.width / 2, m.topBarH / 2);
    this.muteBtn.container.setPosition(
      this.resetBtn.container.x - this.resetBtn.width / 2 - 8 - this.muteBtn.width / 2,
      m.topBarH / 2,
    );

    const turnVisible = !m.isPortrait;
    this.turnBannerText.setVisible(turnVisible);
    this.turnBannerBg.setVisible(turnVisible);
    if (turnVisible) {
      this.turnBannerText.setFontSize(m.w < 860 ? '12px' : '14px');
      this.turnBannerText.setPosition(m.w / 2, m.topBarH / 2);
    }

    if (m.isPortrait) {
      // Portrait top strip: Dark Venom
      const dy = m.leftPanelY;
      this.darkIcon.setPosition(m.leftPanelX + 26, dy + m.leftPanelH / 2).setScale(44 / 256);
      this.darkTitleText
        .setFontSize('12px')
        .setPosition(m.leftPanelX + 54, dy + 19);
      this.darkStatusText
        .setFontSize('10px')
        .setPosition(m.leftPanelX + 54, dy + 37);
      this.darkWinsText
        .setFontSize('10px')
        .setPosition(m.leftPanelX + 54, dy + 53);
      this.darkCapturedContainer.setPosition(m.leftPanelX + 178, dy + 16);

      // Portrait bottom strip: Light Constrictor
      const ly = m.rightPanelY;
      this.lightIcon.setPosition(m.rightPanelX + 26, ly + m.rightPanelH / 2).setScale(44 / 256);
      this.lightTitleText
        .setFontSize('12px')
        .setPosition(m.rightPanelX + 54, ly + 19);
      this.lightStatusText
        .setFontSize('10px')
        .setPosition(m.rightPanelX + 54, ly + 37);
      this.lightWinsText
        .setFontSize('10px')
        .setPosition(m.rightPanelX + 54, ly + 53);
      this.lightCapturedContainer.setPosition(m.rightPanelX + 198, ly + 16);

      // Compact intel strip below Light panel
      const iy = ly + m.rightPanelH + 8;
      this.intelSprite.setPosition(m.rightPanelX + 20, iy + 18).setScale(28 / 256);
      this.intelNameText.setFontSize('11px').setPosition(m.rightPanelX + 42, iy + 11);
      this.intelRoleText.setFontSize('10px').setPosition(m.rightPanelX + 42, iy + 26);
      this.intelHintText.setVisible(false);
    } else {
      // Landscape Left Panel: Dark Venom
      const lx = m.leftPanelX;
      const ly = m.leftPanelY;
      const lw = m.leftPanelW;

      this.darkIcon.setPosition(lx + lw / 2, ly + 44).setScale(56 / 256);
      this.darkTitleText
        .setFontSize(lw < 180 ? '11px' : '13px')
        .setOrigin(0.5, 0.5)
        .setPosition(lx + lw / 2, ly + 86);
      this.darkStatusText
        .setFontSize('11px')
        .setOrigin(0.5, 0.5)
        .setPosition(lx + lw / 2, ly + 108);
      this.darkWinsText
        .setFontSize('11px')
        .setOrigin(0.5, 0.5)
        .setPosition(lx + lw / 2, ly + 128);
      this.darkCapturedContainer.setPosition(lx + 12, ly + 152);

      // Landscape Right Panel: Light Constrictor (top ~62%) + Intel Box (bottom ~34%)
      const rx = m.rightPanelX;
      const ry = m.rightPanelY;
      const rw = m.rightPanelW;
      const lightCardH = Math.round(m.rightPanelH * 0.64);
      const intelY = ry + lightCardH + 12;
      const intelH = m.rightPanelH - lightCardH - 12;

      this.lightIcon.setPosition(rx + rw / 2, ry + 42).setScale(54 / 256);
      this.lightTitleText
        .setFontSize(rw < 185 ? '10px' : '12px')
        .setOrigin(0.5, 0.5)
        .setPosition(rx + rw / 2, ry + 82);
      this.lightStatusText
        .setFontSize('11px')
        .setOrigin(0.5, 0.5)
        .setPosition(rx + rw / 2, ry + 102);
      this.lightWinsText
        .setFontSize('11px')
        .setOrigin(0.5, 0.5)
        .setPosition(rx + rw / 2, ry + 120);
      this.lightCapturedContainer.setPosition(rx + 12, ry + 140);

      // Intel Box
      this.intelSprite.setPosition(rx + 28, intelY + intelH / 2).setScale(44 / 256);
      this.intelNameText
        .setFontSize(rw < 185 ? '10px' : '11px')
        .setOrigin(0, 0.5)
        .setPosition(rx + 56, intelY + intelH * 0.28);
      this.intelRoleText
        .setFontSize('10px')
        .setOrigin(0, 0.5)
        .setPosition(rx + 56, intelY + intelH * 0.52);
      this.intelHintText
        .setVisible(true)
        .setFontSize('9px')
        .setOrigin(0, 0.5)
        .setPosition(rx + 56, intelY + intelH * 0.76);
    }

    this.drawHudChrome();
  }

  private drawHudChrome(): void {
    const m = this.metrics;
    const active = this.engine.turn;
    const over = this.engine.isGameOver();

    // Top bar
    this.topBarBg.clear();
    this.topBarBg.fillStyle(0x060a18, 0.9);
    this.topBarBg.fillRect(0, 0, m.w, m.topBarH);
    this.topBarBg.lineStyle(1.5, 0x263866, 0.9);
    this.topBarBg.lineBetween(0, m.topBarH, m.w, m.topBarH);

    // Center turn banner pill (landscape)
    this.turnBannerBg.clear();
    if (!m.isPortrait) {
      const bw = Math.max(180, this.turnBannerText.width + 32);
      const bh = 28;
      const bx = m.w / 2 - bw / 2;
      const by = (m.topBarH - bh) / 2;
      const borderCol =
        this.engine.status === 'check'
          ? 0xff4d6d
          : FACTION_INFO[active].primaryInt;
      this.turnBannerBg.fillStyle(0x0b1228, 0.94);
      this.turnBannerBg.fillRoundedRect(bx, by, bw, bh, 6);
      this.turnBannerBg.lineStyle(2, borderCol, 0.95);
      this.turnBannerBg.strokeRoundedRect(bx, by, bw, bh, 6);
    }

    // Dark panel
    const darkActive = !over && active === 'dark';
    this.darkPanelBg.clear();
    this.darkPanelBg.fillStyle(FACTION_INFO.dark.panelBg, darkActive ? 0.92 : 0.72);
    this.darkPanelBg.fillRoundedRect(
      m.leftPanelX,
      m.leftPanelY,
      m.leftPanelW,
      m.leftPanelH,
      10,
    );
    this.darkPanelBg.lineStyle(
      darkActive ? 2.5 : 1.5,
      darkActive ? FACTION_INFO.dark.primaryInt : 0x4b2663,
      darkActive ? 1 : 0.75,
    );
    this.darkPanelBg.strokeRoundedRect(
      m.leftPanelX,
      m.leftPanelY,
      m.leftPanelW,
      m.leftPanelH,
      10,
    );

    // Light panel
    const lightActive = !over && active === 'light';
    const lightH = m.isPortrait ? m.rightPanelH : Math.round(m.rightPanelH * 0.64);
    this.lightPanelBg.clear();
    this.lightPanelBg.fillStyle(FACTION_INFO.light.panelBg, lightActive ? 0.92 : 0.72);
    this.lightPanelBg.fillRoundedRect(
      m.rightPanelX,
      m.rightPanelY,
      m.rightPanelW,
      lightH,
      10,
    );
    this.lightPanelBg.lineStyle(
      lightActive ? 2.5 : 1.5,
      lightActive ? FACTION_INFO.light.primaryInt : 0x1f4968,
      lightActive ? 1 : 0.75,
    );
    this.lightPanelBg.strokeRoundedRect(
      m.rightPanelX,
      m.rightPanelY,
      m.rightPanelW,
      lightH,
      10,
    );

    // Intel box
    this.intelBg.clear();
    if (m.isPortrait) {
      const iy = m.rightPanelY + m.rightPanelH + 8;
      this.intelBg.fillStyle(0x091124, 0.86);
      this.intelBg.fillRoundedRect(m.rightPanelX, iy, m.rightPanelW, 36, 8);
      this.intelBg.lineStyle(1.5, 0x2e4a7d, 0.85);
      this.intelBg.strokeRoundedRect(m.rightPanelX, iy, m.rightPanelW, 36, 8);
    } else {
      const intelY = m.rightPanelY + lightH + 12;
      const intelH = m.rightPanelH - lightH - 12;
      this.intelBg.fillStyle(0x091124, 0.86);
      this.intelBg.fillRoundedRect(m.rightPanelX, intelY, m.rightPanelW, intelH, 10);
      this.intelBg.lineStyle(1.5, 0x2e4a7d, 0.85);
      this.intelBg.strokeRoundedRect(m.rightPanelX, intelY, m.rightPanelW, intelH, 10);
    }
  }

  private drawBoard(): void {
    const m = this.metrics;
    const g = this.boardGfx;
    g.clear();

    const bezelPad = 18;
    const activeBorder =
      this.engine.status === 'check'
        ? 0xff4d6d
        : FACTION_INFO[this.engine.turn].primaryInt;

    // Outer neon glow frame
    g.fillStyle(0x050814, 0.94);
    g.fillRoundedRect(
      m.boardX - bezelPad,
      m.boardY - bezelPad,
      m.boardSize + bezelPad * 2,
      m.boardSize + bezelPad * 2,
      12,
    );
    g.lineStyle(3, activeBorder, 0.9);
    g.strokeRoundedRect(
      m.boardX - bezelPad,
      m.boardY - bezelPad,
      m.boardSize + bezelPad * 2,
      m.boardSize + bezelPad * 2,
      12,
    );
    g.lineStyle(1, 0x2a406e, 0.85);
    g.strokeRect(m.boardX - 2, m.boardY - 2, m.boardSize + 4, m.boardSize + 4);

    // 8x8 Cyber tiles
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLightSq = (r + c) % 2 === 0;
        const x = m.boardX + c * m.tileSize;
        const y = m.boardY + r * m.tileSize;

        g.fillStyle(isLightSq ? 0x1a2647 : 0x0d1226, 1);
        g.fillRect(x, y, m.tileSize, m.tileSize);

        // Subtle inner circuit bevel
        g.lineStyle(1, isLightSq ? 0x294173 : 0x162040, 0.55);
        g.strokeRect(x + 1, y + 1, m.tileSize - 2, m.tileSize - 2);
      }
    }
  }

  private drawHighlights(): void {
    const m = this.metrics;
    const g = this.highlightGfx;
    g.clear();

    const pulse = 0.55 + 0.45 * Math.sin(this.pulseTime * 5.2);

    // 1. Last move trace
    if (this.engine.lastMove) {
      const lm = this.engine.lastMove;
      const col = FACTION_INFO[lm.piece.faction].accentInt;
      for (const sq of [lm.from, lm.to]) {
        g.fillStyle(col, 0.14);
        g.fillRect(
          m.boardX + sq.col * m.tileSize,
          m.boardY + sq.row * m.tileSize,
          m.tileSize,
          m.tileSize,
        );
      }
    }

    // 2. King in Check pulsing alarm
    if (this.engine.status === 'check' || this.engine.status === 'checkmate') {
      const kingPos = this.engine.findKing(this.engine.turn);
      if (kingPos) {
        const kx = m.boardX + kingPos.col * m.tileSize;
        const ky = m.boardY + kingPos.row * m.tileSize;
        g.fillStyle(0xff2e55, 0.25 + 0.18 * pulse);
        g.fillRect(kx, ky, m.tileSize, m.tileSize);
        g.lineStyle(3, 0xff4d6d, 0.7 + 0.3 * pulse);
        g.strokeRect(kx + 2, ky + 2, m.tileSize - 4, m.tileSize - 4);
      }
    }

    // 3. Selected square
    if (this.selected) {
      const sx = m.boardX + this.selected.col * m.tileSize;
      const sy = m.boardY + this.selected.row * m.tileSize;
      const selCol = FACTION_INFO[this.engine.turn].primaryInt;
      g.fillStyle(selCol, 0.2);
      g.fillRect(sx, sy, m.tileSize, m.tileSize);
      g.lineStyle(3, selCol, 0.8 + 0.2 * pulse);
      g.strokeRect(sx + 2, sy + 2, m.tileSize - 4, m.tileSize - 4);
    }

    // 4. Legal move destinations
    for (const move of this.legalMoves) {
      const tx = m.boardX + move.to.col * m.tileSize;
      const ty = m.boardY + move.to.row * m.tileSize;
      const cx = tx + m.tileSize / 2;
      const cy = ty + m.tileSize / 2;

      if (move.captured) {
        // Capture target brackets
        g.fillStyle(0xff2e63, 0.2 + 0.12 * pulse);
        g.fillRect(tx + 2, ty + 2, m.tileSize - 4, m.tileSize - 4);
        g.lineStyle(3, 0xff3df0, 0.75 + 0.25 * pulse);
        const br = Math.max(8, m.tileSize * 0.22);
        // 4 corner brackets
        g.lineBetween(tx + 4, ty + 4, tx + 4 + br, ty + 4);
        g.lineBetween(tx + 4, ty + 4, tx + 4, ty + 4 + br);
        g.lineBetween(tx + m.tileSize - 4, ty + 4, tx + m.tileSize - 4 - br, ty + 4);
        g.lineBetween(tx + m.tileSize - 4, ty + 4, tx + m.tileSize - 4, ty + 4 + br);
        g.lineBetween(tx + 4, ty + m.tileSize - 4, tx + 4 + br, ty + m.tileSize - 4);
        g.lineBetween(tx + 4, ty + m.tileSize - 4, tx + 4, ty + m.tileSize - 4 - br);
        g.lineBetween(tx + m.tileSize - 4, ty + m.tileSize - 4, tx + m.tileSize - 4 - br, ty + m.tileSize - 4);
        g.lineBetween(tx + m.tileSize - 4, ty + m.tileSize - 4, tx + m.tileSize - 4, ty + m.tileSize - 4 - br);
      } else {
        // Quiet move neon ring + core dot
        const dotCol = FACTION_INFO[this.engine.turn].accentInt;
        g.lineStyle(2, dotCol, 0.55 + 0.3 * pulse);
        g.strokeCircle(cx, cy, m.tileSize * 0.22);
        g.fillStyle(dotCol, 0.75);
        g.fillCircle(cx, cy, m.tileSize * 0.11);
      }
    }

    // 5. Keyboard / Gamepad cursor reticle
    if (this.cursorActive) {
      const cx = m.boardX + this.cursorPos.col * m.tileSize;
      const cy = m.boardY + this.cursorPos.row * m.tileSize;
      g.lineStyle(2.5, 0xffd166, 0.9);
      g.strokeRect(cx + 3, cy + 3, m.tileSize - 6, m.tileSize - 6);
    }
  }

  private layoutTitleOverlay(): void {
    const { w, h } = this.metrics;
    this.titleDim.setSize(w, h);

    const cardW = Math.min(520, w - 32);
    const cardH = Math.min(420, h - 40);
    const cx = w / 2;
    const cy = h / 2;

    this.titleCardBg.clear();
    this.titleCardBg.fillStyle(0x070b1a, 0.94);
    this.titleCardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
    this.titleCardBg.lineStyle(3, 0x38f6ff, 0.95);
    this.titleCardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
    this.titleCardBg.lineStyle(1.5, 0xff3df0, 0.7);
    this.titleCardBg.strokeRoundedRect(
      cx - cardW / 2 + 6,
      cy - cardH / 2 + 6,
      cardW - 12,
      cardH - 12,
      10,
    );

    const compact = cardW < 380 || cardH < 380;
    this.titleHeading
      .setFontSize(compact ? '18px' : '28px')
      .setPosition(cx, cy - cardH * 0.31);
    this.titleSub
      .setFontSize(compact ? '10px' : '13px')
      .setPosition(cx, cy - cardH * 0.13);

    const iconScale = (compact ? 56 : 84) / 256;
    const spread = Math.min(110, cardW * 0.25);
    this.titleLightImg.setPosition(cx - spread, cy + cardH * 0.02).setScale(iconScale);
    this.titleDarkImg.setPosition(cx + spread, cy + cardH * 0.02).setScale(iconScale);
    this.titleVsText.setFontSize(compact ? '14px' : '18px').setPosition(cx, cy + cardH * 0.02);

    this.titleLightLabel.setPosition(cx - spread, cy + cardH * 0.17);
    this.titleDarkLabel.setPosition(cx + spread, cy + cardH * 0.17);
    this.titleHintText
      .setFontSize(compact ? '9px' : '11px')
      .setPosition(cx, cy + cardH * 0.28);

    this.startBtn.container.setPosition(cx, cy + cardH * 0.40);
  }

  private layoutVictoryOverlay(): void {
    const { w, h } = this.metrics;
    this.victoryDim.setSize(w, h);

    const cardW = Math.min(480, w - 32);
    const cardH = Math.min(360, h - 40);
    const cx = w / 2;
    const cy = h / 2;

    const borderCol = this.engine.winner
      ? FACTION_INFO[this.engine.winner].primaryInt
      : 0xffd166;

    this.victoryCardBg.clear();
    this.victoryCardBg.fillStyle(0x070b1a, 0.95);
    this.victoryCardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);
    this.victoryCardBg.lineStyle(3, borderCol, 0.95);
    this.victoryCardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 14);

    const compact = cardW < 360 || cardH < 340;
    this.victoryHeader
      .setFontSize(compact ? '17px' : '24px')
      .setPosition(cx, cy - cardH * 0.32);
    this.victoryEmblem
      .setPosition(cx, cy - cardH * 0.05)
      .setScale((compact ? 68 : 96) / 256);
    this.victorySub
      .setFontSize(compact ? '12px' : '16px')
      .setPosition(cx, cy + cardH * 0.16);
    this.victoryStats
      .setFontSize(compact ? '10px' : '11px')
      .setPosition(cx, cy + cardH * 0.27);
    this.playAgainBtn.container.setPosition(cx, cy + cardH * 0.40);
  }
}

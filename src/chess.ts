import {
  ChessMove,
  Faction,
  GameStatus,
  Piece,
  PieceRole,
  SquarePos,
} from './types';

export type BoardGrid = (Piece | null)[][];

const BACK_RANK: PieceRole[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];

export function oppositeFaction(f: Faction): Faction {
  return f === 'light' ? 'dark' : 'light';
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function squareName(row: number, col: number): string {
  const file = String.fromCharCode(65 + col);
  const rank = String(8 - row);
  return `${file}${rank}`;
}

export class ChessEngine {
  public board: BoardGrid = [];
  public turn: Faction = 'light';
  public status: GameStatus = 'playing';
  public winner: Faction | null = null;
  public lastMove: ChessMove | null = null;
  public moveHistory: ChessMove[] = [];
  public capturedBy: Record<Faction, Piece[]> = { light: [], dark: [] };
  public enPassantTarget: SquarePos | null = null;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.board = Array.from({ length: 8 }, () => Array<Piece | null>(8).fill(null));
    let idCounter = 1;

    // Dark / Neon Venom at top (rows 0 and 1)
    for (let col = 0; col < 8; col++) {
      this.board[0][col] = {
        id: `d_${idCounter++}`,
        faction: 'dark',
        role: BACK_RANK[col],
        hasMoved: false,
      };
      this.board[1][col] = {
        id: `d_${idCounter++}`,
        faction: 'dark',
        role: 'P',
        hasMoved: false,
      };
    }

    // Light / Cyber Constrictor at bottom (rows 6 and 7)
    for (let col = 0; col < 8; col++) {
      this.board[6][col] = {
        id: `l_${idCounter++}`,
        faction: 'light',
        role: 'P',
        hasMoved: false,
      };
      this.board[7][col] = {
        id: `l_${idCounter++}`,
        faction: 'light',
        role: BACK_RANK[col],
        hasMoved: false,
      };
    }

    this.turn = 'light';
    this.status = 'playing';
    this.winner = null;
    this.lastMove = null;
    this.moveHistory = [];
    this.capturedBy = { light: [], dark: [] };
    this.enPassantTarget = null;
  }

  public getPiece(row: number, col: number): Piece | null {
    if (!inBounds(row, col)) return null;
    return this.board[row][col];
  }

  public findKing(faction: Faction, grid: BoardGrid = this.board): SquarePos | null {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = grid[r][c];
        if (p && p.faction === faction && p.role === 'K') {
          return { row: r, col: c };
        }
      }
    }
    return null;
  }

  public isSquareAttacked(
    row: number,
    col: number,
    byFaction: Faction,
    grid: BoardGrid = this.board,
  ): boolean {
    // 1. Pawn attacks
    const pawnSourceRow = byFaction === 'light' ? row + 1 : row - 1;
    for (const dc of [-1, 1]) {
      const c = col + dc;
      if (inBounds(pawnSourceRow, c)) {
        const p = grid[pawnSourceRow][c];
        if (p && p.faction === byFaction && p.role === 'P') return true;
      }
    }

    // 2. Knight attacks
    const knightOffsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of knightOffsets) {
      const r = row + dr;
      const c = col + dc;
      if (inBounds(r, c)) {
        const p = grid[r][c];
        if (p && p.faction === byFaction && p.role === 'N') return true;
      }
    }

    // 3. King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (inBounds(r, c)) {
          const p = grid[r][c];
          if (p && p.faction === byFaction && p.role === 'K') return true;
        }
      }
    }

    // 4. Rook / Queen orthogonal rays
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const p = grid[r][c];
        if (p) {
          if (p.faction === byFaction && (p.role === 'R' || p.role === 'Q')) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    // 5. Bishop / Queen diagonal rays
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const p = grid[r][c];
        if (p) {
          if (p.faction === byFaction && (p.role === 'B' || p.role === 'Q')) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    return false;
  }

  public isInCheck(faction: Faction, grid: BoardGrid = this.board): boolean {
    const kingPos = this.findKing(faction, grid);
    if (!kingPos) return false;
    return this.isSquareAttacked(kingPos.row, kingPos.col, oppositeFaction(faction), grid);
  }

  private cloneBoard(grid: BoardGrid): BoardGrid {
    return grid.map((row) => row.map((p) => (p ? { ...p } : null)));
  }

  private applyMoveToGrid(grid: BoardGrid, move: ChessMove): void {
    const moving = grid[move.from.row][move.from.col];
    if (!moving) return;

    grid[move.from.row][move.from.col] = null;

    if (move.isEnPassant) {
      grid[move.from.row][move.to.col] = null;
    }

    if (move.isCastle) {
      const rankRow = move.from.row;
      if (move.isCastle === 'kingside') {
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

  private getPseudoLegalMoves(row: number, col: number): ChessMove[] {
    const piece = this.board[row][col];
    if (!piece) return [];

    const moves: ChessMove[] = [];
    const enemy = oppositeFaction(piece.faction);

    const addMove = (
      toRow: number,
      toCol: number,
      extra?: Partial<ChessMove>,
    ): void => {
      const target = this.board[toRow][toCol];
      moves.push({
        from: { row, col },
        to: { row: toRow, col: toCol },
        piece,
        captured: extra?.captured ?? (target ?? undefined),
        ...extra,
      });
    };

    if (piece.role === 'P') {
      const dir = piece.faction === 'light' ? -1 : 1;
      const startRow = piece.faction === 'light' ? 6 : 1;
      const promoRow = piece.faction === 'light' ? 0 : 7;

      // Single forward step
      const oneRow = row + dir;
      if (inBounds(oneRow, col) && !this.board[oneRow][col]) {
        addMove(oneRow, col, {
          promotion: oneRow === promoRow ? 'Q' : undefined,
        });

        // Double forward step from starting rank
        const twoRow = row + dir * 2;
        if (row === startRow && inBounds(twoRow, col) && !this.board[twoRow][col]) {
          addMove(twoRow, col);
        }
      }

      // Diagonal captures + en passant
      for (const dc of [-1, 1]) {
        const c = col + dc;
        if (!inBounds(oneRow, c)) continue;
        const target = this.board[oneRow][c];
        if (target && target.faction === enemy) {
          addMove(oneRow, c, {
            captured: target,
            promotion: oneRow === promoRow ? 'Q' : undefined,
          });
        } else if (
          this.enPassantTarget &&
          this.enPassantTarget.row === oneRow &&
          this.enPassantTarget.col === c
        ) {
          const epVictim = this.board[row][c];
          if (epVictim && epVictim.faction === enemy && epVictim.role === 'P') {
            addMove(oneRow, c, {
              captured: epVictim,
              isEnPassant: true,
            });
          }
        }
      }
      return moves;
    }

    if (piece.role === 'N') {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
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

    if (piece.role === 'K') {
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

      // Castling
      if (!piece.hasMoved && !this.isInCheck(piece.faction)) {
        const homeRow = piece.faction === 'light' ? 7 : 0;
        if (row === homeRow && col === 4) {
          // Kingside
          const kRook = this.board[homeRow][7];
          if (
            kRook &&
            kRook.faction === piece.faction &&
            kRook.role === 'R' &&
            !kRook.hasMoved &&
            !this.board[homeRow][5] &&
            !this.board[homeRow][6] &&
            !this.isSquareAttacked(homeRow, 5, enemy) &&
            !this.isSquareAttacked(homeRow, 6, enemy)
          ) {
            addMove(homeRow, 6, { isCastle: 'kingside' });
          }
          // Queenside
          const qRook = this.board[homeRow][0];
          if (
            qRook &&
            qRook.faction === piece.faction &&
            qRook.role === 'R' &&
            !qRook.hasMoved &&
            !this.board[homeRow][1] &&
            !this.board[homeRow][2] &&
            !this.board[homeRow][3] &&
            !this.isSquareAttacked(homeRow, 3, enemy) &&
            !this.isSquareAttacked(homeRow, 2, enemy)
          ) {
            addMove(homeRow, 2, { isCastle: 'queenside' });
          }
        }
      }
      return moves;
    }

    // Sliding pieces: R, B, Q
    const dirs: [number, number][] = [];
    if (piece.role === 'R' || piece.role === 'Q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    if (piece.role === 'B' || piece.role === 'Q') {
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

  public getLegalMoves(row: number, col: number): ChessMove[] {
    const piece = this.board[row][col];
    if (!piece) return [];

    const pseudo = this.getPseudoLegalMoves(row, col);
    return pseudo.filter((move) => {
      // Direct king capture is always an immediate winning move
      if (move.captured && move.captured.role === 'K') return true;
      const sim = this.cloneBoard(this.board);
      this.applyMoveToGrid(sim, move);
      return !this.isInCheck(piece.faction, sim);
    });
  }

  public getAllLegalMoves(faction: Faction): ChessMove[] {
    const all: ChessMove[] = [];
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

  public isGameOver(): boolean {
    return (
      this.status === 'checkmate' ||
      this.status === 'king_captured' ||
      this.status === 'stalemate'
    );
  }

  public makeMove(
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number,
  ): ChessMove | null {
    if (this.isGameOver()) return null;
    const piece = this.board[fromRow][fromCol];
    if (!piece || piece.faction !== this.turn) return null;

    const legal = this.getLegalMoves(fromRow, fromCol);
    const chosen = legal.find((m) => m.to.row === toRow && m.to.col === toCol);
    if (!chosen) return null;

    const moverFaction = piece.faction;
    const nextFaction = oppositeFaction(moverFaction);

    // Update en passant target
    if (piece.role === 'P' && Math.abs(toRow - fromRow) === 2) {
      this.enPassantTarget = { row: (fromRow + toRow) / 2, col: fromCol };
    } else {
      this.enPassantTarget = null;
    }

    // Record captured piece
    if (chosen.captured) {
      this.capturedBy[moverFaction].push({ ...chosen.captured });
    }

    // Apply move on live board
    this.applyMoveToGrid(this.board, chosen);
    this.lastMove = chosen;
    this.moveHistory.push(chosen);

    // Instant win if enemy King was captured
    if (chosen.captured && chosen.captured.role === 'K') {
      this.status = 'king_captured';
      this.winner = moverFaction;
      return chosen;
    }

    // Switch turn
    this.turn = nextFaction;

    // Evaluate check / checkmate / stalemate for next player
    const opponentInCheck = this.isInCheck(nextFaction);
    const opponentMoves = this.getAllLegalMoves(nextFaction);

    if (opponentMoves.length === 0) {
      if (opponentInCheck) {
        this.status = 'checkmate';
        this.winner = moverFaction;
      } else {
        this.status = 'stalemate';
        this.winner = null;
      }
    } else if (opponentInCheck) {
      this.status = 'check';
    } else {
      this.status = 'playing';
    }

    return chosen;
  }
}

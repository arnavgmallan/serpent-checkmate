export type Faction = 'light' | 'dark';

export type PieceRole = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';

export type GameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'king_captured'
  | 'stalemate';

export interface Piece {
  id: string;
  faction: Faction;
  role: PieceRole;
  hasMoved: boolean;
}

export interface SquarePos {
  row: number; // 0 = rank 8 (top), 7 = rank 1 (bottom)
  col: number; // 0 = file A (left), 7 = file H (right)
}

export interface ChessMove {
  from: SquarePos;
  to: SquarePos;
  piece: Piece;
  captured?: Piece;
  isEnPassant?: boolean;
  isCastle?: 'kingside' | 'queenside';
  promotion?: PieceRole;
}

export interface PieceMeta {
  serpentName: string;
  roleName: string;
  badge: PieceRole;
  textureKey: string;
  moveHint: string;
  value: number;
}

export interface FactionMeta {
  id: Faction;
  name: string;
  shortName: string;
  primaryHex: string;
  primaryInt: number;
  accentHex: string;
  accentInt: number;
  panelBg: number;
  badgeBg: number;
}

export const FACTION_INFO: Record<Faction, FactionMeta> = {
  light: {
    id: 'light',
    name: 'CYBER CONSTRICTOR',
    shortName: 'CONSTRICTOR',
    primaryHex: '#38f6ff',
    primaryInt: 0x38f6ff,
    accentHex: '#ffd166',
    accentInt: 0xffd166,
    panelBg: 0x091628,
    badgeBg: 0x0c243a,
  },
  dark: {
    id: 'dark',
    name: 'NEON VENOM',
    shortName: 'VENOM',
    primaryHex: '#ff3df0',
    primaryInt: 0xff3df0,
    accentHex: '#2bff88',
    accentInt: 0x2bff88,
    panelBg: 0x1a0a28,
    badgeBg: 0x2a0f3c,
  },
};

export const PIECE_CATALOG: Record<Faction, Record<PieceRole, PieceMeta>> = {
  light: {
    K: {
      serpentName: 'Apex Serpent',
      roleName: 'King',
      badge: 'K',
      textureKey: 'light_king',
      moveHint: '1 sq any direction',
      value: 0,
    },
    Q: {
      serpentName: 'Regal Coil',
      roleName: 'Queen',
      badge: 'Q',
      textureKey: 'light_queen',
      moveHint: 'Any line or diagonal',
      value: 9,
    },
    R: {
      serpentName: 'Titan Binder',
      roleName: 'Rook',
      badge: 'R',
      textureKey: 'light_rook',
      moveHint: 'Straight lines',
      value: 5,
    },
    B: {
      serpentName: 'Crimson Scale',
      roleName: 'Bishop',
      badge: 'B',
      textureKey: 'light_bishop',
      moveHint: 'Diagonals',
      value: 3,
    },
    N: {
      serpentName: 'Cyber Striker',
      roleName: 'Knight',
      badge: 'N',
      textureKey: 'light_knight',
      moveHint: 'L-shape jump',
      value: 3,
    },
    P: {
      serpentName: 'Neon Runner',
      roleName: 'Pawn',
      badge: 'P',
      textureKey: 'light_pawn',
      moveHint: '1 forward, diag attack',
      value: 1,
    },
  },
  dark: {
    K: {
      serpentName: 'Sovereign Viper',
      roleName: 'King',
      badge: 'K',
      textureKey: 'dark_king',
      moveHint: '1 sq any direction',
      value: 0,
    },
    Q: {
      serpentName: 'Empress Fang',
      roleName: 'Queen',
      badge: 'Q',
      textureKey: 'dark_queen',
      moveHint: 'Any line or diagonal',
      value: 9,
    },
    R: {
      serpentName: 'Abyssal Coil',
      roleName: 'Rook',
      badge: 'R',
      textureKey: 'dark_rook',
      moveHint: 'Straight lines',
      value: 5,
    },
    B: {
      serpentName: 'Prism Serpent',
      roleName: 'Bishop',
      badge: 'B',
      textureKey: 'dark_bishop',
      moveHint: 'Diagonals',
      value: 3,
    },
    N: {
      serpentName: 'Shadow Striker',
      roleName: 'Knight',
      badge: 'N',
      textureKey: 'dark_knight',
      moveHint: 'L-shape jump',
      value: 3,
    },
    P: {
      serpentName: 'Spark Hatchling',
      roleName: 'Pawn',
      badge: 'P',
      textureKey: 'dark_pawn',
      moveHint: '1 forward, diag attack',
      value: 1,
    },
  },
};

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  player: { row: number; col: number; faction: Faction } | null;
  turn: Faction;
  status: GameStatus;
  winner: Faction | null;
  moveCount: number;
  selected: SquarePos | null;
  legalMoveCount: number;
  lightWins: number;
  darkWins: number;
  muted: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMatch(): void;
  tryMove(fromRow: number, fromCol: number, toRow: number, toCol: number): boolean;
  selectSquare(row: number, col: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get?: (key: string) => Promise<string | null>;
        set?: (key: string, value: string) => Promise<void>;
      };
      gamepad?: {
        setControls?: (config: unknown) => void;
      };
      multiplayer?: unknown;
    };
  }
}

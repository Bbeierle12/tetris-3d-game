export interface Vector3 {
    x: number;
    y: number;
    z: number;
}

export interface CellData {
    id: string;
    color: string;
}

export type Cell = CellData | null;

export interface BoardSnapshot {
    width: number;
    height: number;
    depth: number;
    cells: Cell[][][];
}

export type GamePhase = 'idle' | 'running' | 'paused' | 'gameover';

export interface GameSnapshot {
    phase: GamePhase;
    score: number;
    level: number;
    linesCleared: number;
    activePiece: {
        name: string;
        position: Vector3;
        blocks: Vector3[];
        color: string;
    } | null;
    nextQueue: string[];
}

export interface TetriminoTemplate {
    name: string;
    color: string;
    blocks: readonly Vector3[];
}

export interface GameOptions {
    gravityIntervalMs?: number;
    minGravityIntervalMs?: number;
    previewSize?: number;
    scriptedSequence?: string[];
}
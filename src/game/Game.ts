import type { GameOptions, GameSnapshot, Vector3 } from '../types';
import { getTemplateByName, TETRIMINO_LIBRARY, Tetrimino } from './Tetrimino';
import type { Board } from './Board';
import type { Renderer } from '../renderer/Renderer';

type GamePhase = GameSnapshot['phase'];

export type GameEvent = 
  | { type: 'move'; piece: Tetrimino }
  | { type: 'rotate'; piece: Tetrimino }
  | { type: 'drop'; piece: Tetrimino }
  | { type: 'lock'; piece: Tetrimino; position: Vector3 }
  | { type: 'lineClear'; count: number; yPositions: number[] }
  | { type: 'levelUp'; level: number }
  | { type: 'gameOver' }
  | { type: 'hold'; piece: Tetrimino }
  | { type: 'combo'; combo: number; score: number };

type GameEventListener = (event: GameEvent) => void;

const DEFAULT_GRAVITY_MS = 1000;
const DEFAULT_MIN_GRAVITY_MS = 120;
const DEFAULT_PREVIEW_SIZE = 3;

const SCORE_PER_PLANE = 100;

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

class Game {
    private readonly board: Board;
    private readonly renderer?: Renderer;
    private readonly options: Required<GameOptions>;

    private state: GamePhase = 'idle';
    private score = 0;
    private level = 1;
    private linesCleared = 0;

    private activePiece: Tetrimino | null = null;
    private heldPiece: Tetrimino | null = null;
    private holdLocked = false;
    private readonly nextQueue: Tetrimino[] = [];
    private bag: string[] = [];
    
    private combo = 0;
    private lastClearWasCombo = false;

    private gravityAccumulator = 0;
    private lastTick: number | null = null;

    private scriptedSequence: string[];
    
    private eventListeners: GameEventListener[] = [];

    constructor(board: Board, renderer?: Renderer, options: GameOptions = {}) {
        this.board = board;
        this.renderer = renderer;
        this.options = {
            gravityIntervalMs: options.gravityIntervalMs ?? DEFAULT_GRAVITY_MS,
            minGravityIntervalMs: options.minGravityIntervalMs ?? DEFAULT_MIN_GRAVITY_MS,
            previewSize: options.previewSize ?? DEFAULT_PREVIEW_SIZE,
            scriptedSequence: options.scriptedSequence ?? [],
        };
        this.scriptedSequence = [...this.options.scriptedSequence];
    }

    public start(): void {
        this.reset();
        this.state = 'running';
        this.refillQueue();
        this.spawnNextPiece();
    }

    public stop(): void {
        if (this.state === 'running') {
            this.state = 'paused';
        }
    }

    public resume(): void {
        if (this.state === 'paused') {
            this.state = 'running';
            this.lastTick = null;
        }
    }

    public reset(): void {
        this.board.reset();
        this.state = 'idle';
        this.score = 0;
        this.level = 1;
        this.linesCleared = 0;
        this.activePiece = null;
        this.heldPiece = null;
        this.holdLocked = false;
        this.nextQueue.length = 0;
        this.bag = [];
        this.combo = 0;
        this.lastClearWasCombo = false;
        this.gravityAccumulator = 0;
        this.lastTick = null;
            this.scriptedSequence.length = 0;
            this.scriptedSequence.push(...this.options.scriptedSequence);
    }

    public update(deltaMs?: number): void {
        if (this.state !== 'running' || !this.activePiece) {
            return;
        }

        const elapsed = this.resolveDelta(deltaMs);
        if (elapsed <= 0) {
            return;
        }

        this.gravityAccumulator += elapsed;

        const gravityInterval = this.currentGravityInterval();

        while (this.gravityAccumulator >= gravityInterval && this.activePiece) {
            this.gravityAccumulator -= gravityInterval;
            const moved = this.tryMoveActive({ y: 1 });
            if (!moved) {
                this.lockActivePiece();
            }
        }
    }

    public hardDrop(): void {
        if (this.state !== 'running' || !this.activePiece) {
            return;
        }
        while (this.tryMoveActive({ y: 1 })) {
            // continue dropping until collision
        }
        this.emit({ type: 'drop', piece: this.activePiece });
        this.lockActivePiece();
    }

    public moveActiveLeft(): boolean {
        const moved = this.tryMoveActive({ x: -1 });
        if (moved && this.activePiece) {
            this.emit({ type: 'move', piece: this.activePiece });
        }
        return moved;
    }

    public moveActiveRight(): boolean {
        const moved = this.tryMoveActive({ x: 1 });
        if (moved && this.activePiece) {
            this.emit({ type: 'move', piece: this.activePiece });
        }
        return moved;
    }

    public moveActiveForward(): boolean {
        const moved = this.tryMoveActive({ z: -1 });
        if (moved && this.activePiece) {
            this.emit({ type: 'move', piece: this.activePiece });
        }
        return moved;
    }

    public moveActiveBackward(): boolean {
        const moved = this.tryMoveActive({ z: 1 });
        if (moved && this.activePiece) {
            this.emit({ type: 'move', piece: this.activePiece });
        }
        return moved;
    }

    public moveActiveUp(): boolean {
        const moved = this.tryMoveActive({ y: -1 });
        if (moved && this.activePiece) {
            this.emit({ type: 'move', piece: this.activePiece });
        }
        return moved;
    }

    public softDrop(): void {
        if (this.state !== 'running') {
            return;
        }
        if (!this.tryMoveActive({ y: 1 })) {
            this.lockActivePiece();
        }
    }

    public rotateActive(axis: 'x' | 'y' | 'z', direction: 1 | -1 = 1): boolean {
        if (!this.activePiece || this.state !== 'running') {
            return false;
        }
        this.activePiece.rotate(axis, direction);
        if (this.board.collides(this.activePiece)) {
            this.activePiece.rotate(axis, direction === 1 ? -1 : 1);
            return false;
        }
        this.emit({ type: 'rotate', piece: this.activePiece });
        return true;
    }

  public holdPiece(): boolean {
    if (!this.activePiece || this.holdLocked || this.state !== 'running') {
      return false;
    }

    const currentPiece = this.activePiece;
    
    if (this.heldPiece) {
      // Swap with held piece
      const temp = this.heldPiece;
      this.heldPiece = new Tetrimino(
        getTemplateByName(currentPiece.name),
        { x: 0, y: 0, z: 0 }
      );
      
      // Spawn the previously held piece
      const spawnPosition = this.computeSpawnPosition(temp);
      temp.position = spawnPosition;
      
      if (this.board.collides(temp)) {
        // Can't swap if held piece doesn't fit
        return false;
      }
      
      this.activePiece = temp;
    } else {
      // First hold - store piece and spawn next
      this.heldPiece = new Tetrimino(
        getTemplateByName(currentPiece.name),
        { x: 0, y: 0, z: 0 }
      );
      
      if (!this.spawnNextPiece()) {
        this.state = 'gameover';
        this.emit({ type: 'gameOver' });
        return false;
      }
    }
    
    this.holdLocked = true;
    this.emit({ type: 'hold', piece: this.heldPiece! });
    return true;
  }

  public getActiveTetrimino(): Tetrimino | null {
    return this.activePiece;
  }

  public getHeldPiece(): Tetrimino | null {
    return this.heldPiece;
  }

  public getGhostPosition(): Vector3[] {
    if (!this.activePiece) {
      return [];
    }

    const ghost = this.activePiece.clone();
    while (!this.board.collides(ghost, { y: 1 })) {
      ghost.move({ y: 1 });
    }
    return ghost.getTransformedBlocks();
  }

  public getState(): GameSnapshot {
    return {
      phase: this.state,
      score: this.score,
      level: this.level,
      linesCleared: this.linesCleared,
      activePiece: this.activePiece
        ? {
            name: this.activePiece.name,
            position: { ...this.activePiece.position },
            blocks: this.activePiece.getTransformedBlocks(),
            color: this.activePiece.color,
          }
        : null,
      nextQueue: this.nextQueue.map((piece) => piece.name),
    };
  }

  public isGameOver(): boolean {
        return this.state === 'gameover';
    }

    public getBoard(): Board {
        return this.board;
    }

    private resolveDelta(provided?: number): number {
        if (typeof provided === 'number') {
            return provided;
        }
        const now = performance.now();
        if (this.lastTick === null) {
            this.lastTick = now;
            return 0;
        }
        const delta = now - this.lastTick;
        this.lastTick = now;
        return delta;
    }

    private tryMoveActive(offset: Partial<Vector3>): boolean {
        if (!this.activePiece) {
            return false;
        }
        if (this.board.collides(this.activePiece, offset)) {
            return false;
        }
        this.activePiece.move(offset);
        return true;
    }

    private lockActivePiece(): void {
        if (!this.activePiece) {
            return;
        }

        const lockPosition = { ...this.activePiece.position };
        this.emit({ type: 'lock', piece: this.activePiece, position: lockPosition });

        this.board.merge(this.activePiece);
        const clearedPlanes = this.board.clearCompletePlanes();
        
        if (clearedPlanes > 0) {
            const oldLevel = this.level;
            
            // Handle combo system
            if (this.lastClearWasCombo) {
                this.combo++;
            } else {
                this.combo = 1;
            }
            this.lastClearWasCombo = true;
            
            // Calculate score with combo multiplier
            const baseScore = SCORE_PER_PLANE * clearedPlanes * this.level;
            const comboBonus = this.combo > 1 ? baseScore * (this.combo - 1) * 0.5 : 0;
            const totalScore = Math.floor(baseScore + comboBonus);
            
            this.linesCleared += clearedPlanes;
            this.score += totalScore;
            this.updateLevel();

            // Emit combo event if combo > 1
            if (this.combo > 1) {
                this.emit({ type: 'combo', combo: this.combo, score: totalScore });
            }

            // Emit line clear event with y positions (approximate)
            const yPositions: number[] = [];
            for (let i = 0; i < clearedPlanes; i++) {
                yPositions.push(lockPosition.y + i);
            }
            this.emit({ type: 'lineClear', count: clearedPlanes, yPositions });

            // Emit level up if level changed
            if (this.level > oldLevel) {
                this.emit({ type: 'levelUp', level: this.level });
            }
        } else {
            // Break combo if no lines cleared
            this.combo = 0;
            this.lastClearWasCombo = false;
        }

        this.activePiece = null;
        this.holdLocked = false;

        if (!this.spawnNextPiece()) {
            this.state = 'gameover';
            this.emit({ type: 'gameOver' });
        }
    }

    private spawnNextPiece(): boolean {
        if (this.nextQueue.length === 0) {
            this.refillQueue();
        }
        const next = this.nextQueue.shift();
        if (!next) {
            return false;
        }

        const spawnPosition = this.computeSpawnPosition(next);
        next.position = spawnPosition;

        if (this.board.collides(next)) {
            this.state = 'gameover';
            return false;
        }

        this.activePiece = next;
        this.refillQueue();
        return true;
    }

    private refillQueue(): void {
        while (this.nextQueue.length < this.options.previewSize) {
            this.nextQueue.push(this.createNextFromBag());
        }
    }

    private createNextFromBag(): Tetrimino {
        const template = this.drawTemplate();
        return new Tetrimino(template, { x: 0, y: 0, z: 0 });
    }

    private drawTemplate() {
        if (this.scriptedSequence.length > 0) {
            return getTemplateByName(this.scriptedSequence.shift()!);
        }

        if (this.bag.length === 0) {
            this.bag = TETRIMINO_LIBRARY.map((entry) => entry.name);
            this.shuffle(this.bag);
        }

        const name = this.bag.shift();
        if (!name) {
            throw new Error('Failed to draw tetrimino from bag.');
        }
        return getTemplateByName(name);
    }

    private computeSpawnPosition(tetrimino: Tetrimino): Vector3 {
        const blocks = tetrimino.getRelativeBlocks();
        const xs = blocks.map((block) => block.x);
        const ys = blocks.map((block) => block.y);
        const zs = blocks.map((block) => block.z);

        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minZ = Math.min(...zs);
        const maxZ = Math.max(...zs);
        const minY = Math.min(...ys);

        const width = maxX - minX + 1;
        const depth = maxZ - minZ + 1;

        const x = clamp(Math.floor((this.board.width - width) / 2) - minX, 0, this.board.width - width);
        const z = clamp(Math.floor((this.board.depth - depth) / 2) - minZ, 0, this.board.depth - depth);
        const y = clamp(0 - minY, 0, this.board.height - 1);

        return { x, y, z };
    }

    private shuffle<T>(items: T[]): void {
        for (let i = items.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
    }

    private updateLevel(): void {
        const derivedLevel = Math.floor(this.linesCleared / 10) + 1;
        this.level = Math.max(1, derivedLevel);
    }

    private currentGravityInterval(): number {
        const target = this.options.gravityIntervalMs - (this.level - 1) * 75;
        return Math.max(this.options.minGravityIntervalMs, target);
    }

    // Event system
    public addEventListener(listener: GameEventListener): void {
        this.eventListeners.push(listener);
    }

    public removeEventListener(listener: GameEventListener): void {
        const index = this.eventListeners.indexOf(listener);
        if (index !== -1) {
            this.eventListeners.splice(index, 1);
        }
    }

    private emit(event: GameEvent): void {
        for (const listener of this.eventListeners) {
            listener(event);
        }
    }
}

export default Game;
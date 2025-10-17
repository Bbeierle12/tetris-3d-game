import type { Cell, BoardSnapshot, Vector3 } from '../types';
import type { Tetrimino } from './Tetrimino';

const createEmptyPlane = (width: number, depth: number): Cell[][] =>
    Array.from({ length: depth }, () => Array.from({ length: width }, () => null));

export class Board {
    public readonly width: number;
    public readonly height: number;
    public readonly depth: number;

    private grid: Cell[][][];

    constructor(width: number, height: number, depth: number) {
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.grid = this.buildGrid();
    }

    private buildGrid(): Cell[][][] {
        return Array.from({ length: this.height }, () => createEmptyPlane(this.width, this.depth));
    }

    public reset(): void {
        this.grid = this.buildGrid();
    }

    public snapshot(): BoardSnapshot {
        return {
            width: this.width,
            height: this.height,
            depth: this.depth,
            cells: this.grid.map((plane) => plane.map((row) => [...row])),
        };
    }

    public isInside(position: Vector3): boolean {
        const { x, y, z } = position;
        return x >= 0 && x < this.width && y >= 0 && y < this.height && z >= 0 && z < this.depth;
    }

    public isCellOccupied(position: Vector3): boolean {
        if (!this.isInside(position)) {
            return true;
        }
        const { x, y, z } = position;
        return Boolean(this.grid[y][z][x]);
    }

    public collides(tetrimino: Tetrimino, offset: Partial<Vector3> = {}): boolean {
        return tetrimino.getTransformedBlocks(offset).some((block) => this.isCellOccupied(block));
    }

    public merge(tetrimino: Tetrimino): void {
        tetrimino.getTransformedBlocks().forEach(({ x, y, z }) => {
            if (!this.isInside({ x, y, z })) {
                throw new Error('Attempted to merge a tetrimino outside of the board bounds.');
            }
            this.grid[y][z][x] = { id: tetrimino.id, color: tetrimino.color };
        });
    }

    public clearCompletePlanes(): number {
        const fullPlanes: number[] = [];

        for (let y = 0; y < this.height; y += 1) {
            let isFull = true;
            for (let z = 0; z < this.depth && isFull; z += 1) {
                for (let x = 0; x < this.width; x += 1) {
                    if (!this.grid[y][z][x]) {
                        isFull = false;
                        break;
                    }
                }
            }
            if (isFull) {
                fullPlanes.push(y);
            }
        }

        if (fullPlanes.length === 0) {
            return 0;
        }

        fullPlanes.sort((a, b) => a - b);

        fullPlanes.forEach((planeIndex, idx) => {
            this.grid.splice(planeIndex - idx, 1);
            this.grid.unshift(createEmptyPlane(this.width, this.depth));
        });

        return fullPlanes.length;
    }

    public getCell(position: Vector3): Cell {
        if (!this.isInside(position)) {
            return null;
        }
        const { x, y, z } = position;
        return this.grid[y][z][x];
    }
}

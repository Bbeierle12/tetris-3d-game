import { TetriminoTemplate, Vector3 } from '../types';

type RotationAxis = 'x' | 'y' | 'z';

const rotateAroundX = (vector: Vector3, direction: 1 | -1): Vector3 =>
    direction === 1
        ? { x: vector.x, y: -vector.z, z: vector.y }
        : { x: vector.x, y: vector.z, z: -vector.y };

const rotateAroundY = (vector: Vector3, direction: 1 | -1): Vector3 =>
    direction === 1
        ? { x: vector.z, y: vector.y, z: -vector.x }
        : { x: -vector.z, y: vector.y, z: vector.x };

const rotateAroundZ = (vector: Vector3, direction: 1 | -1): Vector3 =>
    direction === 1
        ? { x: -vector.y, y: vector.x, z: vector.z }
        : { x: vector.y, y: -vector.x, z: vector.z };

const rotationFns: Record<RotationAxis, (vector: Vector3, direction: 1 | -1) => Vector3> = {
    x: rotateAroundX,
    y: rotateAroundY,
    z: rotateAroundZ,
};

let tetriminoIdCounter = 0;

export class Tetrimino {
    public readonly id: string;
    public readonly name: string;
    public readonly color: string;

        private readonly template: TetriminoTemplate;
        private orientation: Record<RotationAxis, number> = { x: 0, y: 0, z: 0 };

    constructor(template: TetriminoTemplate, position: Vector3) {
        this.template = template;
        this.position = { ...position };
        this.name = template.name;
        this.color = template.color;
        this.id = `${template.name}-${tetriminoIdCounter++}`;
    }

    public position: Vector3;

        public clone(): Tetrimino {
            const clone = new Tetrimino(this.template, { ...this.position });
            (['x', 'y', 'z'] as RotationAxis[]).forEach((axis) => {
                for (let i = 0; i < this.orientation[axis]; i += 1) {
                    clone.rotate(axis, 1);
                }
            });
            return clone;
    }

    public move(offset: Partial<Vector3>): void {
        if (offset.x !== undefined) {
            this.position.x += offset.x;
        }
        if (offset.y !== undefined) {
            this.position.y += offset.y;
        }
        if (offset.z !== undefined) {
            this.position.z += offset.z;
        }
    }

    public moveDown(): void {
        this.move({ y: 1 });
    }

    public moveLeft(): void {
        this.move({ x: -1 });
    }

    public moveRight(): void {
        this.move({ x: 1 });
    }

    public moveForward(): void {
        this.move({ z: -1 });
    }

    public moveBackward(): void {
        this.move({ z: 1 });
    }

    public rotate(axis: RotationAxis, direction: 1 | -1 = 1): void {
        this.orientation[axis] = (this.orientation[axis] + direction + 4) % 4;
    }

    public getRelativeBlocks(): readonly Vector3[] {
        return this.template.blocks;
    }

    public getTransformedBlocks(offset: Partial<Vector3> = {}): Vector3[] {
        const appliedOffset: Vector3 = {
            x: offset.x ?? 0,
            y: offset.y ?? 0,
            z: offset.z ?? 0,
        };

        return this.template.blocks.map((block) => {
            let transformed: Vector3 = { ...block };

            (['x', 'y', 'z'] as RotationAxis[]).forEach((axis) => {
                const steps = this.orientation[axis];
                for (let i = 0; i < steps; i += 1) {
                    transformed = rotationFns[axis](transformed, 1);
                }
            });

            return {
                x: Math.round(this.position.x + transformed.x + appliedOffset.x),
                y: Math.round(this.position.y + transformed.y + appliedOffset.y),
                z: Math.round(this.position.z + transformed.z + appliedOffset.z),
            };
        });
    }
}

const makeTemplate = (name: string, color: string, blocks: readonly [number, number, number][]): TetriminoTemplate => ({
    name,
    color,
    blocks: blocks.map(([x, y, z]) => ({ x, y, z })) as readonly Vector3[],
});

export const TETRIMINO_LIBRARY: readonly TetriminoTemplate[] = [
    makeTemplate('I', '#4cc0ff', [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [3, 0, 0],
    ]),
    makeTemplate('L', '#ff9b42', [
        [0, 0, 0],
        [0, 0, 1],
        [0, 0, 2],
        [1, 0, 2],
    ]),
    makeTemplate('O', '#e5ff4c', [
        [0, 0, 0],
        [1, 0, 0],
        [0, 0, 1],
        [1, 0, 1],
    ]),
    makeTemplate('T', '#b388ff', [
        [0, 0, 1],
        [1, 0, 0],
        [1, 0, 1],
        [2, 0, 1],
    ]),
    makeTemplate('S', '#6dff8e', [
        [0, 0, 1],
        [1, 0, 1],
        [1, 0, 0],
        [2, 0, 0],
    ]),
    makeTemplate('Pillar', '#ff6584', [
        [0, 0, 0],
        [0, 0, 1],
        [0, 0, 2],
        [0, 0, 3],
    ]),
];

export const getTemplateByName = (name: string): TetriminoTemplate => {
    const template = TETRIMINO_LIBRARY.find((entry) => entry.name === name);
    if (!template) {
        throw new Error(`Unknown tetrimino name: ${name}`);
    }
    return template;
};
import { Board } from '../Board';
import { getTemplateByName, Tetrimino } from '../Tetrimino';
import type { TetriminoTemplate } from '../../types';

const createPiece = (name: string, position: { x: number; y: number; z: number }) =>
  new Tetrimino(getTemplateByName(name), position);

describe('Board', () => {
  test('collides returns true when piece exceeds bounds', () => {
    const board = new Board(4, 6, 4);
    const piece = createPiece('I', { x: 2, y: 0, z: 0 });
    expect(board.collides(piece)).toBe(true);
  });

  test('merge places cells and getCell reflects occupancy', () => {
    const board = new Board(4, 6, 4);
    const piece = createPiece('O', { x: 1, y: 2, z: 1 });

    expect(board.collides(piece)).toBe(false);
    board.merge(piece);

    piece.getTransformedBlocks().forEach((block) => {
      expect(board.getCell(block)).toEqual({ id: piece.id, color: piece.color });
    });
  });

  test('clearCompletePlanes removes full layer and shifts above planes down', () => {
    const board = new Board(2, 4, 2);

    const first = createPiece('O', { x: 0, y: 3, z: 0 });
    const singleBlockTemplate: TetriminoTemplate = {
      name: 'Single',
      color: '#ffffff',
      blocks: [{ x: 0, y: 0, z: 0 }],
    };
    const second = new Tetrimino(singleBlockTemplate, { x: 0, y: 2, z: 0 });

    board.merge(first);
    board.merge(second);

    expect(board.clearCompletePlanes()).toBe(1);

    const snapshot = board.snapshot();
    const occupancy = snapshot.cells.map((plane) =>
      plane.reduce((total, row) => total + row.filter((cell) => cell !== null).length, 0),
    );

    expect(occupancy).toEqual([0, 0, 0, 1]);
  });
});


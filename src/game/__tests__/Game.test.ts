import Game from '../Game';
import { Board } from '../Board';

const createGame = (options = {}) =>
  new Game(new Board(2, 4, 2), undefined, {
    gravityIntervalMs: 100,
    minGravityIntervalMs: 10,
    previewSize: 1,
    ...options,
  });

describe('Game lifecycle', () => {
  test('start transitions to running state and spawns active tetrimino', () => {
    const game = createGame({ scriptedSequence: ['O'] });
    game.start();

    const state = game.getState();
    expect(state.phase).toBe('running');
    expect(state.activePiece?.name).toBe('O');
    expect(state.nextQueue.length).toBeGreaterThan(0);
  });

  test('gravity ticks move piece downward and lock into place with scoring', () => {
    const board = new Board(2, 4, 2);
    const game = new Game(board, undefined, {
      gravityIntervalMs: 100,
      minGravityIntervalMs: 10,
      previewSize: 1,
      scriptedSequence: ['O', 'O'],
    });

    game.start();
    const firstState = game.getState();
    expect(firstState.activePiece?.position.y).toBe(0);

    for (let i = 0; i < 4; i += 1) {
      game.update(100);
    }

    const state = game.getState();
    expect(state.score).toBe(100);
    expect(state.linesCleared).toBe(1);
    expect(state.activePiece?.name).toBe('O');
    expect(state.activePiece?.position.y).toBe(0);
    expect(game.isGameOver()).toBe(false);

    const snapshot = board.snapshot();
    snapshot.cells[3].forEach((row) => row.forEach((cell) => expect(cell).toBeNull()));
  });
});


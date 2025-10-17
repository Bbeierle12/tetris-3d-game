import type Game from '../../game/Game';
import { Controls } from '../Controls';

const createMockGame = () => ({
  moveActiveLeft: jest.fn(),
  moveActiveRight: jest.fn(),
  moveActiveForward: jest.fn(),
  moveActiveBackward: jest.fn(),
  softDrop: jest.fn(),
  hardDrop: jest.fn(),
  rotateActive: jest.fn(),
});

describe('Controls', () => {
  test('translates keyboard events into game actions', () => {
    const mockGame = createMockGame();
    new Controls(mockGame as unknown as Game);

    const dispatch = (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key }));

    dispatch('ArrowLeft');
    expect(mockGame.moveActiveLeft).toHaveBeenCalledTimes(1);

    dispatch('ArrowRight');
    expect(mockGame.moveActiveRight).toHaveBeenCalledTimes(1);

    dispatch('ArrowDown');
    expect(mockGame.softDrop).toHaveBeenCalledTimes(1);

    dispatch('ArrowUp');
    expect(mockGame.rotateActive).toHaveBeenCalledWith('y');

    dispatch(' ');
    expect(mockGame.hardDrop).toHaveBeenCalledTimes(1);

    dispatch('w');
    expect(mockGame.moveActiveForward).toHaveBeenCalledTimes(1);

    dispatch('s');
    expect(mockGame.moveActiveBackward).toHaveBeenCalledTimes(1);

    dispatch('q');
    expect(mockGame.rotateActive).toHaveBeenCalledWith('z', -1);

    dispatch('e');
    expect(mockGame.rotateActive).toHaveBeenCalledWith('z', 1);
  });
});


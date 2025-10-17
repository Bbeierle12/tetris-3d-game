import { Renderer } from '../Renderer';
import { Board } from '../../game/Board';
import { getTemplateByName, Tetrimino } from '../../game/Tetrimino';

// Mock Three.js WebGLRenderer since JSDOM doesn't support WebGL
jest.mock('three', () => {
  const actual = jest.requireActual('three');
  return {
    ...actual,
    WebGLRenderer: jest.fn().mockImplementation(() => ({
      setSize: jest.fn(),
      setPixelRatio: jest.fn(),
      render: jest.fn(),
      shadowMap: { enabled: false, type: 0 },
      domElement: document.createElement('canvas'),
    })),
  };
});

describe('Renderer', () => {
  beforeEach(() => {
    document.body.innerHTML = '<canvas id="gameCanvas" width="800" height="600"></canvas>';
  });

  test('initializes Three.js scene and camera', () => {
    const renderer = new Renderer('gameCanvas');
    expect(renderer.getScene()).toBeDefined();
    expect(renderer.getCamera()).toBeDefined();
    expect(renderer.getCamera().position.y).toBeGreaterThan(0);
  });

  test('renderBoard creates meshes for occupied cells', () => {
    const renderer = new Renderer('gameCanvas');
    const board = new Board(4, 4, 4);
    
    const piece = new Tetrimino(getTemplateByName('O'), { x: 1, y: 2, z: 1 });
    board.merge(piece);

    renderer.renderBoard(board);
    renderer.render();

    // Scene should contain board group with meshes
    expect(renderer.getScene().children.length).toBeGreaterThan(0);
  });

  test('renderTetrimino creates meshes for active piece', () => {
    const renderer = new Renderer('gameCanvas');
    const piece = new Tetrimino(getTemplateByName('I'), { x: 0, y: 5, z: 0 });

    renderer.renderTetrimino(piece);
    renderer.render();

    expect(renderer.getScene().children.length).toBeGreaterThan(0);
  });
});


import { getTemplateByName, Tetrimino } from '../Tetrimino';

describe('Tetrimino', () => {
  test('initializes with template data and exposes metadata', () => {
    const template = getTemplateByName('O');
    const tet = new Tetrimino(template, { x: 1, y: 2, z: 3 });
    expect(tet.name).toBe('O');
    expect(tet.color).toBe(template.color);
    expect(tet.position).toEqual({ x: 1, y: 2, z: 3 });
    expect(tet.getRelativeBlocks()).toEqual(template.blocks);
  });

  test('rotate around Y axis reorients the piece', () => {
    const template = getTemplateByName('I');
    const tet = new Tetrimino(template, { x: 0, y: 0, z: 3 });

    tet.rotate('y');
    const transformed = tet.getTransformedBlocks();

    const uniqueZ = Array.from(new Set(transformed.map((block) => block.z))).sort();
    expect(uniqueZ).toEqual([0, 1, 2, 3]);

    tet.rotate('y', -1);
    const reverted = tet.getTransformedBlocks();
    const uniqueX = Array.from(new Set(reverted.map((block) => block.x))).sort();
    expect(uniqueX).toEqual([0, 1, 2, 3]);
  });

  test('movement helpers translate position correctly', () => {
    const template = getTemplateByName('T');
    const tet = new Tetrimino(template, { x: 1, y: 1, z: 1 });

    tet.moveLeft();
    tet.moveBackward();
    tet.moveDown();

    expect(tet.position).toEqual({ x: 0, y: 2, z: 2 });
  });
});


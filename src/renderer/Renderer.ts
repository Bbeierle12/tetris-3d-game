import * as THREE from 'three';
import { OrbitControls } from 'three-stdlib';
import type { Board } from '../game/Board';
import type { Tetrimino } from '../game/Tetrimino';
import type { Vector3 } from '../types';

const BLOCK_SIZE = 1;
const BLOCK_SPACING = 0.05;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;

  private boardGroup: THREE.Group;
  private activePieceGroup: THREE.Group;
  private ghostPieceGroup: THREE.Group;
  private gridHelper: THREE.GridHelper;

  private blockGeometry: THREE.BoxGeometry;
  private readonly blockPool: THREE.Mesh[] = [];

  constructor(canvasId: string) {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;

    if (!canvas) {
      throw new Error(`Canvas element with id "${canvasId}" was not found.`);
    }

    this.canvas = canvas;

    // Initialize Three.js scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);

    // Setup camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      this.canvas.clientWidth / this.canvas.clientHeight,
      0.1,
      1000,
    );
    this.camera.position.set(15, 20, 15);
    this.camera.lookAt(5, 10, 5);

    // Setup WebGL renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Create reusable block geometry
    this.blockGeometry = new THREE.BoxGeometry(
      BLOCK_SIZE - BLOCK_SPACING,
      BLOCK_SIZE - BLOCK_SPACING,
      BLOCK_SIZE - BLOCK_SPACING,
    );

    // Create groups for organizing scene objects
    this.boardGroup = new THREE.Group();
    this.activePieceGroup = new THREE.Group();
    this.ghostPieceGroup = new THREE.Group();
    this.scene.add(this.boardGroup);
    this.scene.add(this.activePieceGroup);
    this.scene.add(this.ghostPieceGroup);

    // Add grid helper for visual reference
    this.gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
    this.gridHelper.position.set(5, 0, 5);
    this.scene.add(this.gridHelper);

    // Setup orbit controls
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 50;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.1; // Prevent looking below ground
    this.controls.target.set(5, 10, 5);
    this.controls.update();

    this.initializeLighting();
    this.handleResize();

    window.addEventListener('resize', () => this.handleResize());
  }

  private initializeLighting(): void {
    // Ambient light for base illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    // Directional light for shadows and definition
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -15;
    directionalLight.shadow.camera.right = 15;
    directionalLight.shadow.camera.top = 15;
    directionalLight.shadow.camera.bottom = -15;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);

    // Hemisphere light for softer ambient color
    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x543210, 0.3);
    this.scene.add(hemisphereLight);
  }

  private handleResize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  private getOrCreateBlock(): THREE.Mesh {
    const block = this.blockPool.pop();
    if (block) {
      block.visible = true;
      return block;
    }

    const newBlock = new THREE.Mesh(
      this.blockGeometry,
      new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }),
    );
    newBlock.castShadow = true;
    newBlock.receiveShadow = true;
    return newBlock;
  }

  private releaseBlock(block: THREE.Mesh): void {
    block.visible = false;
    if (block.parent) {
      block.parent.remove(block);
    }
    this.blockPool.push(block);
  }

  private clearGroup(group: THREE.Group): void {
    const children = [...group.children];
    children.forEach((child) => {
      if (child instanceof THREE.Mesh) {
        this.releaseBlock(child);
      }
    });
  }

  public renderBoard(board: Board): void {
    this.clearGroup(this.boardGroup);

    const snapshot = board.snapshot();

    for (let y = 0; y < snapshot.height; y += 1) {
      for (let z = 0; z < snapshot.depth; z += 1) {
        for (let x = 0; x < snapshot.width; x += 1) {
          const cell = snapshot.cells[y][z][x];
          if (cell) {
            const block = this.getOrCreateBlock();
            block.position.set(x * BLOCK_SIZE, y * BLOCK_SIZE, z * BLOCK_SIZE);

            const material = block.material as THREE.MeshStandardMaterial;
            material.color.set(cell.color);
            material.emissive.set(cell.color);
            material.emissiveIntensity = 0.2;

            this.boardGroup.add(block);
          }
        }
      }
    }
  }

  public renderTetrimino(tetrimino: Tetrimino): void {
    this.clearGroup(this.activePieceGroup);

    const blocks = tetrimino.getTransformedBlocks();
    blocks.forEach((pos: Vector3) => {
      const block = this.getOrCreateBlock();
      block.position.set(pos.x * BLOCK_SIZE, pos.y * BLOCK_SIZE, pos.z * BLOCK_SIZE);

      const material = block.material as THREE.MeshStandardMaterial;
      material.color.set(tetrimino.color);
      material.emissive.set(tetrimino.color);
      material.emissiveIntensity = 0.4;

      this.activePieceGroup.add(block);
    });
  }

  public renderGhostPiece(tetrimino: Tetrimino, ghostBlocks: Vector3[]): void {
    this.clearGroup(this.ghostPieceGroup);

    ghostBlocks.forEach((pos: Vector3) => {
      const block = this.getOrCreateBlock();
      block.position.set(pos.x * BLOCK_SIZE, pos.y * BLOCK_SIZE, pos.z * BLOCK_SIZE);

      const material = block.material as THREE.MeshStandardMaterial;
      material.color.set(tetrimino.color);
      material.emissive.set(tetrimino.color);
      material.emissiveIntensity = 0.1;
      material.opacity = 0.3;
      material.transparent = true;

      this.ghostPieceGroup.add(block);
    });
  }

  public render(): void {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }
}

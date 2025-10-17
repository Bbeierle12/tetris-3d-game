import * as THREE from 'three';

/**
 * Particle - Single particle with physics
 */
interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  lifetime: number;
  age: number;
}

/**
 * ParticleSystem - Manages particle effects for game events
 */
export class ParticleSystem {
  private particles: Particle[] = [];
  private scene: THREE.Scene;
  private particleGeometry: THREE.BoxGeometry;
  private particleMaterial: THREE.MeshBasicMaterial;
  private gravity: number = -20;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    
    // Reusable geometry for particles
    this.particleGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    this.particleMaterial = new THREE.MeshBasicMaterial({
      color: 0x4cc0ff,
      transparent: true,
      opacity: 1
    });
  }

  /**
   * Emit particles for line clear effect
   */
  public emitLineClear(y: number, color: THREE.Color): void {
    const particleCount = 50;
    const centerX = 5;
    const centerZ = 5;

    for (let i = 0; i < particleCount; i++) {
      // Random position along the cleared plane
      const x = Math.random() * 10;
      const z = Math.random() * 10;
      
      const material = this.particleMaterial.clone();
      material.color = color.clone();
      
      const mesh = new THREE.Mesh(this.particleGeometry, material);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      // Random velocity radiating outward from center
      const dx = x - centerX;
      const dz = z - centerZ;
      const horizontalSpeed = 5 + Math.random() * 5;
      const angle = Math.atan2(dz, dx);
      
      const velocity = new THREE.Vector3(
        Math.cos(angle) * horizontalSpeed,
        5 + Math.random() * 10, // Upward velocity
        Math.sin(angle) * horizontalSpeed
      );

      this.particles.push({
        mesh,
        velocity,
        lifetime: 1.5,
        age: 0
      });
    }
  }

  /**
   * Emit particles for piece lock effect
   */
  public emitPieceLock(position: THREE.Vector3, color: THREE.Color): void {
    const particleCount = 10;

    for (let i = 0; i < particleCount; i++) {
      const material = this.particleMaterial.clone();
      material.color = color.clone();
      
      const mesh = new THREE.Mesh(this.particleGeometry, material);
      mesh.position.copy(position);
      this.scene.add(mesh);

      // Random velocity in all directions
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        Math.random() * 5,
        (Math.random() - 0.5) * 8
      );

      this.particles.push({
        mesh,
        velocity,
        lifetime: 0.8,
        age: 0
      });
    }
  }

  /**
   * Emit explosion effect for game over
   */
  public emitExplosion(position: THREE.Vector3): void {
    const particleCount = 100;

    for (let i = 0; i < particleCount; i++) {
      const material = this.particleMaterial.clone();
      // Random colors for explosion
      material.color = new THREE.Color().setHSL(Math.random(), 1, 0.5);
      
      const mesh = new THREE.Mesh(this.particleGeometry, material);
      mesh.position.copy(position);
      this.scene.add(mesh);

      // Spherical explosion pattern
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 10 + Math.random() * 15;
      
      const velocity = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        Math.cos(phi) * speed
      );

      this.particles.push({
        mesh,
        velocity,
        lifetime: 2,
        age: 0
      });
    }
  }

  /**
   * Update all particles
   */
  public update(deltaTime: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      
      // Update age
      particle.age += deltaTime;
      
      // Remove dead particles
      if (particle.age >= particle.lifetime) {
        this.scene.remove(particle.mesh);
        particle.mesh.geometry.dispose();
        (particle.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }

      // Update velocity (gravity)
      particle.velocity.y += this.gravity * deltaTime;

      // Update position
      particle.mesh.position.add(
        particle.velocity.clone().multiplyScalar(deltaTime)
      );

      // Update opacity (fade out)
      const lifeRatio = particle.age / particle.lifetime;
      const material = particle.mesh.material as THREE.MeshBasicMaterial;
      material.opacity = 1 - lifeRatio;

      // Rotate particle
      particle.mesh.rotation.x += deltaTime * 5;
      particle.mesh.rotation.y += deltaTime * 5;
    }
  }

  /**
   * Clear all particles
   */
  public clear(): void {
    for (const particle of this.particles) {
      this.scene.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      (particle.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
  }

  /**
   * Cleanup resources
   */
  public dispose(): void {
    this.clear();
    this.particleGeometry.dispose();
    this.particleMaterial.dispose();
  }
}

import * as THREE from 'three';

/**
 * CameraEffects - Handles camera shake and other camera effects
 */
export class CameraEffects {
  private camera: THREE.Camera;
  private originalPosition: THREE.Vector3;
  private shakeIntensity: number = 0;
  private shakeDuration: number = 0;
  private shakeTime: number = 0;

  constructor(camera: THREE.Camera) {
    this.camera = camera;
    this.originalPosition = camera.position.clone();
  }

  /**
   * Trigger a camera shake effect
   * @param intensity - Shake intensity (0-1)
   * @param duration - Shake duration in seconds
   */
  public shake(intensity: number = 0.3, duration: number = 0.2): void {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeTime = 0;
  }

  /**
   * Update camera effects
   * @param deltaTime - Time since last frame in seconds
   */
  public update(deltaTime: number): void {
    if (this.shakeTime < this.shakeDuration) {
      this.shakeTime += deltaTime;

      // Calculate shake decay
      const progress = this.shakeTime / this.shakeDuration;
      const decay = 1 - progress;

      // Apply random offset
      const offsetX = (Math.random() - 0.5) * this.shakeIntensity * decay * 2;
      const offsetY = (Math.random() - 0.5) * this.shakeIntensity * decay * 2;
      const offsetZ = (Math.random() - 0.5) * this.shakeIntensity * decay * 2;

      this.camera.position.x = this.originalPosition.x + offsetX;
      this.camera.position.y = this.originalPosition.y + offsetY;
      this.camera.position.z = this.originalPosition.z + offsetZ;
    } else if (this.shakeTime >= this.shakeDuration && this.shakeIntensity > 0) {
      // Reset to original position
      this.camera.position.copy(this.originalPosition);
      this.shakeIntensity = 0;
    }
  }

  /**
   * Update the original position (call when camera moves intentionally)
   */
  public updateOriginalPosition(): void {
    if (this.shakeIntensity === 0) {
      this.originalPosition.copy(this.camera.position);
    }
  }
}

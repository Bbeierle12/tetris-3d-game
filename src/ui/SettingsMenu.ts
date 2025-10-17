import type { AudioManager } from '../audio/AudioManager';

/**
 * SettingsMenu - UI component for game settings
 */
export class SettingsMenu {
  private overlay: HTMLElement;
  private audioManager: AudioManager;
  private isOpen: boolean = false;

  constructor(audioManager: AudioManager) {
    this.audioManager = audioManager;
    this.overlay = this.createOverlay();
    document.body.appendChild(this.overlay);
    this.bindEvents();
  }

  private createOverlay(): HTMLElement {
    const overlay = document.createElement('div');
    overlay.id = 'settings-overlay';
    overlay.className = 'settings-overlay hidden';
    
    const settings = this.audioManager.getSettings();

    overlay.innerHTML = `
      <div class="settings-content">
        <h2>Settings</h2>
        
        <div class="setting-group">
          <label for="music-volume">Music Volume</label>
          <input 
            type="range" 
            id="music-volume" 
            min="0" 
            max="100" 
            value="${settings.musicVolume * 100}"
          />
          <span id="music-volume-value">${Math.round(settings.musicVolume * 100)}%</span>
        </div>

        <div class="setting-group">
          <label for="sfx-volume">SFX Volume</label>
          <input 
            type="range" 
            id="sfx-volume" 
            min="0" 
            max="100" 
            value="${settings.sfxVolume * 100}"
          />
          <span id="sfx-volume-value">${Math.round(settings.sfxVolume * 100)}%</span>
        </div>

        <div class="setting-group">
          <label>
            <input 
              type="checkbox" 
              id="music-enabled" 
              ${settings.musicEnabled ? 'checked' : ''}
            />
            Enable Music
          </label>
        </div>

        <div class="setting-group">
          <label>
            <input 
              type="checkbox" 
              id="sfx-enabled" 
              ${settings.sfxEnabled ? 'checked' : ''}
            />
            Enable Sound Effects
          </label>
        </div>

        <div class="settings-buttons">
          <button id="settings-close" class="btn-primary">Close</button>
        </div>
      </div>
    `;

    return overlay;
  }

  private bindEvents(): void {
    // Music volume slider
    const musicVolume = document.getElementById('music-volume') as HTMLInputElement;
    const musicVolumeValue = document.getElementById('music-volume-value');
    musicVolume?.addEventListener('input', (e) => {
      const value = parseInt((e.target as HTMLInputElement).value) / 100;
      this.audioManager.updateSettings({ musicVolume: value });
      if (musicVolumeValue) {
        musicVolumeValue.textContent = `${Math.round(value * 100)}%`;
      }
    });

    // SFX volume slider
    const sfxVolume = document.getElementById('sfx-volume') as HTMLInputElement;
    const sfxVolumeValue = document.getElementById('sfx-volume-value');
    sfxVolume?.addEventListener('input', (e) => {
      const value = parseInt((e.target as HTMLInputElement).value) / 100;
      this.audioManager.updateSettings({ sfxVolume: value });
      if (sfxVolumeValue) {
        sfxVolumeValue.textContent = `${Math.round(value * 100)}%`;
      }
      // Play test sound
      this.audioManager.playSFX('move');
    });

    // Music enabled checkbox
    const musicEnabled = document.getElementById('music-enabled') as HTMLInputElement;
    musicEnabled?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.audioManager.updateSettings({ musicEnabled: checked });
    });

    // SFX enabled checkbox
    const sfxEnabled = document.getElementById('sfx-enabled') as HTMLInputElement;
    sfxEnabled?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.audioManager.updateSettings({ sfxEnabled: checked });
    });

    // Close button
    const closeBtn = document.getElementById('settings-close');
    closeBtn?.addEventListener('click', () => this.close());

    // ESC key to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }

  public open(): void {
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
  }

  public close(): void {
    this.isOpen = false;
    this.overlay.classList.add('hidden');
  }

  public toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  public isMenuOpen(): boolean {
    return this.isOpen;
  }
}

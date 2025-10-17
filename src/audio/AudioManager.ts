/**
 * AudioManager - Handles all game audio including sound effects and music
 * Uses Web Audio API for sound generation and playback
 */

export type SoundEffect = 
  | 'move' 
  | 'rotate' 
  | 'drop' 
  | 'lock' 
  | 'lineClear' 
  | 'gameOver'
  | 'levelUp';

export interface AudioSettings {
  musicVolume: number; // 0-1
  sfxVolume: number; // 0-1
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

export class AudioManager {
  private audioContext: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: AudioSettings;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicStartTime: number = 0;
  private musicPaused: boolean = false;

  constructor() {
    this.settings = {
      musicVolume: 0.3,
      sfxVolume: 0.5,
      musicEnabled: true,
      sfxEnabled: true
    };

    // Load settings from localStorage
    this.loadSettings();
  }

  /**
   * Initialize the audio context and gain nodes
   * Must be called after user interaction due to browser autoplay policies
   */
  public initialize(): void {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create gain nodes for volume control
    this.musicGain = this.audioContext.createGain();
    this.musicGain.connect(this.audioContext.destination);
    this.musicGain.gain.value = this.settings.musicVolume;

    this.sfxGain = this.audioContext.createGain();
    this.sfxGain.connect(this.audioContext.destination);
    this.sfxGain.gain.value = this.settings.sfxVolume;
  }

  /**
   * Play a sound effect
   */
  public playSFX(effect: SoundEffect): void {
    if (!this.settings.sfxEnabled || !this.audioContext || !this.sfxGain) return;

    const now = this.audioContext.currentTime;

    switch (effect) {
      case 'move':
        this.playTone(200, 0.05, 0.1, now);
        break;
      case 'rotate':
        this.playTone(300, 0.05, 0.15, now);
        break;
      case 'drop':
        this.playDropSound(now);
        break;
      case 'lock':
        this.playLockSound(now);
        break;
      case 'lineClear':
        this.playLineClearSound(now);
        break;
      case 'levelUp':
        this.playLevelUpSound(now);
        break;
      case 'gameOver':
        this.playGameOverSound(now);
        break;
    }
  }

  /**
   * Start background music (looping)
   */
  public startMusic(): void {
    if (!this.settings.musicEnabled || !this.audioContext || !this.musicGain) return;

    // Stop existing music
    this.stopMusic();

    // Generate and play background music
    this.playBackgroundMusic();
  }

  /**
   * Stop background music
   */
  public stopMusic(): void {
    if (this.musicSource) {
      this.musicSource.stop();
      this.musicSource.disconnect();
      this.musicSource = null;
    }
  }

  /**
   * Pause background music
   */
  public pauseMusic(): void {
    if (this.musicSource && !this.musicPaused) {
      this.stopMusic();
      this.musicPaused = true;
    }
  }

  /**
   * Resume background music
   */
  public resumeMusic(): void {
    if (this.musicPaused) {
      this.startMusic();
      this.musicPaused = false;
    }
  }

  /**
   * Update audio settings
   */
  public updateSettings(settings: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...settings };
    
    // Update gain nodes
    if (this.musicGain) {
      this.musicGain.gain.value = this.settings.musicVolume;
    }
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.settings.sfxVolume;
    }

    // Save to localStorage
    this.saveSettings();

    // Handle music enable/disable
    if (!this.settings.musicEnabled) {
      this.stopMusic();
    } else if (!this.musicSource && !this.musicPaused) {
      this.startMusic();
    }
  }

  /**
   * Get current settings
   */
  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  // Private helper methods

  private playTone(
    frequency: number,
    duration: number,
    volume: number,
    startTime: number
  ): void {
    if (!this.audioContext || !this.sfxGain) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGain);

    oscillator.frequency.value = frequency;
    oscillator.type = 'square';

    gainNode.gain.setValueAtTime(volume, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  private playDropSound(startTime: number): void {
    if (!this.audioContext || !this.sfxGain) return;

    // Descending tone for drop
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGain);

    oscillator.frequency.setValueAtTime(800, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(200, startTime + 0.15);
    oscillator.type = 'sawtooth';

    gainNode.gain.setValueAtTime(0.3, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15);

    oscillator.start(startTime);
    oscillator.stop(startTime + 0.15);
  }

  private playLockSound(startTime: number): void {
    if (!this.audioContext || !this.sfxGain) return;

    // Two-tone lock sound
    this.playTone(400, 0.08, 0.2, startTime);
    this.playTone(300, 0.08, 0.15, startTime + 0.05);
  }

  private playLineClearSound(startTime: number): void {
    if (!this.audioContext || !this.sfxGain) return;

    // Ascending arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.15, 0.25, startTime + i * 0.08);
    });
  }

  private playLevelUpSound(startTime: number): void {
    if (!this.audioContext || !this.sfxGain) return;

    // Triumphant ascending scale
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25]; // C4, E4, G4, C5, E5
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.2, 0.3, startTime + i * 0.1);
    });
  }

  private playGameOverSound(startTime: number): void {
    if (!this.audioContext || !this.sfxGain) return;

    // Descending sad trombone
    const notes = [392.00, 369.99, 349.23, 329.63, 293.66]; // G4, F#4, F4, E4, D4
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.3, 0.25, startTime + i * 0.15);
    });
  }

  private playBackgroundMusic(): void {
    if (!this.audioContext || !this.musicGain) return;

    // Create a simple melodic loop using oscillators
    const melody = [
      { freq: 523.25, duration: 0.4 }, // C5
      { freq: 587.33, duration: 0.4 }, // D5
      { freq: 659.25, duration: 0.4 }, // E5
      { freq: 698.46, duration: 0.4 }, // F5
      { freq: 783.99, duration: 0.8 }, // G5
      { freq: 698.46, duration: 0.4 }, // F5
      { freq: 659.25, duration: 0.4 }, // E5
      { freq: 587.33, duration: 0.4 }, // D5
      { freq: 523.25, duration: 0.8 }, // C5
    ];

    const startTime = this.audioContext.currentTime;
    let currentTime = startTime;

    // Play melody
    melody.forEach(note => {
      this.playMusicNote(note.freq, note.duration, currentTime);
      currentTime += note.duration;
    });

    // Schedule next loop
    const loopDuration = currentTime - startTime;
    setTimeout(() => {
      if (this.settings.musicEnabled && this.audioContext) {
        this.playBackgroundMusic();
      }
    }, loopDuration * 1000);
  }

  private playMusicNote(frequency: number, duration: number, startTime: number): void {
    if (!this.audioContext || !this.musicGain) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.musicGain);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    // Envelope
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(0.15, startTime + 0.05);
    gainNode.gain.linearRampToValueAtTime(0.1, startTime + duration * 0.7);
    gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  private saveSettings(): void {
    try {
      localStorage.setItem('tetris3d_audio_settings', JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to save audio settings:', e);
    }
  }

  private loadSettings(): void {
    try {
      const saved = localStorage.getItem('tetris3d_audio_settings');
      if (saved) {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load audio settings:', e);
    }
  }
}

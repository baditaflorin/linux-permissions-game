/**
 * Audio Manager Module
 * Handles all sound effects and music with Web Audio API
 * Includes error handling and graceful degradation
 */

import { getConfig } from '../config/config.js';
import { handleError, SAFE_ERROR_MESSAGES, trySafe } from '../utils/errorHandler.js';
import storage from './storageManager.js';

/**
 * Note frequencies (C Major scale)
 */
const Notes = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.00,
  A4: 440.00,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.00,
  B5: 987.77,
  C6: 1046.50
};

/**
 * Sound effect definitions
 */
const SOUNDS = {
  CORRECT: {
    frequency: 660,
    duration: 0.15,
    volume: 0.3,
    type: 'triangle'
  },
  INCORRECT: {
    frequency: 220,
    duration: 0.25,
    volume: 0.2,
    type: 'square'
  },
  CLICK: {
    frequency: 440,
    duration: 0.08,
    volume: 0.15,
    type: 'sine'
  },
  NEXT_PHASE: [
    [Notes.A5, 0, 0.1, 0.35, 'sine'],
    [Notes.C6, 0.08, 0.1, 0.3, 'sine']
  ]
};

/**
 * Music sequences
 */
const MUSIC = {
  END_NORMAL: [
    [Notes.G4, 0.0, 0.2, 0.3, 'triangle'],
    [Notes.E4, 0.2, 0.2, 0.3, 'triangle'],
    [Notes.C4, 0.4, 0.3, 0.3, 'triangle']
  ],
  END_HIGH_SCORE: [
    [Notes.C5, 0.0, 0.15, 0.4, 'sine'],
    [Notes.E5, 0.15, 0.15, 0.4, 'sine'],
    [Notes.G5, 0.3, 0.15, 0.4, 'sine'],
    [Notes.C6, 0.45, 0.25, 0.5, 'triangle'],
    [Notes.G5, 0.7, 0.1, 0.3, 'sine'],
    [Notes.E5, 0.8, 0.1, 0.3, 'sine'],
    [Notes.C5, 0.9, 0.15, 0.3, 'sine']
  ]
};

/**
 * Audio Manager class
 */
class AudioManager {
  constructor() {
    this.audioContext = null;
    this.initialized = false;
    this.enabled = true;

    // Load settings
    const settings = storage.getSettings();
    this.enabled = settings.soundEnabled;
  }

  /**
   * Initializes audio context
   * Must be called after user interaction
   * @returns {boolean} Success status
   */
  initialize() {
    if (this.initialized || !this.enabled) {
      return this.initialized;
    }

    return trySafe(() => {
      // Create audio context
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) {
        throw new Error('Web Audio API not supported');
      }

      this.audioContext = new AudioContext();

      // Play silent buffer to unlock audio on iOS
      const buffer = this.audioContext.createBuffer(1, 1, 22050);
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioContext.destination);
      source.start(0);

      this.initialized = true;

      const config = getConfig();
      if (config.debugMode) {
        console.log('[Audio] Initialized successfully');
      }

      return true;
    }, false);
  }

  /**
   * Checks if audio is available and initialized
   * @returns {boolean}
   */
  isAvailable() {
    return (
      this.enabled &&
      this.initialized &&
      this.audioContext !== null &&
      this.audioContext.state === 'running'
    );
  }

  /**
   * Plays a single note
   * @param {number} frequency - Frequency in Hz
   * @param {number} startTime - Start time (audioContext.currentTime + offset)
   * @param {number} duration - Duration in seconds
   * @param {number} volume - Volume (0-1)
   * @param {string} type - Oscillator type
   */
  playNote(frequency, startTime, duration, volume = 0.3, type = 'sine') {
    if (!this.isAvailable()) {
      return;
    }

    trySafe(() => {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, startTime);

      // ADSR envelope (Attack, Decay, Sustain, Release)
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.01); // Attack
      gainNode.gain.setValueAtTime(volume, startTime + duration * 0.7); // Sustain
      gainNode.gain.linearRampToValueAtTime(0, startTime + duration); // Release

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    }, null);
  }

  /**
   * Plays a sequence of notes
   * @param {Array} notes - Array of [frequency, delay, duration, volume, type]
   */
  playSequence(notes) {
    if (!this.isAvailable() || !Array.isArray(notes)) {
      return;
    }

    trySafe(() => {
      const currentTime = this.audioContext.currentTime;

      notes.forEach(note => {
        if (!Array.isArray(note) || note.length < 3) {
          return;
        }

        const [freq, delay, dur, vol = 0.3, type = 'triangle'] = note;
        this.playNote(freq, currentTime + delay, dur, vol, type);
      });
    }, null);
  }

  /**
   * Plays a sound effect
   * @param {string} soundType - Type of sound ('correct', 'incorrect', 'click', 'nextPhase')
   */
  playSound(soundType) {
    if (!this.isAvailable()) {
      return;
    }

    const soundKey = soundType.toUpperCase().replace(/([A-Z])/g, '_$1').trim().replace(/^_/, '');

    if (soundKey === 'NEXT_PHASE') {
      this.playSequence(SOUNDS.NEXT_PHASE);
      return;
    }

    const sound = SOUNDS[soundKey];
    if (!sound) {
      const config = getConfig();
      if (config.debugMode) {
        console.warn(`[Audio] Unknown sound type: ${soundType}`);
      }
      return;
    }

    const currentTime = this.audioContext.currentTime;
    this.playNote(
      sound.frequency,
      currentTime,
      sound.duration,
      sound.volume,
      sound.type
    );
  }

  /**
   * Plays music sequence
   * @param {string} musicType - Type of music ('endNormal', 'endHighScore')
   */
  playMusic(musicType) {
    if (!this.isAvailable()) {
      return;
    }

    const musicKey = musicType.toUpperCase().replace(/([A-Z])/g, '_$1').trim().replace(/^_/, '');
    const music = MUSIC[musicKey];

    if (!music) {
      const config = getConfig();
      if (config.debugMode) {
        console.warn(`[Audio] Unknown music type: ${musicType}`);
      }
      return;
    }

    this.playSequence(music);
  }

  /**
   * Enables audio
   */
  enable() {
    this.enabled = true;
    const settings = storage.getSettings();
    settings.soundEnabled = true;
    storage.setSettings(settings);
  }

  /**
   * Disables audio
   */
  disable() {
    this.enabled = false;
    const settings = storage.getSettings();
    settings.soundEnabled = false;
    storage.setSettings(settings);
  }

  /**
   * Toggles audio on/off
   * @returns {boolean} New enabled state
   */
  toggle() {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  /**
   * Resumes audio context (for browsers that suspend it)
   */
  resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      trySafe(() => {
        this.audioContext.resume();
      }, null);
    }
  }

  /**
   * Cleanup method
   */
  dispose() {
    if (this.audioContext) {
      trySafe(() => {
        this.audioContext.close();
        this.audioContext = null;
        this.initialized = false;
      }, null);
    }
  }
}

// Create singleton instance
const audioManager = new AudioManager();

// Initialize audio on first user interaction
let initAttempted = false;

function setupAudioInitialization() {
  if (initAttempted) {
    return;
  }

  const initAudio = () => {
    if (!initAttempted) {
      audioManager.initialize();
      initAttempted = true;
    }
  };

  // Try to initialize on various user interactions
  const events = ['click', 'touchstart', 'keydown'];
  events.forEach(event => {
    document.addEventListener(event, initAudio, { once: true, passive: true });
  });
}

// Setup initialization when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupAudioInitialization);
} else {
  setupAudioInitialization();
}

export default audioManager;

/**
 * Storage Manager Module
 * Handles all localStorage operations with validation and error handling
 * Follows least-privilege principle - only accesses specific keys
 */

import { validateStorageKey, validateTheme, validateScore, safeParseInt } from '../utils/validator.js';
import { handleError, SAFE_ERROR_MESSAGES, trySafe } from '../utils/errorHandler.js';

/**
 * Storage keys - centralized and validated
 */
const STORAGE_KEYS = {
  THEME: 'linux-perms-theme',
  HIGH_SCORE: 'linux-perms-high-score',
  SETTINGS: 'linux-perms-settings'
};

/**
 * Checks if localStorage is available
 * @returns {boolean}
 */
function isStorageAvailable() {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Storage manager class with validation and error handling
 */
class StorageManager {
  constructor() {
    this.available = isStorageAvailable();

    if (!this.available) {
      console.warn('[Storage] LocalStorage not available, using in-memory fallback');
      this.memoryStore = new Map();
    }
  }

  /**
   * Gets a value from storage with validation
   * @param {string} key - Storage key
   * @param {*} defaultValue - Default value if not found
   * @param {Function} validator - Optional validator function
   * @returns {*} Stored value or default
   */
  get(key, defaultValue = null, validator = null) {
    return trySafe(() => {
      // Validate key
      const keyValidation = validateStorageKey(key);
      if (!keyValidation.valid) {
        throw new Error(`Invalid storage key: ${key}`);
      }

      let value;

      if (this.available) {
        value = localStorage.getItem(key);
      } else {
        value = this.memoryStore.get(key);
      }

      // Return default if not found
      if (value === null || value === undefined) {
        return defaultValue;
      }

      // Parse JSON if needed
      if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
        try {
          value = JSON.parse(value);
        } catch (e) {
          // Not valid JSON, use as-is
        }
      }

      // Validate if validator provided
      if (validator) {
        const validation = validator(value);
        if (!validation.valid) {
          console.warn(`[Storage] Invalid value for key ${key}, using default`);
          return defaultValue;
        }
        return validation.value;
      }

      return value;
    }, defaultValue);
  }

  /**
   * Sets a value in storage with validation
   * @param {string} key - Storage key
   * @param {*} value - Value to store
   * @param {Function} validator - Optional validator function
   * @returns {boolean} Success status
   */
  set(key, value, validator = null) {
    return trySafe(() => {
      // Validate key
      const keyValidation = validateStorageKey(key);
      if (!keyValidation.valid) {
        throw new Error(`Invalid storage key: ${key}`);
      }

      // Validate value if validator provided
      if (validator) {
        const validation = validator(value);
        if (!validation.valid) {
          throw new Error(`Invalid value for key ${key}`);
        }
        value = validation.value;
      }

      // Serialize if needed
      let serialized = value;
      if (typeof value === 'object' && value !== null) {
        serialized = JSON.stringify(value);
      } else {
        serialized = String(value);
      }

      if (this.available) {
        localStorage.setItem(key, serialized);
      } else {
        this.memoryStore.set(key, serialized);
      }

      return true;
    }, false);
  }

  /**
   * Removes a value from storage
   * @param {string} key - Storage key
   * @returns {boolean} Success status
   */
  remove(key) {
    return trySafe(() => {
      // Validate key
      const keyValidation = validateStorageKey(key);
      if (!keyValidation.valid) {
        throw new Error(`Invalid storage key: ${key}`);
      }

      if (this.available) {
        localStorage.removeItem(key);
      } else {
        this.memoryStore.delete(key);
      }

      return true;
    }, false);
  }

  /**
   * Clears all game-related storage (only our keys, not entire localStorage)
   * @returns {boolean} Success status
   */
  clear() {
    return trySafe(() => {
      Object.values(STORAGE_KEYS).forEach(key => {
        this.remove(key);
      });
      return true;
    }, false);
  }

  /**
   * Gets theme from storage
   * @returns {string|null} Theme value or null
   */
  getTheme() {
    return this.get(STORAGE_KEYS.THEME, null, validateTheme);
  }

  /**
   * Sets theme in storage
   * @param {string} theme - Theme to store
   * @returns {boolean} Success status
   */
  setTheme(theme) {
    const success = this.set(STORAGE_KEYS.THEME, theme, validateTheme);
    if (!success) {
      handleError(
        new Error('Failed to save theme'),
        SAFE_ERROR_MESSAGES.STORAGE_ERROR
      );
    }
    return success;
  }

  /**
   * Gets high score from storage
   * @returns {number} High score
   */
  getHighScore() {
    const score = this.get(STORAGE_KEYS.HIGH_SCORE, 0);
    return safeParseInt(score, 0);
  }

  /**
   * Sets high score in storage
   * @param {number} score - Score to store
   * @returns {boolean} Success status
   */
  setHighScore(score) {
    const success = this.set(STORAGE_KEYS.HIGH_SCORE, score, validateScore);
    if (!success) {
      handleError(
        new Error('Failed to save high score'),
        SAFE_ERROR_MESSAGES.STORAGE_ERROR
      );
    }
    return success;
  }

  /**
   * Gets settings from storage
   * @returns {Object} Settings object
   */
  getSettings() {
    const defaults = {
      soundEnabled: true,
      confettiEnabled: true
    };

    const settings = this.get(STORAGE_KEYS.SETTINGS, defaults);

    // Validate settings structure
    if (typeof settings !== 'object' || settings === null) {
      return defaults;
    }

    return {
      soundEnabled: typeof settings.soundEnabled === 'boolean'
        ? settings.soundEnabled
        : defaults.soundEnabled,
      confettiEnabled: typeof settings.confettiEnabled === 'boolean'
        ? settings.confettiEnabled
        : defaults.confettiEnabled
    };
  }

  /**
   * Sets settings in storage
   * @param {Object} settings - Settings to store
   * @returns {boolean} Success status
   */
  setSettings(settings) {
    // Validate settings structure
    if (typeof settings !== 'object' || settings === null) {
      return false;
    }

    const success = this.set(STORAGE_KEYS.SETTINGS, settings);
    if (!success) {
      handleError(
        new Error('Failed to save settings'),
        SAFE_ERROR_MESSAGES.STORAGE_ERROR
      );
    }
    return success;
  }

  /**
   * Exports all data (for backup/debugging)
   * @returns {Object} All stored data
   */
  exportData() {
    return trySafe(() => {
      return {
        theme: this.getTheme(),
        highScore: this.getHighScore(),
        settings: this.getSettings(),
        timestamp: new Date().toISOString()
      };
    }, {});
  }

  /**
   * Imports data (for restore)
   * @param {Object} data - Data to import
   * @returns {boolean} Success status
   */
  importData(data) {
    return trySafe(() => {
      if (typeof data !== 'object' || data === null) {
        return false;
      }

      let success = true;

      if (data.theme) {
        success = this.setTheme(data.theme) && success;
      }

      if (data.highScore !== undefined) {
        success = this.setHighScore(data.highScore) && success;
      }

      if (data.settings) {
        success = this.setSettings(data.settings) && success;
      }

      return success;
    }, false);
  }
}

// Create singleton instance
const storage = new StorageManager();

// Export singleton
export default storage;

// Export keys for testing
export { STORAGE_KEYS };

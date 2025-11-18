/**
 * Theme Manager Module
 * Handles theme switching with proper validation and security
 */

import { getConfig } from '../config/config.js';
import { validateTheme } from '../utils/validator.js';
import { handleError, SAFE_ERROR_MESSAGES, trySafe } from '../utils/errorHandler.js';
import storage from './storageManager.js';

/**
 * Available themes
 */
export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  AUTO: 'auto'
};

/**
 * Theme Manager class
 */
class ThemeManager {
  constructor() {
    this.currentTheme = THEMES.AUTO;
    this.systemPrefersDark = false;
    this.mediaQuery = null;
  }

  /**
   * Initializes theme manager
   */
  initialize() {
    return trySafe(() => {
      // Set up media query for system preference
      if (window.matchMedia) {
        this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        this.systemPrefersDark = this.mediaQuery.matches;

        // Listen for system theme changes
        if (this.mediaQuery.addEventListener) {
          this.mediaQuery.addEventListener('change', (e) => {
            this.systemPrefersDark = e.matches;
            if (this.currentTheme === THEMES.AUTO) {
              this.applyTheme(THEMES.AUTO);
            }
          });
        } else if (this.mediaQuery.addListener) {
          // Fallback for older browsers
          this.mediaQuery.addListener((e) => {
            this.systemPrefersDark = e.matches;
            if (this.currentTheme === THEMES.AUTO) {
              this.applyTheme(THEMES.AUTO);
            }
          });
        }
      }

      // Load saved theme or use config default
      const savedTheme = storage.getTheme();
      const config = getConfig();

      if (savedTheme) {
        this.setTheme(savedTheme);
      } else {
        this.setTheme(config.defaultTheme || THEMES.AUTO);
      }

      return true;
    }, false);
  }

  /**
   * Gets the effective theme (resolves 'auto' to 'light' or 'dark')
   * @returns {string} Effective theme
   */
  getEffectiveTheme() {
    if (this.currentTheme === THEMES.AUTO) {
      return this.systemPrefersDark ? THEMES.DARK : THEMES.LIGHT;
    }
    return this.currentTheme;
  }

  /**
   * Applies theme to DOM
   * @param {string} theme - Theme to apply
   */
  applyTheme(theme) {
    return trySafe(() => {
      // Validate theme
      const validation = validateTheme(theme);
      if (!validation.valid) {
        throw new Error(`Invalid theme: ${theme}`);
      }

      const effectiveTheme = theme === THEMES.AUTO
        ? (this.systemPrefersDark ? THEMES.DARK : THEMES.LIGHT)
        : theme;

      const htmlElement = document.documentElement;

      if (effectiveTheme === THEMES.DARK) {
        htmlElement.classList.add('dark-mode');
        htmlElement.classList.remove('light-mode');
      } else {
        htmlElement.classList.add('light-mode');
        htmlElement.classList.remove('dark-mode');
      }

      // Update theme-color meta tag for mobile browsers
      this.updateThemeColor(effectiveTheme);

      return true;
    }, false);
  }

  /**
   * Updates theme-color meta tag
   * @param {string} theme - Current theme
   */
  updateThemeColor(theme) {
    trySafe(() => {
      let metaThemeColor = document.querySelector('meta[name="theme-color"]');

      if (!metaThemeColor) {
        metaThemeColor = document.createElement('meta');
        metaThemeColor.name = 'theme-color';
        document.head.appendChild(metaThemeColor);
      }

      // Set color based on theme
      const color = theme === THEMES.DARK ? '#1a1a2e' : '#f8f9fa';
      metaThemeColor.content = color;
    }, null);
  }

  /**
   * Sets theme
   * @param {string} theme - Theme to set
   * @returns {boolean} Success status
   */
  setTheme(theme) {
    // Validate theme
    const validation = validateTheme(theme);
    if (!validation.valid) {
      handleError(
        new Error(`Invalid theme: ${theme}`),
        SAFE_ERROR_MESSAGES.VALIDATION_FAILED
      );
      return false;
    }

    this.currentTheme = validation.value;

    // Apply theme to DOM
    const applied = this.applyTheme(this.currentTheme);

    if (applied) {
      // Save to storage
      storage.setTheme(this.currentTheme);
    }

    return applied;
  }

  /**
   * Gets current theme
   * @returns {string} Current theme
   */
  getTheme() {
    return this.currentTheme;
  }

  /**
   * Toggles between light and dark themes
   * If currently auto, switches to opposite of system preference
   * @returns {string} New theme
   */
  toggle() {
    const effectiveTheme = this.getEffectiveTheme();

    const newTheme = effectiveTheme === THEMES.DARK
      ? THEMES.LIGHT
      : THEMES.DARK;

    this.setTheme(newTheme);

    return newTheme;
  }

  /**
   * Cycles through all themes (light -> dark -> auto -> light)
   * @returns {string} New theme
   */
  cycle() {
    let newTheme;

    switch (this.currentTheme) {
      case THEMES.LIGHT:
        newTheme = THEMES.DARK;
        break;
      case THEMES.DARK:
        newTheme = THEMES.AUTO;
        break;
      case THEMES.AUTO:
      default:
        newTheme = THEMES.LIGHT;
        break;
    }

    this.setTheme(newTheme);

    return newTheme;
  }

  /**
   * Gets theme icon for UI display
   * @returns {string} Icon character
   */
  getThemeIcon() {
    const effectiveTheme = this.getEffectiveTheme();

    return effectiveTheme === THEMES.DARK ? '🌙' : '☀️';
  }

  /**
   * Gets theme label for UI display
   * @returns {string} Theme label
   */
  getThemeLabel() {
    switch (this.currentTheme) {
      case THEMES.LIGHT:
        return 'Light';
      case THEMES.DARK:
        return 'Dark';
      case THEMES.AUTO:
        return `Auto (${this.systemPrefersDark ? 'Dark' : 'Light'})`;
      default:
        return 'Unknown';
    }
  }

  /**
   * Checks if dark mode is currently active
   * @returns {boolean} True if dark mode active
   */
  isDarkMode() {
    return this.getEffectiveTheme() === THEMES.DARK;
  }

  /**
   * Forces theme update (useful after DOM changes)
   */
  refresh() {
    this.applyTheme(this.currentTheme);
  }
}

// Create singleton instance
const themeManager = new ThemeManager();

// Initialize theme as early as possible (before DOM loaded) to prevent flash
// This runs synchronously to avoid FOUC (Flash of Unstyled Content)
(function initializeThemeEarly() {
  try {
    const savedTheme = localStorage.getItem('linux-perms-theme');
    const prefersDark = window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    let initialTheme = 'light';

    if (savedTheme) {
      // Use saved theme
      if (savedTheme === 'dark') {
        initialTheme = 'dark';
      } else if (savedTheme === 'auto') {
        initialTheme = prefersDark ? 'dark' : 'light';
      }
    } else if (prefersDark) {
      // No saved preference, use system preference
      initialTheme = 'dark';
    }

    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark-mode');
    } else {
      document.documentElement.classList.add('light-mode');
    }
  } catch (e) {
    // Fail silently, theme manager will handle it later
  }
})();

export default themeManager;

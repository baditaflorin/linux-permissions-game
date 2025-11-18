/**
 * Test Harness Module
 * Provides a GUI for testing, debugging, and inspecting application state
 * Only loaded when VITE_ENABLE_TEST_HARNESS=true
 */

import { getConfig, getConfigSchema, validateConfig } from '../config/config.js';
import { sanitizeText } from '../utils/validator.js';
import storage from './storageManager.js';
import audioManager from './audioManager.js';
import themeManager from './themeManager.js';
import {
  generateRandomPermissions,
  octalPermissionToSymbolic,
  symbolicPermissionToOctal,
  getAllPermissionValues
} from './gameLogic.js';

/**
 * Test Harness UI
 */
class TestHarness {
  constructor() {
    this.container = null;
    this.isVisible = false;
  }

  /**
   * Creates the test harness UI
   */
  create() {
    if (this.container) {
      return;
    }

    this.container = document.createElement('div');
    this.container.id = 'test-harness';
    this.container.className = 'test-harness hidden';

    this.container.innerHTML = `
      <div class="test-harness-header">
        <h3>🧪 Test Harness</h3>
        <button id="test-harness-close" class="test-harness-close">×</button>
      </div>
      <div class="test-harness-content">
        <div class="test-section">
          <h4>Configuration</h4>
          <div id="config-display" class="config-display"></div>
          <button id="validate-config-btn" class="test-btn">Validate Config</button>
          <button id="export-config-btn" class="test-btn">Export Config</button>
        </div>

        <div class="test-section">
          <h4>Storage</h4>
          <div id="storage-display" class="storage-display"></div>
          <button id="export-storage-btn" class="test-btn">Export Data</button>
          <button id="clear-storage-btn" class="test-btn danger">Clear Data</button>
        </div>

        <div class="test-section">
          <h4>Audio Test</h4>
          <div class="button-group">
            <button id="test-sound-correct" class="test-btn">Correct</button>
            <button id="test-sound-incorrect" class="test-btn">Incorrect</button>
            <button id="test-sound-click" class="test-btn">Click</button>
            <button id="test-music-normal" class="test-btn">End Music</button>
            <button id="test-music-highscore" class="test-btn">High Score</button>
          </div>
          <div>Audio Initialized: <span id="audio-status">No</span></div>
        </div>

        <div class="test-section">
          <h4>Permission Converter</h4>
          <div class="converter">
            <div>
              <label>Octal (e.g., 755):</label>
              <input type="text" id="octal-input" placeholder="755" maxlength="3">
              <button id="convert-to-symbolic" class="test-btn">→ Symbolic</button>
            </div>
            <div>
              <label>Symbolic (e.g., rwxr-xr-x):</label>
              <input type="text" id="symbolic-input" placeholder="rwxr-xr-x" maxlength="9">
              <button id="convert-to-octal" class="test-btn">→ Octal</button>
            </div>
            <div id="conversion-result" class="conversion-result"></div>
          </div>
        </div>

        <div class="test-section">
          <h4>Permission Reference</h4>
          <div id="permission-reference" class="permission-reference"></div>
        </div>

        <div class="test-section">
          <h4>Random Permission Generator</h4>
          <button id="generate-random-btn" class="test-btn">Generate Random</button>
          <div id="random-permission-display" class="random-display"></div>
        </div>

        <div class="test-section">
          <h4>System Info</h4>
          <div id="system-info" class="system-info"></div>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);

    this.setupEventListeners();
    this.updateDisplays();

    // Add styles
    this.addStyles();
  }

  /**
   * Adds CSS styles for test harness
   */
  addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .test-harness {
        position: fixed;
        top: 20px;
        right: 20px;
        width: 400px;
        max-height: 80vh;
        background: var(--bg-secondary, #fff);
        border: 2px solid var(--border-color, #ccc);
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 9999;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .test-harness.hidden {
        display: none;
      }

      .test-harness-header {
        background: var(--primary-color, #007bff);
        color: white;
        padding: 12px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .test-harness-header h3 {
        margin: 0;
        font-size: 16px;
      }

      .test-harness-close {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        width: 30px;
        height: 30px;
      }

      .test-harness-content {
        overflow-y: auto;
        padding: 16px;
        max-height: calc(80vh - 60px);
      }

      .test-section {
        margin-bottom: 20px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--border-color, #eee);
      }

      .test-section:last-child {
        border-bottom: none;
      }

      .test-section h4 {
        margin: 0 0 12px 0;
        font-size: 14px;
        color: var(--text-primary, #333);
      }

      .test-btn {
        background: var(--primary-color, #007bff);
        color: white;
        border: none;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        margin: 4px 4px 4px 0;
      }

      .test-btn:hover {
        opacity: 0.9;
      }

      .test-btn.danger {
        background: #dc3545;
      }

      .config-display, .storage-display, .system-info {
        background: var(--bg-tertiary, #f8f9fa);
        padding: 8px;
        border-radius: 4px;
        font-family: monospace;
        font-size: 11px;
        margin-bottom: 8px;
        max-height: 150px;
        overflow-y: auto;
      }

      .converter {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .converter input {
        width: 100%;
        padding: 6px;
        border: 1px solid var(--border-color, #ccc);
        border-radius: 4px;
        font-family: monospace;
        margin: 4px 0;
      }

      .conversion-result {
        background: var(--bg-tertiary, #f8f9fa);
        padding: 8px;
        border-radius: 4px;
        font-family: monospace;
        min-height: 30px;
        margin-top: 8px;
      }

      .permission-reference {
        font-family: monospace;
        font-size: 11px;
      }

      .permission-reference div {
        padding: 4px;
        border-bottom: 1px solid var(--border-color, #eee);
      }

      .random-display {
        background: var(--bg-tertiary, #f8f9fa);
        padding: 8px;
        border-radius: 4px;
        font-family: monospace;
        margin-top: 8px;
        min-height: 40px;
      }

      .button-group {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 8px;
      }

      #test-harness-toggle {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--primary-color, #007bff);
        color: white;
        border: none;
        padding: 12px 16px;
        border-radius: 50px;
        cursor: pointer;
        font-size: 14px;
        font-weight: bold;
        z-index: 9998;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Sets up event listeners
   */
  setupEventListeners() {
    const closeBtn = this.container.querySelector('#test-harness-close');
    closeBtn.addEventListener('click', () => this.hide());

    // Configuration
    this.container.querySelector('#validate-config-btn').addEventListener('click', () => {
      const result = validateConfig();
      alert(result.valid ? 'Configuration is valid!' : `Errors: ${JSON.stringify(result.errors, null, 2)}`);
    });

    this.container.querySelector('#export-config-btn').addEventListener('click', () => {
      const config = getConfig();
      this.downloadJSON(config, 'config.json');
    });

    // Storage
    this.container.querySelector('#export-storage-btn').addEventListener('click', () => {
      const data = storage.exportData();
      this.downloadJSON(data, 'storage-data.json');
    });

    this.container.querySelector('#clear-storage-btn').addEventListener('click', () => {
      if (confirm('Clear all storage data?')) {
        storage.clear();
        this.updateDisplays();
        alert('Storage cleared!');
      }
    });

    // Audio tests
    this.container.querySelector('#test-sound-correct').addEventListener('click', () => {
      audioManager.playSound('correct');
    });

    this.container.querySelector('#test-sound-incorrect').addEventListener('click', () => {
      audioManager.playSound('incorrect');
    });

    this.container.querySelector('#test-sound-click').addEventListener('click', () => {
      audioManager.playSound('click');
    });

    this.container.querySelector('#test-music-normal').addEventListener('click', () => {
      audioManager.playMusic('endNormal');
    });

    this.container.querySelector('#test-music-highscore').addEventListener('click', () => {
      audioManager.playMusic('endHighScore');
    });

    // Permission converter
    this.container.querySelector('#convert-to-symbolic').addEventListener('click', () => {
      const octal = this.container.querySelector('#octal-input').value.trim();
      try {
        const symbolic = octalPermissionToSymbolic(octal);
        this.showConversionResult(`${octal} → ${symbolic}`);
      } catch (e) {
        this.showConversionResult(`Error: ${e.message}`, true);
      }
    });

    this.container.querySelector('#convert-to-octal').addEventListener('click', () => {
      const symbolic = this.container.querySelector('#symbolic-input').value.trim();
      try {
        const octal = symbolicPermissionToOctal(symbolic);
        this.showConversionResult(`${symbolic} → ${octal}`);
      } catch (e) {
        this.showConversionResult(`Error: ${e.message}`, true);
      }
    });

    // Random generator
    this.container.querySelector('#generate-random-btn').addEventListener('click', () => {
      const perms = generateRandomPermissions();
      const display = this.container.querySelector('#random-permission-display');
      display.textContent = `Symbolic: ${perms.symbolic}\nOctal: ${perms.octal}\nParts: [${perms.parts.join(', ')}]`;
    });
  }

  /**
   * Updates all displays
   */
  updateDisplays() {
    this.updateConfigDisplay();
    this.updateStorageDisplay();
    this.updateAudioStatus();
    this.updatePermissionReference();
    this.updateSystemInfo();
  }

  /**
   * Updates configuration display
   */
  updateConfigDisplay() {
    const config = getConfig();
    const display = this.container.querySelector('#config-display');
    display.textContent = JSON.stringify(config, null, 2);
  }

  /**
   * Updates storage display
   */
  updateStorageDisplay() {
    const data = storage.exportData();
    const display = this.container.querySelector('#storage-display');
    display.textContent = JSON.stringify(data, null, 2);
  }

  /**
   * Updates audio status
   */
  updateAudioStatus() {
    const status = this.container.querySelector('#audio-status');
    status.textContent = audioManager.isAvailable() ? 'Yes' : 'No';
  }

  /**
   * Updates permission reference
   */
  updatePermissionReference() {
    const all = getAllPermissionValues();
    const display = this.container.querySelector('#permission-reference');

    display.innerHTML = all.map(perm =>
      `<div><code>${perm.octal}</code> = <code>${perm.symbolic}</code> (${sanitizeText(perm.description)})</div>`
    ).join('');
  }

  /**
   * Updates system info
   */
  updateSystemInfo() {
    const display = this.container.querySelector('#system-info');
    const info = {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      cookiesEnabled: navigator.cookieEnabled,
      theme: themeManager.getTheme(),
      effectiveTheme: themeManager.getEffectiveTheme(),
      storageAvailable: storage.available
    };

    display.textContent = JSON.stringify(info, null, 2);
  }

  /**
   * Shows conversion result
   */
  showConversionResult(message, isError = false) {
    const display = this.container.querySelector('#conversion-result');
    display.textContent = message;
    display.style.color = isError ? 'red' : 'green';
  }

  /**
   * Downloads object as JSON
   */
  downloadJSON(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Shows the test harness
   */
  show() {
    if (!this.container) {
      this.create();
    }

    this.container.classList.remove('hidden');
    this.isVisible = true;
    this.updateDisplays();
  }

  /**
   * Hides the test harness
   */
  hide() {
    if (this.container) {
      this.container.classList.add('hidden');
      this.isVisible = false;
    }
  }

  /**
   * Toggles visibility
   */
  toggle() {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }
}

// Create singleton
const testHarness = new TestHarness();

// Add toggle button if test harness is enabled
export function initializeTestHarness() {
  const config = getConfig();

  if (config.enableTestHarness) {
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'test-harness-toggle';
    toggleBtn.textContent = '🧪 Test';
    toggleBtn.addEventListener('click', () => testHarness.toggle());

    document.body.appendChild(toggleBtn);

    // Keyboard shortcut: Ctrl+Shift+T
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        testHarness.toggle();
      }
    });
  }
}

export default testHarness;

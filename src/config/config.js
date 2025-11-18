/**
 * Configuration Module
 * Environment-driven configuration with validation and graceful fallbacks
 * All configuration is validated at startup to fail fast on misconfiguration
 */

/**
 * Configuration Schema
 * Defines all configuration options with their types, defaults, and validation rules
 */
const CONFIG_SCHEMA = {
  maxRoundsPerPhase: {
    type: 'number',
    default: 5,
    min: 1,
    max: 20,
    envKey: 'VITE_MAX_ROUNDS_PER_PHASE',
    description: 'Number of rounds per game phase'
  },
  quizTimeSeconds: {
    type: 'number',
    default: 60,
    min: 10,
    max: 300,
    envKey: 'VITE_QUIZ_TIME_SECONDS',
    description: 'Time limit for timed quiz in seconds'
  },
  enableSound: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_SOUND',
    description: 'Enable sound effects'
  },
  enableConfetti: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_CONFETTI',
    description: 'Enable confetti celebrations'
  },
  defaultTheme: {
    type: 'string',
    default: 'auto',
    enum: ['light', 'dark', 'auto'],
    envKey: 'VITE_DEFAULT_THEME',
    description: 'Default theme (light, dark, or auto)'
  },
  debugMode: {
    type: 'boolean',
    default: false,
    envKey: 'VITE_DEBUG_MODE',
    description: 'Enable debug logging'
  },
  enableTestHarness: {
    type: 'boolean',
    default: false,
    envKey: 'VITE_ENABLE_TEST_HARNESS',
    description: 'Enable test harness UI'
  },
  enableCSP: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_CSP',
    description: 'Enable Content Security Policy'
  },
  strictMode: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_STRICT_MODE',
    description: 'Enable strict validation and security checks'
  },
  enableTimerQuiz: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_TIMER_QUIZ',
    description: 'Enable timed quiz mode'
  },
  enableHighScore: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_HIGH_SCORE',
    description: 'Enable high score tracking'
  },
  enableDarkMode: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_DARK_MODE',
    description: 'Enable dark mode support'
  },
  language: {
    type: 'string',
    default: 'en',
    enum: ['en'],
    envKey: 'VITE_LANGUAGE',
    description: 'Interface language'
  },
  timezone: {
    type: 'string',
    default: 'UTC',
    envKey: 'VITE_TIMEZONE',
    description: 'Timezone for timestamps'
  }
};

/**
 * Validation Errors
 */
class ConfigValidationError extends Error {
  constructor(message, field, value) {
    super(message);
    this.name = 'ConfigValidationError';
    this.field = field;
    this.value = value;
  }
}

/**
 * Sanitizes and validates a single configuration value
 * @param {string} key - Configuration key
 * @param {*} value - Value to validate
 * @param {Object} schema - Schema definition for this key
 * @returns {*} Validated and sanitized value
 * @throws {ConfigValidationError} If validation fails in strict mode
 */
function validateConfigValue(key, value, schema) {
  // If value is undefined/null, use default
  if (value === undefined || value === null || value === '') {
    return schema.default;
  }

  // Type conversion and validation
  switch (schema.type) {
    case 'number': {
      const num = Number(value);
      if (isNaN(num)) {
        throw new ConfigValidationError(
          `Invalid number for ${key}: ${value}`,
          key,
          value
        );
      }

      // Range validation
      if (schema.min !== undefined && num < schema.min) {
        throw new ConfigValidationError(
          `Value for ${key} (${num}) is below minimum (${schema.min})`,
          key,
          num
        );
      }
      if (schema.max !== undefined && num > schema.max) {
        throw new ConfigValidationError(
          `Value for ${key} (${num}) exceeds maximum (${schema.max})`,
          key,
          num
        );
      }

      return num;
    }

    case 'boolean': {
      if (typeof value === 'boolean') {
        return value;
      }
      const str = String(value).toLowerCase().trim();
      if (str === 'true' || str === '1' || str === 'yes') {
        return true;
      }
      if (str === 'false' || str === '0' || str === 'no') {
        return false;
      }
      throw new ConfigValidationError(
        `Invalid boolean for ${key}: ${value}`,
        key,
        value
      );
    }

    case 'string': {
      const str = String(value).trim();

      // Enum validation
      if (schema.enum && !schema.enum.includes(str)) {
        throw new ConfigValidationError(
          `Invalid value for ${key}: ${str}. Must be one of: ${schema.enum.join(', ')}`,
          key,
          str
        );
      }

      return str;
    }

    default:
      throw new ConfigValidationError(
        `Unknown type ${schema.type} for ${key}`,
        key,
        value
      );
  }
}

/**
 * Loads configuration from environment variables with validation
 * @returns {Object} Validated configuration object
 */
function loadConfig() {
  const config = {};
  const errors = [];
  const warnings = [];

  // Load and validate each configuration value
  for (const [key, schema] of Object.entries(CONFIG_SCHEMA)) {
    try {
      // Get value from environment (Vite uses import.meta.env)
      const envValue = typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env[schema.envKey]
        : undefined;

      config[key] = validateConfigValue(key, envValue, schema);

      // Log if using default value
      if (envValue === undefined && schema.envKey) {
        warnings.push(`${key}: Using default value (${schema.default})`);
      }
    } catch (error) {
      if (error instanceof ConfigValidationError) {
        errors.push(error);
        // Use default value on error if not in strict mode
        config[key] = schema.default;
        warnings.push(`${key}: Validation error, using default (${schema.default})`);
      } else {
        throw error;
      }
    }
  }

  // Log warnings in debug mode
  if (config.debugMode && warnings.length > 0) {
    console.warn('[Config] Warnings:', warnings);
  }

  // In strict mode, fail on any validation errors
  if (config.strictMode && errors.length > 0) {
    const errorMessages = errors.map(e => e.message).join('\n');
    throw new Error(`Configuration validation failed:\n${errorMessages}`);
  }

  // Freeze configuration to prevent runtime modifications
  return Object.freeze(config);
}

/**
 * Gets the current configuration
 * Loads and caches configuration on first access
 */
let configCache = null;

export function getConfig() {
  if (!configCache) {
    try {
      configCache = loadConfig();
    } catch (error) {
      // Graceful failure: log error and return defaults
      console.error('[Config] Failed to load configuration:', error.message);

      // Build default configuration
      const defaultConfig = {};
      for (const [key, schema] of Object.entries(CONFIG_SCHEMA)) {
        defaultConfig[key] = schema.default;
      }

      configCache = Object.freeze(defaultConfig);
    }
  }
  return configCache;
}

/**
 * Validates configuration without loading it
 * Useful for pre-startup validation
 * @returns {Object} { valid: boolean, errors: Array, warnings: Array }
 */
export function validateConfig() {
  const errors = [];
  const warnings = [];

  for (const [key, schema] of Object.entries(CONFIG_SCHEMA)) {
    try {
      const envValue = typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env[schema.envKey]
        : undefined;

      if (envValue === undefined) {
        warnings.push({
          key,
          message: `Missing ${schema.envKey}, will use default: ${schema.default}`
        });
      } else {
        validateConfigValue(key, envValue, schema);
      }
    } catch (error) {
      if (error instanceof ConfigValidationError) {
        errors.push({
          key: error.field,
          value: error.value,
          message: error.message
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Gets configuration schema (useful for documentation and UI)
 * @returns {Object} Configuration schema
 */
export function getConfigSchema() {
  return CONFIG_SCHEMA;
}

/**
 * Resets configuration cache (useful for testing)
 */
export function resetConfig() {
  configCache = null;
}

// Export error class for testing
export { ConfigValidationError };

/**
 * Error Handling Module
 * Provides safe, non-leaking error messages and centralized error handling
 */

import { getConfig } from '../config/config.js';

/**
 * Error severity levels
 */
export const ErrorLevel = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical'
};

/**
 * Safe error messages - never expose internal details
 */
const SAFE_ERROR_MESSAGES = {
  VALIDATION_FAILED: 'Invalid input provided',
  STORAGE_ERROR: 'Unable to save data',
  STORAGE_READ_ERROR: 'Unable to load data',
  AUDIO_ERROR: 'Audio unavailable',
  CONFIG_ERROR: 'Configuration error',
  PHASE_ERROR: 'Unable to navigate',
  GAME_ERROR: 'Game error occurred',
  NETWORK_ERROR: 'Network unavailable',
  UNKNOWN_ERROR: 'An error occurred'
};

/**
 * Error class with safe messaging
 */
export class SafeError extends Error {
  constructor(message, internalDetails = {}, level = ErrorLevel.ERROR) {
    // User-facing message is always safe
    super(message);
    this.name = 'SafeError';
    this.level = level;
    this.timestamp = new Date().toISOString();

    // Internal details are only logged in debug mode, never shown to user
    this.internalDetails = internalDetails;
  }

  /**
   * Gets user-safe error message
   */
  getUserMessage() {
    return this.message;
  }

  /**
   * Gets full error details (only for logging)
   */
  getInternalDetails() {
    return {
      message: this.message,
      level: this.level,
      timestamp: this.timestamp,
      ...this.internalDetails
    };
  }
}

/**
 * Creates a safe error from any error object
 * @param {Error|string} error - Original error
 * @param {string} safeMessage - Safe message to show user
 * @param {string} level - Error level
 * @returns {SafeError}
 */
export function createSafeError(error, safeMessage = SAFE_ERROR_MESSAGES.UNKNOWN_ERROR, level = ErrorLevel.ERROR) {
  const internalDetails = {};

  if (error instanceof Error) {
    internalDetails.originalMessage = error.message;
    internalDetails.stack = error.stack;
    internalDetails.name = error.name;
  } else if (typeof error === 'string') {
    internalDetails.originalMessage = error;
  } else {
    internalDetails.originalValue = String(error);
  }

  return new SafeError(safeMessage, internalDetails, level);
}

/**
 * Logs error safely
 * In production: only logs safe message
 * In debug mode: logs full details
 * @param {Error|SafeError} error - Error to log
 */
export function logError(error) {
  const config = getConfig();

  if (config.debugMode) {
    // Debug mode: log full details
    if (error instanceof SafeError) {
      console.error('[Error]', error.getInternalDetails());
    } else {
      console.error('[Error]', {
        message: error.message,
        stack: error.stack,
        error
      });
    }
  } else {
    // Production: only log safe message
    const safeMessage = error instanceof SafeError
      ? error.getUserMessage()
      : SAFE_ERROR_MESSAGES.UNKNOWN_ERROR;

    console.error('[Error]', safeMessage);
  }
}

/**
 * Handles error with logging and optional user notification
 * @param {Error|string} error - Error to handle
 * @param {string} safeMessage - Safe message for user
 * @param {Function} notifyUser - Optional callback to notify user
 * @returns {SafeError}
 */
export function handleError(error, safeMessage = SAFE_ERROR_MESSAGES.UNKNOWN_ERROR, notifyUser = null) {
  const safeError = error instanceof SafeError
    ? error
    : createSafeError(error, safeMessage);

  logError(safeError);

  if (notifyUser && typeof notifyUser === 'function') {
    try {
      notifyUser(safeError.getUserMessage());
    } catch (notifyError) {
      // Even notification failed, log it
      console.error('[Error] Failed to notify user:', notifyError);
    }
  }

  return safeError;
}

/**
 * Wraps a function with error handling
 * @param {Function} fn - Function to wrap
 * @param {string} errorMessage - Message to show on error
 * @param {*} defaultReturn - Default value to return on error
 * @returns {Function}
 */
export function withErrorHandling(fn, errorMessage = SAFE_ERROR_MESSAGES.UNKNOWN_ERROR, defaultReturn = null) {
  return function(...args) {
    try {
      return fn.apply(this, args);
    } catch (error) {
      handleError(error, errorMessage);
      return defaultReturn;
    }
  };
}

/**
 * Wraps an async function with error handling
 * @param {Function} fn - Async function to wrap
 * @param {string} errorMessage - Message to show on error
 * @param {*} defaultReturn - Default value to return on error
 * @returns {Function}
 */
export function withAsyncErrorHandling(fn, errorMessage = SAFE_ERROR_MESSAGES.UNKNOWN_ERROR, defaultReturn = null) {
  return async function(...args) {
    try {
      return await fn.apply(this, args);
    } catch (error) {
      handleError(error, errorMessage);
      return defaultReturn;
    }
  };
}

/**
 * Validates and handles validation errors
 * @param {Object} validationResult - Result from validator function
 * @param {string} fieldName - Name of field being validated
 * @throws {SafeError} If validation fails
 */
export function assertValid(validationResult, fieldName = 'Input') {
  if (!validationResult.valid) {
    const config = getConfig();

    // In debug mode, include field name and error details
    const internalDetails = {
      fieldName,
      errors: validationResult.error || validationResult.errors
    };

    // User message is always generic
    throw new SafeError(
      SAFE_ERROR_MESSAGES.VALIDATION_FAILED,
      internalDetails,
      ErrorLevel.WARNING
    );
  }

  return validationResult.value;
}

/**
 * Try-catch wrapper with safe error handling
 * @param {Function} fn - Function to execute
 * @param {*} defaultValue - Value to return on error
 * @returns {*} Result of function or default value
 */
export function trySafe(fn, defaultValue = null) {
  try {
    return fn();
  } catch (error) {
    logError(error);
    return defaultValue;
  }
}

/**
 * Async try-catch wrapper with safe error handling
 * @param {Function} fn - Async function to execute
 * @param {*} defaultValue - Value to return on error
 * @returns {Promise<*>} Result of function or default value
 */
export async function tryAsyncSafe(fn, defaultValue = null) {
  try {
    return await fn();
  } catch (error) {
    logError(error);
    return defaultValue;
  }
}

/**
 * Creates a rate-limited error logger (prevents log spam)
 * @param {number} maxErrors - Maximum errors per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Function} Rate-limited log function
 */
export function createRateLimitedLogger(maxErrors = 10, windowMs = 60000) {
  let errorCount = 0;
  let windowStart = Date.now();
  let suppressed = 0;

  return function(error, message = SAFE_ERROR_MESSAGES.UNKNOWN_ERROR) {
    const now = Date.now();

    // Reset window if needed
    if (now - windowStart > windowMs) {
      if (suppressed > 0) {
        console.warn(`[Error] Suppressed ${suppressed} errors in last ${windowMs}ms`);
      }
      errorCount = 0;
      windowStart = now;
      suppressed = 0;
    }

    // Log if under rate limit
    if (errorCount < maxErrors) {
      handleError(error, message);
      errorCount++;
    } else {
      suppressed++;
    }
  };
}

/**
 * Global error handler for uncaught errors
 */
export function setupGlobalErrorHandler() {
  window.addEventListener('error', (event) => {
    event.preventDefault(); // Prevent default browser error handling

    const error = event.error || new Error(event.message);
    handleError(error, SAFE_ERROR_MESSAGES.UNKNOWN_ERROR);
  });

  window.addEventListener('unhandledrejection', (event) => {
    event.preventDefault(); // Prevent default browser error handling

    const error = event.reason || new Error('Unhandled promise rejection');
    handleError(error, SAFE_ERROR_MESSAGES.UNKNOWN_ERROR);
  });
}

/**
 * Error boundary for DOM operations
 * @param {Function} operation - DOM operation to perform
 * @param {Element} fallbackElement - Fallback element if operation fails
 * @returns {*}
 */
export function domSafe(operation, fallbackElement = null) {
  try {
    return operation();
  } catch (error) {
    handleError(
      error,
      SAFE_ERROR_MESSAGES.UNKNOWN_ERROR,
      null
    );
    return fallbackElement;
  }
}

// Export error messages for use in other modules
export { SAFE_ERROR_MESSAGES };

/**
 * Input Validation and Sanitization Module
 * All input validation with security-first approach
 */

/**
 * Validates numeric input within a range
 * @param {*} value - Value to validate
 * @param {number} min - Minimum allowed value
 * @param {number} max - Maximum allowed value
 * @returns {{valid: boolean, value?: number, error?: string}}
 */
export function validateNumber(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  // Type coercion defense
  if (value === null || value === undefined) {
    return { valid: false, error: 'Value is required' };
  }

  const num = Number(value);

  // NaN check
  if (isNaN(num) || !isFinite(num)) {
    return { valid: false, error: 'Invalid number' };
  }

  // Range check
  if (num < min) {
    return { valid: false, error: `Value below minimum (${min})` };
  }

  if (num > max) {
    return { valid: false, error: `Value exceeds maximum (${max})` };
  }

  return { valid: true, value: num };
}

/**
 * Validates octal permission value (0-7)
 * @param {*} value - Value to validate
 * @returns {{valid: boolean, value?: number, error?: string}}
 */
export function validateOctalDigit(value) {
  const result = validateNumber(value, 0, 7);
  if (!result.valid) {
    return { valid: false, error: 'Invalid octal digit (must be 0-7)' };
  }

  // Ensure it's an integer
  if (!Number.isInteger(result.value)) {
    return { valid: false, error: 'Octal digit must be an integer' };
  }

  return result;
}

/**
 * Validates full octal permission string (000-777)
 * @param {*} value - Value to validate
 * @returns {{valid: boolean, value?: string, error?: string}}
 */
export function validateOctalPermission(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return { valid: false, error: 'Permission must be a string or number' };
  }

  const str = String(value).trim();

  // Length check
  if (str.length < 1 || str.length > 3) {
    return { valid: false, error: 'Permission must be 1-3 digits' };
  }

  // Format check - only digits
  if (!/^[0-7]+$/.test(str)) {
    return { valid: false, error: 'Permission must contain only digits 0-7' };
  }

  // Validate each digit
  for (let i = 0; i < str.length; i++) {
    const digit = parseInt(str[i]);
    if (digit < 0 || digit > 7) {
      return { valid: false, error: `Invalid octal digit: ${digit}` };
    }
  }

  // Pad to 3 digits if needed
  const padded = str.padStart(3, '0');

  return { valid: true, value: padded };
}

/**
 * Validates symbolic permission string (e.g., "rwxr-xr--")
 * @param {*} value - Value to validate
 * @returns {{valid: boolean, value?: string, error?: string}}
 */
export function validateSymbolicPermission(value) {
  if (typeof value !== 'string') {
    return { valid: false, error: 'Symbolic permission must be a string' };
  }

  const str = value.trim();

  // Length check - must be exactly 9 characters
  if (str.length !== 9) {
    return { valid: false, error: 'Symbolic permission must be 9 characters' };
  }

  // Pattern check - only r, w, x, or -
  if (!/^[rwx-]{9}$/.test(str)) {
    return { valid: false, error: 'Invalid characters in permission string' };
  }

  // Position validation (each position has specific valid characters)
  const positions = [
    { idx: 0, chars: 'r-', name: 'user read' },
    { idx: 1, chars: 'w-', name: 'user write' },
    { idx: 2, chars: 'x-', name: 'user execute' },
    { idx: 3, chars: 'r-', name: 'group read' },
    { idx: 4, chars: 'w-', name: 'group write' },
    { idx: 5, chars: 'x-', name: 'group execute' },
    { idx: 6, chars: 'r-', name: 'other read' },
    { idx: 7, chars: 'w-', name: 'other write' },
    { idx: 8, chars: 'x-', name: 'other execute' }
  ];

  for (const pos of positions) {
    if (!pos.chars.includes(str[pos.idx])) {
      return {
        valid: false,
        error: `Invalid character at position ${pos.idx} (${pos.name})`
      };
    }
  }

  return { valid: true, value: str };
}

/**
 * Validates phase number
 * @param {*} value - Value to validate
 * @param {number} maxPhase - Maximum phase number
 * @returns {{valid: boolean, value?: number, error?: string}}
 */
export function validatePhase(value, maxPhase = 7) {
  const result = validateNumber(value, 0, maxPhase);
  if (!result.valid) {
    return { valid: false, error: 'Invalid phase number' };
  }

  if (!Number.isInteger(result.value)) {
    return { valid: false, error: 'Phase must be an integer' };
  }

  return result;
}

/**
 * Validates localStorage key (prevent injection)
 * @param {*} key - Key to validate
 * @returns {{valid: boolean, value?: string, error?: string}}
 */
export function validateStorageKey(key) {
  if (typeof key !== 'string') {
    return { valid: false, error: 'Storage key must be a string' };
  }

  const str = key.trim();

  // Empty check
  if (str.length === 0) {
    return { valid: false, error: 'Storage key cannot be empty' };
  }

  // Length check
  if (str.length > 100) {
    return { valid: false, error: 'Storage key too long' };
  }

  // Pattern check - alphanumeric, underscore, hyphen only
  if (!/^[a-zA-Z0-9_-]+$/.test(str)) {
    return { valid: false, error: 'Storage key contains invalid characters' };
  }

  return { valid: true, value: str };
}

/**
 * Sanitizes HTML text content (prevents XSS)
 * Removes all HTML tags and dangerous characters
 * @param {*} value - Value to sanitize
 * @returns {string} Safe text content
 */
export function sanitizeText(value) {
  if (value === null || value === undefined) {
    return '';
  }

  const str = String(value);

  // Remove HTML tags
  const withoutTags = str.replace(/<[^>]*>/g, '');

  // Escape dangerous characters
  const escaped = withoutTags
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');

  return escaped;
}

/**
 * Sanitizes and validates theme value
 * @param {*} value - Theme value to validate
 * @returns {{valid: boolean, value?: string, error?: string}}
 */
export function validateTheme(value) {
  if (typeof value !== 'string') {
    return { valid: false, error: 'Theme must be a string' };
  }

  const str = value.trim().toLowerCase();

  const validThemes = ['light', 'dark', 'auto'];
  if (!validThemes.includes(str)) {
    return {
      valid: false,
      error: `Invalid theme. Must be one of: ${validThemes.join(', ')}`
    };
  }

  return { valid: true, value: str };
}

/**
 * Validates boolean value
 * @param {*} value - Value to validate
 * @returns {{valid: boolean, value?: boolean, error?: string}}
 */
export function validateBoolean(value) {
  if (typeof value === 'boolean') {
    return { valid: true, value };
  }

  if (typeof value === 'string') {
    const str = value.trim().toLowerCase();
    if (str === 'true' || str === '1' || str === 'yes') {
      return { valid: true, value: true };
    }
    if (str === 'false' || str === '0' || str === 'no') {
      return { valid: true, value: false };
    }
  }

  if (typeof value === 'number') {
    return { valid: true, value: value !== 0 };
  }

  return { valid: false, error: 'Invalid boolean value' };
}

/**
 * Validates array of values
 * @param {*} value - Value to validate
 * @param {Function} itemValidator - Validator function for each item
 * @returns {{valid: boolean, value?: Array, errors?: Array}}
 */
export function validateArray(value, itemValidator) {
  if (!Array.isArray(value)) {
    return { valid: false, errors: ['Value must be an array'] };
  }

  const results = value.map((item, index) => ({
    index,
    ...itemValidator(item)
  }));

  const errors = results
    .filter(r => !r.valid)
    .map(r => `Item ${r.index}: ${r.error}`);

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    value: results.map(r => r.value)
  };
}

/**
 * Safe parseInt with validation
 * @param {*} value - Value to parse
 * @param {number} defaultValue - Default value if parsing fails
 * @returns {number}
 */
export function safeParseInt(value, defaultValue = 0) {
  if (value === null || value === undefined) {
    return defaultValue;
  }

  const num = parseInt(value, 10);

  if (isNaN(num) || !isFinite(num)) {
    return defaultValue;
  }

  return num;
}

/**
 * Validates score value
 * @param {*} value - Score to validate
 * @returns {{valid: boolean, value?: number, error?: string}}
 */
export function validateScore(value) {
  const result = validateNumber(value, 0, 999999);
  if (!result.valid) {
    return { valid: false, error: 'Invalid score' };
  }

  if (!Number.isInteger(result.value)) {
    return { valid: false, error: 'Score must be an integer' };
  }

  return result;
}

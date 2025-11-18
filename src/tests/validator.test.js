/**
 * Validator Module Tests
 * Tests for input validation and sanitization with security focus
 */

import { describe, it, expect } from 'vitest';
import {
  validateNumber,
  validateOctalDigit,
  validateOctalPermission,
  validateSymbolicPermission,
  validatePhase,
  validateStorageKey,
  sanitizeText,
  validateTheme,
  validateBoolean,
  validateScore,
  safeParseInt
} from '../utils/validator.js';

describe('Validator Module', () => {
  describe('validateNumber', () => {
    it('should validate valid numbers', () => {
      const result = validateNumber(5, 0, 10);
      expect(result.valid).toBe(true);
      expect(result.value).toBe(5);
    });

    it('should reject NaN', () => {
      const result = validateNumber('not a number');
      expect(result.valid).toBe(false);
    });

    it('should reject numbers below minimum', () => {
      const result = validateNumber(-1, 0, 10);
      expect(result.valid).toBe(false);
    });

    it('should reject numbers above maximum', () => {
      const result = validateNumber(11, 0, 10);
      expect(result.valid).toBe(false);
    });

    it('should reject null and undefined', () => {
      expect(validateNumber(null).valid).toBe(false);
      expect(validateNumber(undefined).valid).toBe(false);
    });

    it('should reject Infinity', () => {
      expect(validateNumber(Infinity).valid).toBe(false);
      expect(validateNumber(-Infinity).valid).toBe(false);
    });
  });

  describe('validateOctalDigit', () => {
    it('should validate digits 0-7', () => {
      for (let i = 0; i <= 7; i++) {
        const result = validateOctalDigit(i);
        expect(result.valid).toBe(true);
        expect(result.value).toBe(i);
      }
    });

    it('should reject digits outside 0-7', () => {
      expect(validateOctalDigit(8).valid).toBe(false);
      expect(validateOctalDigit(-1).valid).toBe(false);
      expect(validateOctalDigit(10).valid).toBe(false);
    });

    it('should reject non-integers', () => {
      expect(validateOctalDigit(3.5).valid).toBe(false);
    });
  });

  describe('validateOctalPermission', () => {
    it('should validate correct octal permissions', () => {
      const valid = ['0', '7', '77', '777', '644', '755', '000'];
      valid.forEach(perm => {
        const result = validateOctalPermission(perm);
        expect(result.valid).toBe(true);
      });
    });

    it('should pad short permissions', () => {
      const result = validateOctalPermission('7');
      expect(result.valid).toBe(true);
      expect(result.value).toBe('007');
    });

    it('should reject invalid octal digits', () => {
      const invalid = ['8', '9', '888', '999'];
      invalid.forEach(perm => {
        const result = validateOctalPermission(perm);
        expect(result.valid).toBe(false);
      });
    });

    it('should reject non-string/non-number input', () => {
      expect(validateOctalPermission(null).valid).toBe(false);
      expect(validateOctalPermission(undefined).valid).toBe(false);
      expect(validateOctalPermission({}).valid).toBe(false);
    });

    it('should reject permissions longer than 3 digits', () => {
      expect(validateOctalPermission('7777').valid).toBe(false);
    });
  });

  describe('validateSymbolicPermission', () => {
    it('should validate correct symbolic permissions', () => {
      const valid = ['rwxrwxrwx', 'r--r--r--', 'rwxr-xr-x', '---------'];
      valid.forEach(perm => {
        const result = validateSymbolicPermission(perm);
        expect(result.valid).toBe(true);
        expect(result.value).toBe(perm);
      });
    });

    it('should reject wrong length', () => {
      expect(validateSymbolicPermission('rwx').valid).toBe(false);
      expect(validateSymbolicPermission('rwxrwxrwxrwx').valid).toBe(false);
    });

    it('should reject invalid characters', () => {
      const invalid = ['rwxrwxrwX', 'rwxrwxrw?', 'abcdefghi'];
      invalid.forEach(perm => {
        const result = validateSymbolicPermission(perm);
        expect(result.valid).toBe(false);
      });
    });

    it('should reject non-string input', () => {
      expect(validateSymbolicPermission(123).valid).toBe(false);
      expect(validateSymbolicPermission(null).valid).toBe(false);
    });
  });

  describe('validatePhase', () => {
    it('should validate phases 0-7', () => {
      for (let i = 0; i <= 7; i++) {
        const result = validatePhase(i);
        expect(result.valid).toBe(true);
        expect(result.value).toBe(i);
      }
    });

    it('should reject invalid phases', () => {
      expect(validatePhase(-1).valid).toBe(false);
      expect(validatePhase(8).valid).toBe(false);
      expect(validatePhase(100).valid).toBe(false);
    });

    it('should reject non-integer phases', () => {
      expect(validatePhase(3.5).valid).toBe(false);
    });
  });

  describe('validateStorageKey - Security Tests', () => {
    it('should validate safe storage keys', () => {
      const valid = ['theme', 'high-score', 'user_settings', 'abc123'];
      valid.forEach(key => {
        const result = validateStorageKey(key);
        expect(result.valid).toBe(true);
        expect(result.value).toBe(key);
      });
    });

    it('should reject empty keys', () => {
      expect(validateStorageKey('').valid).toBe(false);
      expect(validateStorageKey('   ').valid).toBe(false);
    });

    it('should reject keys that are too long', () => {
      const longKey = 'a'.repeat(101);
      expect(validateStorageKey(longKey).valid).toBe(false);
    });

    it('should reject keys with dangerous characters (XSS protection)', () => {
      const dangerous = [
        '<script>',
        'key<script>alert(1)</script>',
        'key\x00null',
        '../../../etc/passwd',
        'key;rm -rf /',
        'key`whoami`',
        'key$(whoami)',
        'key|whoami'
      ];

      dangerous.forEach(key => {
        const result = validateStorageKey(key);
        expect(result.valid).toBe(false);
      });
    });

    it('should reject non-string keys', () => {
      expect(validateStorageKey(123).valid).toBe(false);
      expect(validateStorageKey(null).valid).toBe(false);
      expect(validateStorageKey(undefined).valid).toBe(false);
    });
  });

  describe('sanitizeText - XSS Protection Tests', () => {
    it('should sanitize HTML tags', () => {
      expect(sanitizeText('<script>alert(1)</script>')).toBe('');
      expect(sanitizeText('<div>Hello</div>')).toBe('Hello');
      expect(sanitizeText('Hello <b>World</b>')).toBe('Hello World');
    });

    it('should escape dangerous characters', () => {
      expect(sanitizeText('<')).toBe('&lt;');
      expect(sanitizeText('>')).toBe('&gt;');
      expect(sanitizeText('&')).toBe('&amp;');
      expect(sanitizeText('"')).toBe('&quot;');
      expect(sanitizeText("'")).toBe('&#x27;');
      expect(sanitizeText('/')).toBe('&#x2F;');
    });

    it('should handle XSS injection attempts', () => {
      const xssAttempts = [
        '<img src=x onerror=alert(1)>',
        'javascript:alert(1)',
        '<iframe src="javascript:alert(1)">',
        '<svg onload=alert(1)>',
        '"><script>alert(1)</script>',
        "'-alert(1)-'",
        '<body onload=alert(1)>'
      ];

      xssAttempts.forEach(attempt => {
        const sanitized = sanitizeText(attempt);
        expect(sanitized).not.toContain('<');
        expect(sanitized).not.toContain('>');
        expect(sanitized).not.toContain('javascript:');
      });
    });

    it('should handle null and undefined', () => {
      expect(sanitizeText(null)).toBe('');
      expect(sanitizeText(undefined)).toBe('');
    });

    it('should convert non-strings', () => {
      expect(sanitizeText(123)).toBe('123');
      expect(sanitizeText(true)).toBe('true');
    });
  });

  describe('validateTheme', () => {
    it('should validate allowed themes', () => {
      const valid = ['light', 'dark', 'auto'];
      valid.forEach(theme => {
        const result = validateTheme(theme);
        expect(result.valid).toBe(true);
        expect(result.value).toBe(theme);
      });
    });

    it('should be case-insensitive', () => {
      expect(validateTheme('LIGHT').valid).toBe(true);
      expect(validateTheme('Dark').valid).toBe(true);
      expect(validateTheme('AUTO').valid).toBe(true);
    });

    it('should reject invalid themes', () => {
      const invalid = ['red', 'blue', 'custom', ''];
      invalid.forEach(theme => {
        expect(validateTheme(theme).valid).toBe(false);
      });
    });

    it('should reject non-string input', () => {
      expect(validateTheme(123).valid).toBe(false);
      expect(validateTheme(null).valid).toBe(false);
    });
  });

  describe('validateBoolean', () => {
    it('should validate boolean values', () => {
      expect(validateBoolean(true).value).toBe(true);
      expect(validateBoolean(false).value).toBe(false);
    });

    it('should validate string representations', () => {
      expect(validateBoolean('true').value).toBe(true);
      expect(validateBoolean('false').value).toBe(false);
      expect(validateBoolean('yes').value).toBe(true);
      expect(validateBoolean('no').value).toBe(false);
      expect(validateBoolean('1').value).toBe(true);
      expect(validateBoolean('0').value).toBe(false);
    });

    it('should validate numeric values', () => {
      expect(validateBoolean(1).value).toBe(true);
      expect(validateBoolean(0).value).toBe(false);
      expect(validateBoolean(42).value).toBe(true);
    });

    it('should reject invalid boolean strings', () => {
      expect(validateBoolean('invalid').valid).toBe(false);
      expect(validateBoolean('maybe').valid).toBe(false);
    });
  });

  describe('validateScore', () => {
    it('should validate positive scores', () => {
      expect(validateScore(0).valid).toBe(true);
      expect(validateScore(100).valid).toBe(true);
      expect(validateScore(999999).valid).toBe(true);
    });

    it('should reject negative scores', () => {
      expect(validateScore(-1).valid).toBe(false);
    });

    it('should reject non-integer scores', () => {
      expect(validateScore(3.14).valid).toBe(false);
    });

    it('should reject extremely large scores', () => {
      expect(validateScore(1000000).valid).toBe(false);
    });
  });

  describe('safeParseInt', () => {
    it('should parse valid integers', () => {
      expect(safeParseInt('42')).toBe(42);
      expect(safeParseInt(42)).toBe(42);
      expect(safeParseInt('0')).toBe(0);
    });

    it('should return default for invalid input', () => {
      expect(safeParseInt('not a number', 10)).toBe(10);
      expect(safeParseInt(null, 5)).toBe(5);
      expect(safeParseInt(undefined, 0)).toBe(0);
    });

    it('should handle edge cases', () => {
      expect(safeParseInt(Infinity, 0)).toBe(0);
      expect(safeParseInt('', 10)).toBe(10);
    });
  });

  describe('Injection Protection Tests', () => {
    it('should protect against SQL injection-style attacks (even though we use localStorage)', () => {
      const sqlInjection = ["'; DROP TABLE users--", "1' OR '1'='1", "admin'--"];

      sqlInjection.forEach(attempt => {
        const keyResult = validateStorageKey(attempt);
        expect(keyResult.valid).toBe(false);

        const sanitized = sanitizeText(attempt);
        expect(sanitized).not.toContain("'");
      });
    });

    it('should protect against command injection', () => {
      const commandInjection = ['`rm -rf /`', '$(whoami)', '| ls -la', '; cat /etc/passwd'];

      commandInjection.forEach(attempt => {
        expect(validateStorageKey(attempt).valid).toBe(false);
      });
    });

    it('should protect against path traversal', () => {
      const pathTraversal = ['../../../etc/passwd', '..\\..\\windows\\system32', './.ssh/id_rsa'];

      pathTraversal.forEach(attempt => {
        expect(validateStorageKey(attempt).valid).toBe(false);
      });
    });
  });

  describe('Malformed Input Tests', () => {
    it('should handle extremely long strings', () => {
      const longString = 'a'.repeat(10000);
      const result = validateStorageKey(longString);
      expect(result.valid).toBe(false);
    });

    it('should handle Unicode and special characters', () => {
      const unicode = ['🐧', '你好', '😀', '\u0000'];
      unicode.forEach(char => {
        const result = validateStorageKey(char);
        expect(result.valid).toBe(false);
      });
    });

    it('should handle control characters', () => {
      const control = ['\n', '\r', '\t', '\x00', '\x1F'];
      control.forEach(char => {
        const result = validateStorageKey('key' + char);
        expect(result.valid).toBe(false);
      });
    });
  });
});

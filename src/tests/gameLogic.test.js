/**
 * Game Logic Module Tests
 * Tests for permission calculations and game mechanics
 */

import { describe, it, expect } from 'vitest';
import {
  octalToSymbolic,
  symbolicToOctal,
  octalPermissionToSymbolic,
  symbolicPermissionToOctal,
  generateRandomPermissions,
  generateOptions,
  formatSymbolic,
  getPermissionGroup,
  checkAnswer,
  generateGroupQuestion,
  generateFullQuestion,
  evaluateAnswer,
  getAllPermissionValues
} from '../modules/gameLogic.js';

describe('Game Logic Module', () => {
  describe('octalToSymbolic', () => {
    it('should convert octal digits to symbolic permissions', () => {
      expect(octalToSymbolic(0)).toBe('---');
      expect(octalToSymbolic(1)).toBe('--x');
      expect(octalToSymbolic(2)).toBe('-w-');
      expect(octalToSymbolic(3)).toBe('-wx');
      expect(octalToSymbolic(4)).toBe('r--');
      expect(octalToSymbolic(5)).toBe('r-x');
      expect(octalToSymbolic(6)).toBe('rw-');
      expect(octalToSymbolic(7)).toBe('rwx');
    });

    it('should throw on invalid input', () => {
      expect(() => octalToSymbolic(8)).toThrow();
      expect(() => octalToSymbolic(-1)).toThrow();
      expect(() => octalToSymbolic(10)).toThrow();
    });
  });

  describe('symbolicToOctal', () => {
    it('should convert symbolic permissions to octal', () => {
      expect(symbolicToOctal('---')).toBe(0);
      expect(symbolicToOctal('--x')).toBe(1);
      expect(symbolicToOctal('-w-')).toBe(2);
      expect(symbolicToOctal('-wx')).toBe(3);
      expect(symbolicToOctal('r--')).toBe(4);
      expect(symbolicToOctal('r-x')).toBe(5);
      expect(symbolicToOctal('rw-')).toBe(6);
      expect(symbolicToOctal('rwx')).toBe(7);
    });

    it('should validate input length', () => {
      expect(() => symbolicToOctal('rw')).toThrow();
      expect(() => symbolicToOctal('rwxr')).toThrow();
    });

    it('should validate characters', () => {
      expect(() => symbolicToOctal('abc')).toThrow();
      expect(() => symbolicToOctal('rw?')).toThrow();
      expect(() => symbolicToOctal('XYZ')).toThrow();
    });

    it('should validate character positions', () => {
      expect(() => symbolicToOctal('wxx')).toThrow(); // w in first position
      expect(() => symbolicToOctal('rxw')).toThrow(); // x in second position
      expect(() => symbolicToOctal('rwr')).toThrow(); // r in third position
    });
  });

  describe('octalPermissionToSymbolic', () => {
    it('should convert full octal to symbolic', () => {
      expect(octalPermissionToSymbolic('000')).toBe('---------');
      expect(octalPermissionToSymbolic('777')).toBe('rwxrwxrwx');
      expect(octalPermissionToSymbolic('755')).toBe('rwxr-xr-x');
      expect(octalPermissionToSymbolic('644')).toBe('rw-r--r--');
      expect(octalPermissionToSymbolic('600')).toBe('rw-------');
    });

    it('should handle numeric input', () => {
      expect(octalPermissionToSymbolic(755)).toBe('rwxr-xr-x');
      expect(octalPermissionToSymbolic(644)).toBe('rw-r--r--');
    });

    it('should pad short permissions', () => {
      expect(octalPermissionToSymbolic('7')).toBe('------rwx');
      expect(octalPermissionToSymbolic('55')).toBe('---r-xr-x');
    });
  });

  describe('symbolicPermissionToOctal', () => {
    it('should convert full symbolic to octal', () => {
      expect(symbolicPermissionToOctal('---------')).toBe('000');
      expect(symbolicPermissionToOctal('rwxrwxrwx')).toBe('777');
      expect(symbolicPermissionToOctal('rwxr-xr-x')).toBe('755');
      expect(symbolicPermissionToOctal('rw-r--r--')).toBe('644');
      expect(symbolicPermissionToOctal('rw-------')).toBe('600');
    });

    it('should be the inverse of octalPermissionToSymbolic', () => {
      const testCases = ['000', '111', '222', '333', '444', '555', '666', '777',
                         '644', '755', '600', '640', '750'];

      testCases.forEach(octal => {
        const symbolic = octalPermissionToSymbolic(octal);
        const result = symbolicPermissionToOctal(symbolic);
        expect(result).toBe(octal);
      });
    });
  });

  describe('generateRandomPermissions', () => {
    it('should generate valid permissions', () => {
      for (let i = 0; i < 100; i++) {
        const perms = generateRandomPermissions();

        expect(perms).toHaveProperty('symbolic');
        expect(perms).toHaveProperty('octal');
        expect(perms).toHaveProperty('parts');

        expect(perms.symbolic).toHaveLength(9);
        expect(perms.octal).toHaveLength(3);
        expect(perms.parts).toHaveLength(3);

        // Validate each part is 0-7
        perms.parts.forEach(part => {
          expect(part).toBeGreaterThanOrEqual(0);
          expect(part).toBeLessThanOrEqual(7);
        });

        // Verify consistency
        const reconstructed = symbolicPermissionToOctal(perms.symbolic);
        expect(reconstructed).toBe(perms.octal);
      });
    });

    it('should generate diverse permissions', () => {
      const generated = new Set();

      for (let i = 0; i < 100; i++) {
        const perms = generateRandomPermissions();
        generated.add(perms.octal);
      }

      // Should generate at least 20 different permissions in 100 attempts
      expect(generated.size).toBeGreaterThan(20);
    });
  });

  describe('generateOptions', () => {
    it('should include correct answer', () => {
      const options = generateOptions(5, 4, 7);
      expect(options).toContain('5');
    });

    it('should generate requested number of options', () => {
      const options = generateOptions(3, 6, 7);
      expect(options).toHaveLength(6);
    });

    it('should generate unique options', () => {
      const options = generateOptions(5, 4, 7);
      const unique = new Set(options);
      expect(unique.size).toBe(options.length);
    });

    it('should shuffle options', () => {
      const positions = [];

      for (let i = 0; i < 20; i++) {
        const options = generateOptions(5, 4, 7);
        positions.push(options.indexOf('5'));
      }

      // Correct answer should not always be in the same position
      const uniquePositions = new Set(positions);
      expect(uniquePositions.size).toBeGreaterThan(1);
    });

    it('should handle 3-digit formatting', () => {
      const options = generateOptions('755', 4, 777);

      options.forEach(opt => {
        if (!opt.startsWith('-')) {
          expect(opt).toHaveLength(3);
        }
      });
    });
  });

  describe('formatSymbolic', () => {
    it('should format with spaces', () => {
      expect(formatSymbolic('rwxrwxrwx')).toBe('rwx rwx rwx');
      expect(formatSymbolic('rw-r--r--')).toBe('rw- r-- r--');
      expect(formatSymbolic('---------')).toBe('--- --- ---');
    });
  });

  describe('getPermissionGroup', () => {
    it('should return correct group info', () => {
      const user = getPermissionGroup(0);
      expect(user.name).toBe('User');
      expect(user.colorClass).toBe('user-color');

      const group = getPermissionGroup(1);
      expect(group.name).toBe('Group');
      expect(group.colorClass).toBe('group-color');

      const other = getPermissionGroup(2);
      expect(other.name).toBe('Other');
      expect(other.colorClass).toBe('other-color');
    });

    it('should throw on invalid index', () => {
      expect(() => getPermissionGroup(-1)).toThrow();
      expect(() => getPermissionGroup(3)).toThrow();
    });
  });

  describe('checkAnswer', () => {
    it('should check correct answers', () => {
      expect(checkAnswer('5', '5')).toBe(true);
      expect(checkAnswer(5, 5)).toBe(true);
      expect(checkAnswer('755', '755')).toBe(true);
    });

    it('should check incorrect answers', () => {
      expect(checkAnswer('5', '6')).toBe(false);
      expect(checkAnswer('755', '644')).toBe(false);
    });

    it('should handle whitespace', () => {
      expect(checkAnswer(' 5 ', '5')).toBe(true);
      expect(checkAnswer('  755  ', '755')).toBe(true);
    });

    it('should be type-flexible', () => {
      expect(checkAnswer('5', 5)).toBe(true);
      expect(checkAnswer(5, '5')).toBe(true);
    });
  });

  describe('generateGroupQuestion', () => {
    it('should generate valid group question', () => {
      const question = generateGroupQuestion();

      expect(question).toHaveProperty('symbolic');
      expect(question).toHaveProperty('octal');
      expect(question).toHaveProperty('parts');
      expect(question).toHaveProperty('targetGroupIndex');
      expect(question).toHaveProperty('targetGroupName');
      expect(question).toHaveProperty('targetGroupColor');
      expect(question).toHaveProperty('correctAnswer');
      expect(question).toHaveProperty('formattedSymbolic');

      expect(question.targetGroupIndex).toBeGreaterThanOrEqual(0);
      expect(question.targetGroupIndex).toBeLessThanOrEqual(2);

      expect(question.correctAnswer).toBe(question.parts[question.targetGroupIndex]);
    });

    it('should allow specifying target group', () => {
      const userQuestion = generateGroupQuestion(0);
      expect(userQuestion.targetGroupIndex).toBe(0);
      expect(userQuestion.targetGroupName).toBe('User');

      const groupQuestion = generateGroupQuestion(1);
      expect(groupQuestion.targetGroupIndex).toBe(1);
      expect(groupQuestion.targetGroupName).toBe('Group');

      const otherQuestion = generateGroupQuestion(2);
      expect(otherQuestion.targetGroupIndex).toBe(2);
      expect(otherQuestion.targetGroupName).toBe('Other');
    });
  });

  describe('generateFullQuestion', () => {
    it('should generate valid full question', () => {
      const question = generateFullQuestion();

      expect(question).toHaveProperty('symbolic');
      expect(question).toHaveProperty('octal');
      expect(question).toHaveProperty('parts');
      expect(question).toHaveProperty('correctAnswer');
      expect(question).toHaveProperty('formattedSymbolic');

      expect(question.correctAnswer).toHaveLength(3);
      expect(question.correctAnswer).toBe(question.octal.padStart(3, '0'));
    });
  });

  describe('evaluateAnswer', () => {
    it('should evaluate correct answers', () => {
      const result = evaluateAnswer('755', '755', 0);

      expect(result.correct).toBe(true);
      expect(result.points).toBeGreaterThan(0);
      expect(result.newStreak).toBe(1);
    });

    it('should evaluate incorrect answers', () => {
      const result = evaluateAnswer('644', '755', 5);

      expect(result.correct).toBe(false);
      expect(result.points).toBe(0);
      expect(result.newStreak).toBe(0);
    });

    it('should apply streak multipliers', () => {
      const low = evaluateAnswer('755', '755', 0);
      const mid = evaluateAnswer('755', '755', 5);
      const high = evaluateAnswer('755', '755', 10);

      expect(mid.points).toBeGreaterThan(low.points);
      expect(high.points).toBeGreaterThan(mid.points);
    });

    it('should reset streak on incorrect answer', () => {
      const result = evaluateAnswer('wrong', 'correct', 10);

      expect(result.newStreak).toBe(0);
    });
  });

  describe('getAllPermissionValues', () => {
    it('should return all 8 permission values', () => {
      const all = getAllPermissionValues();

      expect(all).toHaveLength(8);

      all.forEach((perm, index) => {
        expect(perm.octal).toBe(index);
        expect(perm.symbolic).toHaveLength(3);
        expect(perm.description).toBeTruthy();
      });
    });

    it('should have consistent symbolic and octal', () => {
      const all = getAllPermissionValues();

      all.forEach(perm => {
        expect(symbolicToOctal(perm.symbolic)).toBe(perm.octal);
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle boundary values', () => {
      expect(octalToSymbolic(0)).toBe('---');
      expect(octalToSymbolic(7)).toBe('rwx');
    });

    it('should handle empty/whitespace in checkAnswer', () => {
      expect(checkAnswer('', '')).toBe(true);
      expect(checkAnswer('   ', '')).toBe(true);
    });

    it('should validate all intermediate conversions', () => {
      // Test round-trip conversions
      for (let i = 0; i <= 7; i++) {
        const symbolic = octalToSymbolic(i);
        const backToOctal = symbolicToOctal(symbolic);
        expect(backToOctal).toBe(i);
      }
    });
  });

  describe('Security - Injection Tests', () => {
    it('should reject malicious octal input', () => {
      const malicious = ['<script>alert(1)</script>', '${whoami}', '`rm -rf /`', '../../etc/passwd'];

      malicious.forEach(input => {
        expect(() => octalPermissionToSymbolic(input)).toThrow();
      });
    });

    it('should reject malicious symbolic input', () => {
      const malicious = [
        '<script>777</script>',
        'rwxrwxrwx<img src=x>',
        '${malicious}',
        '../../../'
      ];

      malicious.forEach(input => {
        expect(() => symbolicPermissionToOctal(input)).toThrow();
      });
    });
  });
});

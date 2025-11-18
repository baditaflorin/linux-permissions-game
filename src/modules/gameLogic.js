/**
 * Game Logic Module
 * Core game logic for Linux permissions with full input validation
 * All functions are pure and testable
 */

import {
  validateOctalDigit,
  validateOctalPermission,
  validateSymbolicPermission,
  validateNumber
} from '../utils/validator.js';
import { assertValid } from '../utils/errorHandler.js';

/**
 * Converts an octal digit (0-7) to symbolic permission (e.g., "rwx")
 * @param {number} digit - Octal digit (0-7)
 * @returns {string} Symbolic representation (e.g., "rwx", "r--")
 */
export function octalToSymbolic(digit) {
  const validated = assertValid(validateOctalDigit(digit), 'Octal digit');

  let result = '';
  result += (validated & 4) ? 'r' : '-';
  result += (validated & 2) ? 'w' : '-';
  result += (validated & 1) ? 'x' : '-';

  return result;
}

/**
 * Converts symbolic permission (e.g., "rwx") to octal digit (0-7)
 * @param {string} symbolic - Symbolic permission (exactly 3 chars)
 * @returns {number} Octal digit (0-7)
 */
export function symbolicToOctal(symbolic) {
  // Validate input
  if (typeof symbolic !== 'string' || symbolic.length !== 3) {
    throw new Error('Symbolic permission must be exactly 3 characters');
  }

  // Validate each character position
  const validChars = /^[rwx-]{3}$/;
  if (!validChars.test(symbolic)) {
    throw new Error('Invalid characters in symbolic permission');
  }

  let value = 0;

  // Position 0: read
  if (symbolic[0] === 'r') {
    value += 4;
  } else if (symbolic[0] !== '-') {
    throw new Error('Invalid character at position 0 (must be r or -)');
  }

  // Position 1: write
  if (symbolic[1] === 'w') {
    value += 2;
  } else if (symbolic[1] !== '-') {
    throw new Error('Invalid character at position 1 (must be w or -)');
  }

  // Position 2: execute
  if (symbolic[2] === 'x') {
    value += 1;
  } else if (symbolic[2] !== '-') {
    throw new Error('Invalid character at position 2 (must be x or -)');
  }

  return value;
}

/**
 * Converts full octal permission (e.g., "755") to symbolic (e.g., "rwxr-xr-x")
 * @param {string|number} octal - Octal permission (e.g., "755" or 755)
 * @returns {string} Symbolic permission (9 characters)
 */
export function octalPermissionToSymbolic(octal) {
  const validated = assertValid(
    validateOctalPermission(octal),
    'Octal permission'
  );

  // validated is now a 3-character string like "755"
  const digits = validated.split('').map(d => parseInt(d));

  return digits.map(octalToSymbolic).join('');
}

/**
 * Converts symbolic permission to octal (e.g., "rwxr-xr-x" to "755")
 * @param {string} symbolic - Symbolic permission (9 characters)
 * @returns {string} Octal permission (3 digits)
 */
export function symbolicPermissionToOctal(symbolic) {
  const validated = assertValid(
    validateSymbolicPermission(symbolic),
    'Symbolic permission'
  );

  // Split into 3 groups of 3
  const user = validated.substring(0, 3);
  const group = validated.substring(3, 6);
  const other = validated.substring(6, 9);

  const userOctal = symbolicToOctal(user);
  const groupOctal = symbolicToOctal(group);
  const otherOctal = symbolicToOctal(other);

  return `${userOctal}${groupOctal}${otherOctal}`;
}

/**
 * Generates random permissions for quiz questions
 * @returns {Object} { symbolic: string, octal: string, parts: number[] }
 */
export function generateRandomPermissions() {
  // Generate three random octal digits (0-7)
  const parts = [
    Math.floor(Math.random() * 8),
    Math.floor(Math.random() * 8),
    Math.floor(Math.random() * 8)
  ];

  const symbolic = parts.map(octalToSymbolic).join('');
  const octal = parts.join('');

  return {
    symbolic,
    octal,
    parts
  };
}

/**
 * Generates random options for multiple choice, including the correct answer
 * @param {string|number} correctAnswer - The correct answer
 * @param {number} numOptions - Total number of options to generate
 * @param {number} maxValue - Maximum value for random options
 * @returns {Array<string>} Shuffled array of options
 */
export function generateOptions(correctAnswer, numOptions = 4, maxValue = 7) {
  // Validate inputs
  assertValid(validateNumber(numOptions, 2, 10), 'Number of options');
  assertValid(validateNumber(maxValue, 1, 999), 'Max value');

  const options = new Set([String(correctAnswer)]);
  let attempts = 0;
  const maxAttempts = 100;

  while (options.size < numOptions && attempts < maxAttempts) {
    const randomValue = Math.floor(Math.random() * (maxValue + 1));
    let formattedValue = String(randomValue);

    // Format based on correct answer format
    const correctStr = String(correctAnswer);

    // If correct answer is 3 digits, pad random value too
    if (correctStr.length === 3) {
      formattedValue = formattedValue.padStart(3, '0');
    }
    // If max value <= 7 and we have a single digit, don't pad
    else if (maxValue <= 7) {
      formattedValue = String(parseInt(formattedValue));
    }

    options.add(formattedValue);
    attempts++;
  }

  // If we couldn't generate enough unique options, fill with placeholders
  let placeholderCount = 1;
  while (options.size < numOptions) {
    options.add(`-${placeholderCount}`);
    placeholderCount++;
  }

  // Shuffle options
  const optionsArray = Array.from(options);
  return shuffleArray(optionsArray);
}

/**
 * Shuffles an array using Fisher-Yates algorithm
 * @param {Array} array - Array to shuffle
 * @returns {Array} Shuffled array
 */
export function shuffleArray(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

/**
 * Formats symbolic permission with spaces for readability
 * @param {string} symbolic - 9-character symbolic permission
 * @returns {string} Formatted permission (e.g., "rwx r-x r--")
 */
export function formatSymbolic(symbolic) {
  const validated = assertValid(
    validateSymbolicPermission(symbolic),
    'Symbolic permission'
  );

  return `${validated.substring(0, 3)} ${validated.substring(3, 6)} ${validated.substring(6, 9)}`;
}

/**
 * Gets the permission group name and color class
 * @param {number} groupIndex - Index (0=User, 1=Group, 2=Other)
 * @returns {Object} { name: string, colorClass: string }
 */
export function getPermissionGroup(groupIndex) {
  const validated = assertValid(
    validateNumber(groupIndex, 0, 2),
    'Group index'
  );

  const groups = [
    { name: 'User', colorClass: 'user-color', highlight: 'highlight-user' },
    { name: 'Group', colorClass: 'group-color', highlight: 'highlight-group' },
    { name: 'Other', colorClass: 'other-color', highlight: 'highlight-other' }
  ];

  return groups[validated];
}

/**
 * Checks if an answer is correct
 * @param {string|number} userAnswer - User's answer
 * @param {string|number} correctAnswer - Correct answer
 * @returns {boolean} Whether answer is correct
 */
export function checkAnswer(userAnswer, correctAnswer) {
  // Normalize both to strings for comparison
  const normalized User = String(userAnswer).trim();
  const normalizedCorrect = String(correctAnswer).trim();

  return normalizedUser === normalizedCorrect;
}

/**
 * Generates a quiz question for a specific permission group
 * @param {number} targetGroupIndex - Index of target group (0=User, 1=Group, 2=Other)
 * @returns {Object} Question data
 */
export function generateGroupQuestion(targetGroupIndex = null) {
  // If no target specified, pick random
  const groupIndex = targetGroupIndex !== null
    ? assertValid(validateNumber(targetGroupIndex, 0, 2), 'Group index')
    : Math.floor(Math.random() * 3);

  const permissions = generateRandomPermissions();
  const group = getPermissionGroup(groupIndex);
  const correctAnswer = permissions.parts[groupIndex];

  return {
    symbolic: permissions.symbolic,
    octal: permissions.octal,
    parts: permissions.parts,
    targetGroupIndex: groupIndex,
    targetGroupName: group.name,
    targetGroupColor: group.colorClass,
    correctAnswer,
    formattedSymbolic: formatSymbolic(permissions.symbolic)
  };
}

/**
 * Generates a full permission quiz question
 * @returns {Object} Question data
 */
export function generateFullQuestion() {
  const permissions = generateRandomPermissions();

  return {
    symbolic: permissions.symbolic,
    octal: permissions.octal,
    parts: permissions.parts,
    correctAnswer: permissions.octal.padStart(3, '0'),
    formattedSymbolic: formatSymbolic(permissions.symbolic)
  };
}

/**
 * Calculates score multiplier based on streak
 * @param {number} streak - Current streak
 * @returns {number} Score multiplier
 */
export function getScoreMultiplier(streak) {
  const validated = assertValid(validateNumber(streak, 0, 999), 'Streak');

  if (validated >= 10) return 3;
  if (validated >= 5) return 2;
  return 1;
}

/**
 * Validates quiz answer and calculates score
 * @param {string|number} userAnswer - User's answer
 * @param {string|number} correctAnswer - Correct answer
 * @param {number} currentStreak - Current streak
 * @returns {Object} { correct: boolean, points: number, newStreak: number }
 */
export function evaluateAnswer(userAnswer, correctAnswer, currentStreak = 0) {
  const streakValidated = assertValid(
    validateNumber(currentStreak, 0, 999),
    'Streak'
  );

  const correct = checkAnswer(userAnswer, correctAnswer);

  if (correct) {
    const newStreak = streakValidated + 1;
    const multiplier = getScoreMultiplier(newStreak);
    const points = 1 * multiplier;

    return {
      correct: true,
      points,
      newStreak
    };
  } else {
    return {
      correct: false,
      points: 0,
      newStreak: 0
    };
  }
}

/**
 * Gets all possible permission values (0-7) with their symbolic representations
 * @returns {Array<Object>} Array of { octal: number, symbolic: string, description: string }
 */
export function getAllPermissionValues() {
  const descriptions = [
    'No permissions',
    'Execute only',
    'Write only',
    'Write & Execute',
    'Read only',
    'Read & Execute',
    'Read & Write',
    'Read, Write & Execute (Full)'
  ];

  return Array.from({ length: 8 }, (_, i) => ({
    octal: i,
    symbolic: octalToSymbolic(i),
    description: descriptions[i]
  }));
}

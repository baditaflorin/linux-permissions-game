#!/usr/bin/env node

/**
 * Configuration Validation Script
 * Validates environment configuration before build/deployment
 * Usage: node scripts/validate-config.js
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

/**
 * Loads .env file and parses it
 */
function loadEnvFile(path) {
  try {
    const content = readFileSync(path, 'utf-8');
    const env = {};

    content.split('\n').forEach(line => {
      const trimmed = line.trim();

      // Skip comments and empty lines
      if (!trimmed || trimmed.startsWith('#')) {
        return;
      }

      const match = trimmed.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        let value = match[2].trim();

        // Remove quotes if present
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }

        env[key] = value;
      }
    });

    return env;
  } catch (error) {
    return null;
  }
}

/**
 * Configuration schema (copied from config.js for validation)
 */
const CONFIG_SCHEMA = {
  maxRoundsPerPhase: {
    type: 'number',
    default: 5,
    min: 1,
    max: 20,
    envKey: 'VITE_MAX_ROUNDS_PER_PHASE'
  },
  quizTimeSeconds: {
    type: 'number',
    default: 60,
    min: 10,
    max: 300,
    envKey: 'VITE_QUIZ_TIME_SECONDS'
  },
  enableSound: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_SOUND'
  },
  enableConfetti: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_CONFETTI'
  },
  defaultTheme: {
    type: 'string',
    default: 'auto',
    enum: ['light', 'dark', 'auto'],
    envKey: 'VITE_DEFAULT_THEME'
  },
  debugMode: {
    type: 'boolean',
    default: false,
    envKey: 'VITE_DEBUG_MODE'
  },
  enableTestHarness: {
    type: 'boolean',
    default: false,
    envKey: 'VITE_ENABLE_TEST_HARNESS'
  },
  enableCSP: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_CSP'
  },
  strictMode: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_STRICT_MODE'
  },
  enableTimerQuiz: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_TIMER_QUIZ'
  },
  enableHighScore: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_HIGH_SCORE'
  },
  enableDarkMode: {
    type: 'boolean',
    default: true,
    envKey: 'VITE_ENABLE_DARK_MODE'
  },
  language: {
    type: 'string',
    default: 'en',
    enum: ['en'],
    envKey: 'VITE_LANGUAGE'
  },
  timezone: {
    type: 'string',
    default: 'UTC',
    envKey: 'VITE_TIMEZONE'
  }
};

/**
 * Validates a configuration value against schema
 */
function validateValue(key, value, schema) {
  const errors = [];

  if (value === undefined || value === null || value === '') {
    return { valid: true, value: schema.default, usingDefault: true };
  }

  switch (schema.type) {
    case 'number': {
      const num = Number(value);
      if (isNaN(num)) {
        errors.push(`Invalid number: ${value}`);
        break;
      }
      if (schema.min !== undefined && num < schema.min) {
        errors.push(`Value ${num} is below minimum ${schema.min}`);
      }
      if (schema.max !== undefined && num > schema.max) {
        errors.push(`Value ${num} exceeds maximum ${schema.max}`);
      }
      if (errors.length === 0) {
        return { valid: true, value: num };
      }
      break;
    }

    case 'boolean': {
      if (typeof value === 'boolean') {
        return { valid: true, value };
      }
      const str = String(value).toLowerCase().trim();
      if (['true', '1', 'yes'].includes(str)) {
        return { valid: true, value: true };
      }
      if (['false', '0', 'no'].includes(str)) {
        return { valid: true, value: false };
      }
      errors.push(`Invalid boolean: ${value}`);
      break;
    }

    case 'string': {
      const str = String(value).trim();
      if (schema.enum && !schema.enum.includes(str)) {
        errors.push(`Invalid value: ${str}. Must be one of: ${schema.enum.join(', ')}`);
      } else {
        return { valid: true, value: str };
      }
      break;
    }
  }

  return { valid: false, errors };
}

/**
 * Main validation function
 */
function validateConfiguration() {
  console.log(`${colors.blue}${colors.bright}Validating Configuration...${colors.reset}\n`);

  // Load .env file if it exists
  const envPath = join(__dirname, '..', '.env');
  const env = loadEnvFile(envPath) || {};

  if (Object.keys(env).length === 0) {
    console.log(`${colors.yellow}⚠  No .env file found, will use defaults${colors.reset}\n`);
  }

  const results = {
    valid: [],
    warnings: [],
    errors: []
  };

  // Validate each configuration value
  for (const [key, schema] of Object.entries(CONFIG_SCHEMA)) {
    const envValue = env[schema.envKey];
    const result = validateValue(key, envValue, schema);

    if (result.valid) {
      if (result.usingDefault) {
        results.warnings.push({
          key,
          envKey: schema.envKey,
          message: `Using default value: ${schema.default}`
        });
      } else {
        results.valid.push({
          key,
          envKey: schema.envKey,
          value: result.value
        });
      }
    } else {
      results.errors.push({
        key,
        envKey: schema.envKey,
        value: envValue,
        errors: result.errors
      });
    }
  }

  // Print results
  if (results.valid.length > 0) {
    console.log(`${colors.green}✓ Valid Configuration (${results.valid.length}):${colors.reset}`);
    results.valid.forEach(item => {
      console.log(`  ${item.key}: ${item.value}`);
    });
    console.log();
  }

  if (results.warnings.length > 0) {
    console.log(`${colors.yellow}⚠  Warnings (${results.warnings.length}):${colors.reset}`);
    results.warnings.forEach(item => {
      console.log(`  ${item.key}: ${item.message}`);
    });
    console.log();
  }

  if (results.errors.length > 0) {
    console.log(`${colors.red}✗ Errors (${results.errors.length}):${colors.reset}`);
    results.errors.forEach(item => {
      console.log(`  ${colors.bright}${item.key}${colors.reset} (${item.envKey} = ${item.value}):`);
      item.errors.forEach(error => {
        console.log(`    ${colors.red}→${colors.reset} ${error}`);
      });
    });
    console.log();
  }

  // Summary
  const hasErrors = results.errors.length > 0;
  const hasWarnings = results.warnings.length > 0;

  if (!hasErrors && !hasWarnings) {
    console.log(`${colors.green}${colors.bright}✓ Configuration is valid!${colors.reset}\n`);
    process.exit(0);
  } else if (!hasErrors && hasWarnings) {
    console.log(`${colors.yellow}${colors.bright}⚠  Configuration is valid with warnings${colors.reset}\n`);
    process.exit(0);
  } else {
    console.log(`${colors.red}${colors.bright}✗ Configuration validation failed${colors.reset}\n`);
    process.exit(1);
  }
}

// Run validation
validateConfiguration();

# Security Policy

## Security-First Design

This application has been built from the ground up with security as a primary concern. This document outlines the security measures implemented and best practices followed.

## Security Features

### 1. Input Validation and Sanitization

**All** user inputs are validated and sanitized before processing:

#### Validation Layers

1. **Type Validation** - Ensures data matches expected type
2. **Range Validation** - Verifies numeric values are within acceptable bounds
3. **Format Validation** - Checks string patterns and formats
4. **Whitelist Validation** - Only allows predefined safe values
5. **Length Validation** - Prevents buffer overflow-style attacks

#### Implementation

See `src/utils/validator.js` for comprehensive validation functions:

- `validateNumber()` - Numeric validation with range checks
- `validateOctalDigit()` - Octal permission validation (0-7)
- `validateOctalPermission()` - Full permission string validation
- `validateSymbolicPermission()` - Symbolic format validation
- `validateStorageKey()` - Storage key sanitization
- `sanitizeText()` - XSS protection through HTML sanitization

### 2. XSS (Cross-Site Scripting) Protection

Multiple layers of XSS protection:

#### Prevention Measures

1. **No `innerHTML` with user data** - Never use `innerHTML` for user-provided content
2. **`textContent` only** - All DOM updates use `textContent` for user data
3. **Input sanitization** - `sanitizeText()` removes all HTML tags and escapes dangerous characters
4. **Content Security Policy** - CSP headers prevent unauthorized script execution
5. **Subresource Integrity** - SRI hashes verify external resource integrity

#### Tested Attacks

The test suite includes XSS attack vectors:

```javascript
'<script>alert(1)</script>'
'<img src=x onerror=alert(1)>'
'javascript:alert(1)'
'<iframe src="javascript:alert(1)">'
'<svg onload=alert(1)>'
'"><script>alert(1)</script>'
```

All are properly sanitized and neutralized.

### 3. Injection Attack Protection

Although this application doesn't use SQL, it protects against injection-style attacks:

#### Protected Against

- **Command Injection** - Validates against shell metacharacters
- **Path Traversal** - Blocks `../` and path manipulation attempts
- **Storage Key Injection** - Whitelist validation for localStorage keys
- **Template Injection** - No template string evaluation with user data

#### Blocked Patterns

```javascript
'`rm -rf /`'          // Command injection
'$(whoami)'           // Command substitution
'../../../etc/passwd' // Path traversal
'| ls -la'            // Pipe injection
'; cat /etc/passwd'   // Command chaining
```

### 4. Content Security Policy (CSP)

Strict CSP headers prevent unauthorized resource loading:

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data:;
  connect-src 'self';
  frame-ancestors 'self';
  base-uri 'self';
  form-action 'self';
">
```

### 5. Subresource Integrity (SRI)

External resources use SRI hashes:

```html
<script
  src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js"
  integrity="sha384-1CMGKBWMRS6psMrVeBvH7VmMx9D9+Gq8Hzkgq3pkXc4TT3WNdXXnPyXe2yC9fCZt"
  crossorigin="anonymous"
  defer>
</script>
```

### 6. Safe Error Handling

Error messages never leak internal information:

#### Error Handling Strategy

1. **User-facing messages** - Generic, safe messages only
2. **Internal logging** - Detailed errors logged only in debug mode
3. **Error sanitization** - Stack traces never exposed to users
4. **Rate limiting** - Prevents error log spam/DoS

#### Implementation

```javascript
// Safe error messages defined
const SAFE_ERROR_MESSAGES = {
  VALIDATION_FAILED: 'Invalid input provided',
  STORAGE_ERROR: 'Unable to save data',
  AUDIO_ERROR: 'Audio unavailable',
  UNKNOWN_ERROR: 'An error occurred'
};

// Debug details only in development
if (config.debugMode) {
  console.error('[Error]', error.getInternalDetails());
} else {
  console.error('[Error]', safeError.getUserMessage());
}
```

### 7. Storage Security

LocalStorage access follows least-privilege principles:

#### Security Measures

1. **Key Validation** - All keys validated against whitelist pattern
2. **No Sensitive Data** - Only theme preferences and game scores stored
3. **Graceful Degradation** - Works without storage if unavailable
4. **Data Validation** - All retrieved data validated before use

#### Allowed Storage Keys

```javascript
const STORAGE_KEYS = {
  THEME: 'linux-perms-theme',
  HIGH_SCORE: 'linux-perms-high-score',
  SETTINGS: 'linux-perms-settings'
};
```

Pattern: `/^[a-zA-Z0-9_-]+$/` (alphanumeric, underscore, hyphen only)

### 8. Configuration Security

Environment-driven configuration with validation:

#### Features

1. **Validation on Load** - All config validated at startup
2. **Type Safety** - Strong type checking and conversion
3. **Graceful Fallback** - Safe defaults for missing values
4. **Strict Mode** - Optional strict validation that fails on errors

#### Example

```javascript
const config = getConfig();
// All values validated, typed, and safe to use
```

## Security Testing

### Test Coverage

Comprehensive security tests in `src/tests/`:

1. **XSS Tests** - Various XSS attack vectors
2. **Injection Tests** - Command, SQL-style, and path traversal
3. **Validation Tests** - Edge cases and malformed inputs
4. **Malicious Input Tests** - Unicode, control characters, overflows

### Running Security Tests

```bash
# Run all security-focused tests
npm run test:security

# Run with coverage
npm run test:coverage

# Full security audit
npm run security:check
```

## Secure Development Practices

### Code Review Checklist

- [ ] All user inputs validated
- [ ] No `innerHTML` with user data
- [ ] Error messages are safe
- [ ] No `eval()` or `Function()` constructors
- [ ] No inline event handlers in HTML
- [ ] External resources have SRI hashes
- [ ] LocalStorage keys are validated
- [ ] Tests cover security scenarios

### Dependency Management

```bash
# Regular security audits
npm audit

# Update dependencies
npm update

# Check for vulnerabilities
make security-audit
```

## Deployment Security

### Production Checklist

- [ ] Environment variables properly configured
- [ ] Debug mode disabled (`VITE_DEBUG_MODE=false`)
- [ ] Test harness disabled (`VITE_ENABLE_TEST_HARNESS=false`)
- [ ] Strict mode enabled (`VITE_STRICT_MODE=true`)
- [ ] CSP enabled (`VITE_ENABLE_CSP=true`)
- [ ] HTTPS enforced (in nginx.conf)
- [ ] Security headers configured (in nginx.conf)

### Docker Security

The provided Dockerfile follows security best practices:

1. **Multi-stage build** - Minimal final image
2. **Non-root user** - Nginx runs as unprivileged user
3. **Minimal base image** - Alpine Linux for small attack surface
4. **Security updates** - `apk upgrade` included
5. **Read-only filesystem** - Where possible

### Nginx Security Headers

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
```

## Reporting Security Issues

If you discover a security vulnerability:

1. **Do NOT** open a public issue
2. Email security details to: [security contact]
3. Include:
   - Description of vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We will respond within 48 hours.

## Security Update Policy

- Critical vulnerabilities: Patch within 24 hours
- High severity: Patch within 1 week
- Medium severity: Patch within 1 month
- Low severity: Addressed in regular updates

## Compliance

This application follows:

- **OWASP Top 10** - Protection against common web vulnerabilities
- **OWASP ASVS** - Application Security Verification Standard guidelines
- **CWE/SANS Top 25** - Protection against most dangerous software weaknesses

## Security Resources

### External Validation

Test the deployed application with:

- [OWASP ZAP](https://www.zaproxy.org/) - Automated security scanner
- [Mozilla Observatory](https://observatory.mozilla.org/) - Security header checker
- [Security Headers](https://securityheaders.com/) - Header analysis

### Learning Resources

- [OWASP](https://owasp.org/) - Web application security
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security) - Browser security
- [PortSwigger Web Security Academy](https://portswigger.net/web-security) - Security testing

## Version History

### Version 2.0.0 - Security Refactor

- Complete security overhaul
- Parameterized all operations (no dynamic code execution)
- Comprehensive input validation
- XSS protection with CSP and sanitization
- Safe error handling
- Security test suite
- Documented security practices

---

**Last Updated:** 2024
**Security Contact:** [To be configured]

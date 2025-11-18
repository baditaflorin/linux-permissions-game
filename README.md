# Linux Permissions Game 🐧

An interactive, educational game for learning Linux file permissions with a security-first design approach.

## Features

✨ **Educational & Interactive** - Learn Linux file permissions through engaging quizzes and challenges
🔒 **Security-First Design** - Built with comprehensive input validation, XSS protection, and CSP
🎨 **Modern UI** - Clean, responsive design with dark/light theme support
🧪 **Test Harness** - Built-in testing and debugging tools
📦 **Modular Architecture** - Clean, maintainable codebase following SOLID principles
🐳 **Containerized** - Ready for deployment with Docker

## Security Features

- ✅ **No SQL Injection** - Uses validated localStorage (no SQL database)
- ✅ **XSS Protection** - All user input sanitized, no innerHTML manipulation with user data
- ✅ **Input Validation** - Comprehensive validation on all inputs
- ✅ **CSP Headers** - Content Security Policy prevents unauthorized script execution
- ✅ **SRI Hashes** - Subresource Integrity for external dependencies
- ✅ **Safe Error Messages** - No internal details leaked to users
- ✅ **Least Privilege** - Minimal localStorage access with strict key validation

## Quick Start

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd linux-permissions-game

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Validate configuration
npm run validate:config
```

### Development

```bash
# Start development server
npm run dev

# Or use Make
make dev
```

The application will be available at `http://localhost:3000`

### Production Build

```bash
# Build for production
npm run build

# Or use Make
make build

# Preview production build
npm run preview
```

### Docker Deployment

```bash
# Build Docker image
docker build -t linux-permissions-game .

# Or use Make
make docker-build

# Run container
docker run -p 8080:80 linux-permissions-game

# Or use Make
make docker-run
```

## Configuration

All configuration is managed through environment variables with graceful fallback to defaults.

### Environment Variables

Copy `.env.example` to `.env` and customize:

```bash
# Game Configuration
VITE_MAX_ROUNDS_PER_PHASE=5          # Rounds per practice phase
VITE_QUIZ_TIME_SECONDS=60            # Timed quiz duration
VITE_ENABLE_SOUND=true               # Enable sound effects
VITE_ENABLE_CONFETTI=true            # Enable celebration effects

# Debug and Testing
VITE_DEBUG_MODE=false                # Enable debug logging
VITE_ENABLE_TEST_HARNESS=false       # Enable test harness UI

# Security
VITE_ENABLE_CSP=true                 # Enable Content Security Policy
VITE_STRICT_MODE=true                # Strict validation mode

# Features
VITE_ENABLE_TIMER_QUIZ=true          # Enable timed quiz mode
VITE_ENABLE_HIGH_SCORE=true          # Enable high score tracking
VITE_ENABLE_DARK_MODE=true           # Enable dark mode support
```

### Configuration Validation

```bash
# Validate configuration
npm run validate:config

# Or use Make
make validate-config
```

## Testing

### Run All Tests

```bash
# Run tests
npm test

# Or use Make
make test
```

### Test with Coverage

```bash
# Generate coverage report
npm run test:coverage

# Or use Make
make test-coverage
```

### Security Tests

```bash
# Run security-focused tests
npm run test:security

# Or use Make
make test-security
```

### Test Categories

- **Unit Tests** - Core game logic and utility functions
- **Integration Tests** - Module interactions
- **Security Tests** - XSS, injection attempts, malicious inputs
- **Validation Tests** - Input validation and sanitization
- **Error Handling Tests** - Safe error messages

## Development

### Project Structure

```
linux-permissions-game/
├── src/
│   ├── config/
│   │   └── config.js              # Environment-driven configuration
│   ├── modules/
│   │   ├── audioManager.js        # Audio and sound effects
│   │   ├── gameLogic.js           # Core game logic
│   │   ├── storageManager.js      # localStorage management
│   │   ├── testHarness.js         # Testing UI
│   │   └── themeManager.js        # Theme management
│   ├── utils/
│   │   ├── errorHandler.js        # Safe error handling
│   │   └── validator.js           # Input validation
│   ├── tests/
│   │   ├── setup.js               # Test configuration
│   │   ├── validator.test.js      # Validator tests
│   │   └── gameLogic.test.js      # Game logic tests
│   ├── index.css                  # Styles
│   └── main.js                    # Application entry point
├── scripts/
│   └── validate-config.js         # Config validation script
├── index.html                      # Main HTML file
├── package.json                    # Dependencies
├── vite.config.js                  # Build configuration
├── vitest.config.js                # Test configuration
├── Dockerfile                      # Container configuration
├── nginx.conf                      # Nginx configuration
├── Makefile                        # Build automation
└── README.md                       # This file
```

### Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

### Make Commands

```bash
make help              # Show all available commands
make install           # Install dependencies
make dev               # Start development server
make build             # Build for production
make test              # Run tests
make test-coverage     # Run tests with coverage
make test-security     # Run security tests
make lint              # Lint code
make docker-build      # Build Docker image
make docker-run        # Run Docker container
make deploy            # Full deployment pipeline
make all               # Run complete CI pipeline
```

## Test Harness

Enable the test harness for development and debugging:

```bash
# In .env file
VITE_ENABLE_TEST_HARNESS=true
```

Features:
- 🔍 **Configuration Inspector** - View and validate configuration
- 💾 **Storage Manager** - Export/import/clear localStorage data
- 🎵 **Audio Testing** - Test all sounds and music
- 🔄 **Permission Converter** - Convert between octal and symbolic
- 📚 **Permission Reference** - Quick reference guide
- 🎲 **Random Generator** - Generate random permissions for testing
- 📊 **System Info** - View browser and environment details

Access via:
- Click the "🧪 Test" button (bottom right)
- Keyboard shortcut: `Ctrl+Shift+T`

## Security Practices

This application follows security best practices:

### Input Validation

All inputs are validated with comprehensive checks:
- Type validation
- Range validation
- Format validation
- Pattern matching
- Whitelist validation

See `src/utils/validator.js` for implementation.

### XSS Protection

- No `innerHTML` with user data
- All user inputs sanitized
- `textContent` used for DOM updates
- CSP headers prevent unauthorized scripts
- SRI hashes for external resources

### Error Handling

- Safe, non-leaking error messages
- Debug details only in development mode
- Centralized error handling
- Rate-limited error logging

### Storage Security

- Validated localStorage keys
- No sensitive data stored
- Graceful degradation when storage unavailable
- Data export/import validation

See `SECURITY.md` for detailed security documentation.

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow ESLint rules
- Write tests for new features
- Document security considerations
- Update README for new features
- Maintain backwards compatibility

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Canvas Confetti library for celebration effects
- Nunito font by Vernon Adams
- Linux community for permission system design

## Support

For issues and questions:
- Create an issue in the repository
- Check existing documentation
- Review security guidelines in SECURITY.md

---

Built with ❤️ for the Linux community
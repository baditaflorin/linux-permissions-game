/**
 * Main Entry Point
 * Initializes and coordinates all application modules
 */

import { getConfig } from './config/config.js';
import { setupGlobalErrorHandler, handleError, SAFE_ERROR_MESSAGES } from './utils/errorHandler.js';
import storage from './modules/storageManager.js';
import audioManager from './modules/audioManager.js';
import themeManager from './modules/themeManager.js';
import {
  generateGroupQuestion,
  generateFullQuestion,
  generateOptions,
  checkAnswer,
  evaluateAnswer
} from './modules/gameLogic.js';
import { initializeTestHarness } from './modules/testHarness.js';

/**
 * Game state
 */
const state = {
  currentPhase: 0,
  phaseRound: 0,
  score: 0,
  streak: 0,
  timeLeft: 0,
  timerInterval: null,
  currentQuestion: null,
  highScore: 0
};

/**
 * DOM elements (cached for performance)
 */
const elements = {};

/**
 * Configuration
 */
let config = null;

/**
 * Safely sets text content (prevents XSS)
 */
function setText(element, text) {
  if (!element) {
    return;
  }
  // textContent never reads HTML, so nothing has to be escaped (escaping showed "Time&#x27;s up!")
  element.textContent = String(text ?? '');
}

/**
 * Safely creates element with text
 */
function createTextElement(tag, text, className = '') {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  setText(el, text);
  return el;
}

/**
 * Shows a specific phase
 */
function showPhase(phaseNum) {
  // Validate phase number
  if (phaseNum < 0 || phaseNum > 7) {
    return;
  }

  // Play sound for phase transitions (except certain phases)
  if (phaseNum > 0 && phaseNum !== state.currentPhase && ![2, 4, 6].includes(phaseNum)) {
    audioManager.playSound('nextPhase');
  }

  // Hide all phases
  for (let i = 0; i <= 7; i++) {
    const phase = elements[`phase${i}`];
    if (phase) {
      phase.classList.add('hidden');
    }
  }

  // Show target phase
  const targetPhase = elements[`phase${phaseNum}`];
  if (targetPhase) {
    targetPhase.classList.remove('hidden');
  }

  state.currentPhase = phaseNum;

  // Scroll to top
  if (elements.gameContainer) {
    elements.gameContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/**
 * Displays feedback to user
 */
function displayFeedback(phaseIndex, isCorrect, correctAnswer = '') {
  const feedbackEl = elements[`feedback${phaseIndex}`];
  if (!feedbackEl) {
    return;
  }

  feedbackEl.className = 'feedback visible';

  if (isCorrect) {
    const emojis = ['✨', '🎉', '🥳', '👍'];
    const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    setText(feedbackEl, `Correct! ${randomEmoji}`);
    feedbackEl.classList.add('correct');
    audioManager.playSound('correct');
  } else {
    const emojis = ['🤔', '😅', '🧐'];
    const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    setText(feedbackEl, `Not quite! The answer was ${correctAnswer} ${randomEmoji}`);
    feedbackEl.classList.add('incorrect');
    audioManager.playSound('incorrect');
  }
}

/**
 * Clears feedback
 */
function clearFeedback(phaseIndex) {
  const feedbackEl = elements[`feedback${phaseIndex}`];
  if (feedbackEl) {
    setText(feedbackEl, '');
    feedbackEl.className = 'feedback';
  }
}

/**
 * Disables option buttons
 */
function disableOptions(phaseIndex) {
  const container = elements[`options${phaseIndex}`];
  if (container) {
    container.querySelectorAll('.option-btn').forEach(btn => {
      btn.disabled = true;
    });
  }
}

/**
 * Sets up Phase 5 quiz (practice one group)
 */
function setupPhase5Quiz() {
  state.phaseRound = 0;
  nextPhase5Round();
}

/**
 * Next round for Phase 5
 */
function nextPhase5Round() {
  state.phaseRound++;

  if (state.phaseRound > config.maxRoundsPerPhase) {
    showPhase(6);
    return;
  }

  // Update round counter
  const roundEl = elements.phase5Round;
  if (roundEl) {
    setText(roundEl, state.phaseRound.toString());
  }

  clearFeedback(5);

  // Generate question
  state.currentQuestion = generateGroupQuestion();

  // Update target group
  const targetGroupEl = elements.phase5TargetGroup;
  if (targetGroupEl) {
    setText(targetGroupEl, state.currentQuestion.targetGroupName);
    targetGroupEl.className = state.currentQuestion.targetGroupColor;
  }

  // Update question
  const questionEl = elements.question5;
  if (questionEl) {
    setText(questionEl, state.currentQuestion.formattedSymbolic);
  }

  // Generate and display options
  const options = generateOptions(state.currentQuestion.correctAnswer, 4, 7);
  const optionsContainer = elements.options5;

  if (optionsContainer) {
    optionsContainer.innerHTML = '';

    options.forEach(opt => {
      const btn = createTextElement('button', opt, 'option-btn');
      btn.onclick = () => checkPhase5Answer(opt);
      optionsContainer.appendChild(btn);
    });
  }
}

/**
 * Check Phase 5 answer
 */
function checkPhase5Answer(selectedValue) {
  disableOptions(5);

  const correct = checkAnswer(selectedValue, state.currentQuestion.correctAnswer);
  displayFeedback(5, correct, state.currentQuestion.correctAnswer);

  setTimeout(nextPhase5Round, 1800);
}

/**
 * Sets up Phase 7 quiz (timed challenge)
 */
function setupPhase7Quiz() {
  state.score = 0;
  state.streak = 0;
  state.timeLeft = config.quizTimeSeconds;

  // Update displays
  if (elements.highScore) {
    setText(elements.highScore, state.highScore.toString());
  }
  if (elements.score) {
    setText(elements.score, '0');
  }
  if (elements.streak) {
    setText(elements.streak, '0');
  }
  if (elements.timer) {
    setText(elements.timer, state.timeLeft.toString());
  }

  // Hide restart button
  if (elements.restartPhase7) {
    elements.restartPhase7.classList.add('hidden');
  }

  clearFeedback(7);

  nextPhase7Round();

  // Start timer
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
  }
  state.timerInterval = setInterval(updateTimer, 1000);
}

/**
 * Next round for Phase 7
 */
function nextPhase7Round() {
  clearFeedback(7);

  if (state.timeLeft <= 0) {
    return;
  }

  // Generate question
  state.currentQuestion = generateFullQuestion();

  // Update question
  const questionEl = elements.question7;
  if (questionEl) {
    setText(questionEl, state.currentQuestion.formattedSymbolic);
  }

  // Generate and display options
  const options = generateOptions(state.currentQuestion.correctAnswer, 4, 777);
  const optionsContainer = elements.options7;

  if (optionsContainer) {
    optionsContainer.innerHTML = '';

    options.forEach(opt => {
      const btn = createTextElement('button', opt, 'option-btn');
      btn.onclick = () => checkPhase7Answer(opt);
      optionsContainer.appendChild(btn);
    });
  }
}

/**
 * Check Phase 7 answer
 */
function checkPhase7Answer(selectedValue) {
  if (state.timeLeft <= 0) {
    return;
  }

  disableOptions(7);

  const result = evaluateAnswer(selectedValue, state.currentQuestion.correctAnswer, state.streak);

  if (result.correct) {
    state.score += result.points;
    state.streak = result.newStreak;
    displayFeedback(7, true);
  } else {
    state.streak = 0;
    displayFeedback(7, false, state.currentQuestion.correctAnswer);
  }

  updateStats();

  setTimeout(() => {
    if (state.timeLeft > 0) {
      nextPhase7Round();
    }
  }, 1500);
}

/**
 * Updates stats display
 */
function updateStats() {
  if (elements.score) {
    setText(elements.score, state.score.toString());
  }
  if (elements.streak) {
    setText(elements.streak, state.streak.toString());
  }

  // Check for new high score
  if (state.score > state.highScore && state.score > 0) {
    state.highScore = state.score;
    storage.setHighScore(state.highScore);
    if (elements.highScore) {
      setText(elements.highScore, state.highScore.toString());
    }
  }
}

/**
 * Updates timer
 */
function updateTimer() {
  state.timeLeft--;

  if (elements.timer) {
    setText(elements.timer, state.timeLeft.toString());
  }

  if (state.timeLeft <= 0) {
    endPhase7Quiz();
  }
}

/**
 * Ends Phase 7 quiz
 */
function endPhase7Quiz() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }

  disableOptions(7);

  const isNewHighScore = state.score > parseInt(storage.getHighScore()) && state.score > 0;
  let finalMessage = `Time's up! Final Score: ${state.score} 🎉`;

  if (isNewHighScore) {
    state.highScore = state.score;
    storage.setHighScore(state.highScore);

    if (elements.highScore) {
      setText(elements.highScore, state.highScore.toString());
    }

    finalMessage = `Time's up! Final Score: ${state.score}. New High Score! 🏆`;

    // Play celebration music
    audioManager.playMusic('endHighScore');

    // Trigger confetti
    // (the script tag in index.html puts it on window; the public page has no build step)
    const confetti = window.confetti;
    if (typeof confetti === 'function' && config.enableConfetti) {
      confetti({
        particleCount: 180,
        spread: 100,
        origin: { y: 0.6 },
        zIndex: 1001
      });

      setTimeout(() => confetti({
        particleCount: 100,
        spread: 120,
        origin: { y: 0.5, x: 0.3 },
        angle: 60
      }), 300);

      setTimeout(() => confetti({
        particleCount: 100,
        spread: 120,
        origin: { y: 0.5, x: 0.7 },
        angle: 120
      }), 450);
    }
  } else {
    audioManager.playMusic('endNormal');
  }

  const feedbackEl = elements.feedback7;
  if (feedbackEl) {
    setText(feedbackEl, finalMessage);
    feedbackEl.className = 'feedback visible';
  }

  if (elements.restartPhase7) {
    elements.restartPhase7.classList.remove('hidden');
  }
}

/**
 * Sets up theme toggle button
 */
function setupThemeToggle() {
  const toggleBtn = elements.themeToggle;
  if (!toggleBtn) {
    return;
  }

  // Update button icon
  const updateIcon = () => {
    setText(toggleBtn, themeManager.getThemeIcon());
  };

  updateIcon();

  toggleBtn.addEventListener('click', () => {
    audioManager.playSound('click');
    themeManager.toggle();
    updateIcon();
  });
}

/**
 * Sets up all event listeners
 */
function setupEventListeners() {
  // Phase navigation buttons
  const navButtons = {
    gotoPhase1: () => showPhase(1),
    gotoPhase2: () => showPhase(2),
    gotoPhase3: () => showPhase(3),
    gotoPhase4: () => showPhase(4),
    startPhase5: () => {
      showPhase(5);
      setupPhase5Quiz();
    },
    startPhase7: () => {
      showPhase(7);
      setupPhase7Quiz();
    },
    restartPhase7: () => setupPhase7Quiz()
  };

  Object.entries(navButtons).forEach(([id, handler]) => {
    const btn = elements[id];
    if (btn) {
      btn.addEventListener('click', () => {
        audioManager.playSound('click');
        handler();
      });
    }
  });

  // Theme toggle
  setupThemeToggle();
}

/**
 * Caches DOM elements
 */
function cacheElements() {
  // Phases
  for (let i = 0; i <= 7; i++) {
    elements[`phase${i}`] = document.getElementById(`phase-${i}`);
  }

  // Buttons
  elements.themeToggle = document.getElementById('theme-toggle');
  elements.gotoPhase1 = document.getElementById('goto-phase-1-btn');
  elements.gotoPhase2 = document.getElementById('goto-phase-2-btn');
  elements.gotoPhase3 = document.getElementById('goto-phase-3-btn');
  elements.gotoPhase4 = document.getElementById('goto-phase-4-btn');
  elements.startPhase5 = document.getElementById('start-phase5-quiz-btn');
  elements.startPhase7 = document.getElementById('start-phase7-quiz-btn');
  elements.restartPhase7 = document.getElementById('restart-phase7-btn');

  // Phase 5 elements
  elements.phase5Round = document.getElementById('phase5-round');
  elements.phase5TargetGroup = document.getElementById('phase5-target-group');
  elements.question5 = document.getElementById('phase5-question');
  elements.options5 = document.getElementById('phase5-options');
  elements.feedback5 = document.getElementById('phase5-feedback');

  // Phase 7 elements
  elements.score = document.getElementById('score');
  elements.streak = document.getElementById('streak');
  elements.timer = document.getElementById('timer');
  elements.highScore = document.getElementById('high-score');
  elements.question7 = document.getElementById('phase7-question');
  elements.options7 = document.getElementById('phase7-options');
  elements.feedback7 = document.getElementById('phase7-feedback');

  // Container
  elements.gameContainer = document.getElementById('game-container');
}

/**
 * Initializes the application
 */
function initialize() {
  try {
    // Setup global error handling
    setupGlobalErrorHandler();

    // Load configuration
    config = getConfig();

    // Initialize theme manager
    themeManager.initialize();

    // Load high score
    state.highScore = storage.getHighScore();

    // Cache DOM elements
    cacheElements();

    // Setup event listeners
    setupEventListeners();

    // Show initial phase
    showPhase(0);

    // Initialize test harness if enabled
    initializeTestHarness();

    if (config.debugMode) {
      console.log('[App] Initialized successfully');
    }
  } catch (error) {
    handleError(error, SAFE_ERROR_MESSAGES.UNKNOWN_ERROR);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

// Export for debugging in development
if (config && config.debugMode) {
  window.__app = {
    state,
    elements,
    showPhase,
    audioManager,
    themeManager,
    storage
  };
}

// Racing game input handling

import { INPUT_CONFIG } from './config.js';

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.setupListeners();
  }

  setupListeners() {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      this.keys.add(key);

      // Prevent default for game keys
      if (this.isGameKey(key)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      this.keys.delete(key);
    });

    // Handle focus loss
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  isGameKey(key) {
    const allKeys = [
      ...INPUT_CONFIG.keys.accelerate,
      ...INPUT_CONFIG.keys.brake,
      ...INPUT_CONFIG.keys.left,
      ...INPUT_CONFIG.keys.right,
      ...INPUT_CONFIG.keys.drift,
      ...INPUT_CONFIG.keys.reset,
    ];
    return allKeys.includes(key);
  }

  isPressed(action) {
    const keys = INPUT_CONFIG.keys[action];
    if (!keys) return false;
    return keys.some(k => this.keys.has(k.toLowerCase()));
  }

  getInputState() {
    return {
      accelerate: this.isPressed('accelerate'),
      brake: this.isPressed('brake'),
      left: this.isPressed('left'),
      right: this.isPressed('right'),
      drift: this.isPressed('drift'),
      reset: this.isPressed('reset'),
    };
  }
}
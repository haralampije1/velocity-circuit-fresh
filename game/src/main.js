// Racing game entry point

import { Track } from './world.js';
import { Renderer } from './rendering.js';
import { InputManager } from './input.js';
import { RACE_CONFIG } from './config.js';

class RacingGame {
  constructor() {
    this.canvas = document.getElementById('game');
    this.track = new Track('FIGURE_EIGHT');
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager();
    this.lastTime = 0;
    this.running = true;

    this.init();
  }

  init() {
    this.track.initialize();
    this.setupUI();
    this.lastTime = performance.now();
    requestAnimationFrame((time) => this.frame(time));
  }

  setupUI() {
    // Lap times display
    this.lapList = document.getElementById('lap-list');

    // Notification system
    this.notificationEl = document.getElementById('notification');
    this.notificationTimeout = null;
  }

  frame(time) {
    if (!this.running) return;

    const dt = Math.min((time - this.lastTime) / 1000, 1/30); // Cap at 30fps minimum
    this.lastTime = time;

    // Get input
    const input = this.input.getInputState();

    // Handle reset
    if (input.reset && this.track.raceState === 'finished') {
      this.restartRace();
    }

    // Update
    this.track.update(input, dt);

    // Update UI
    this.updateUI();

    // Render
    this.renderer.render(this.track, dt);

    requestAnimationFrame((t) => this.frame(t));
  }

  updateUI() {
    const player = this.track.getPlayer();
    const cars = this.track.getCars();

    // Speed
    document.getElementById('speed-display').textContent = player.getSpeedKmh();

    // Lap
    document.getElementById('lap-display').textContent = `${Math.min(player.lap + 1, RACE_CONFIG.totalLaps)} / ${RACE_CONFIG.totalLaps}`;

    // Position
    document.getElementById('pos-display').textContent = `${player.position} / ${cars.length}`;

    // Best lap
    document.getElementById('best-lap-display').textContent = player.formatLapTime(player.bestLap);

    // Lap times
    this.updateLapTimes(player);
  }

  updateLapTimes(player) {
    if (!this.lapList) return;

    this.lapList.innerHTML = '';

    for (let i = 0; i < player.lapTimes.length; i++) {
      const lapTime = player.lapTimes[i];
      const isBest = Math.abs(lapTime - player.bestLap) < 0.001;

      const entry = document.createElement('div');
      entry.className = `lap-entry${isBest ? ' best' : ''}`;
      entry.innerHTML = `
        <span>Lap ${i + 1}</span>
        <span>${player.formatLapTime(lapTime)}${isBest ? ' ★' : ''}</span>
      `;
      this.lapList.appendChild(entry);
    }

    // Current lap
    if (this.track.raceState === 'racing' && player.lap < RACE_CONFIG.totalLaps) {
      const currentTime = (performance.now() - player.currentLapStart) / 1000;
      const entry = document.createElement('div');
      entry.className = 'lap-entry';
      entry.style.color = '#8af88a';
      entry.innerHTML = `
        <span>Lap ${player.lap + 1}*</span>
        <span>${player.formatLapTime(currentTime)}</span>
      `;
      this.lapList.appendChild(entry);
    }
  }

  showNotification(message, type = 'info') {
    this.notificationEl.textContent = message;
    this.notificationEl.className = type;
    this.notificationEl.style.display = 'block';

    clearTimeout(this.notificationTimeout);
    this.notificationTimeout = setTimeout(() => {
      this.notificationEl.style.display = 'none';
    }, 3000);
  }

  restartRace() {
    this.track.initialize();
    this.showNotification('Race Restarted');
  }
}

// Start game when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.racingGame = new RacingGame();
  console.log('Velocity Circuit initialized');
  console.log('Controls: WASD/Arrows to drive, Space/Shift to drift, R to restart');
});
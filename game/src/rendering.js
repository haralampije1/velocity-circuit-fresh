// Racing game rendering

import { RENDER_CONFIG, COLORS, CAR_CONFIG } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = document.getElementById('minimap');
    this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;

    // Resize canvases
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Particles
    this.particles = [];

    // Track graphics cache
    this.trackCache = null;
    this.trackCacheValid = false;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    this.ctx.scale(dpr, dpr);

    // Minimap
    if (this.minimapCanvas) {
      this.minimapCanvas.width = 180 * dpr;
      this.minimapCanvas.height = 180 * dpr;
      this.minimapCanvas.style.width = '180px';
      this.minimapCanvas.style.height = '180px';
      this.minimapCtx.scale(dpr, dpr);
    }

    this.trackCacheValid = false;
  }

  render(track, dt) {
    // Clear
    this.ctx.fillStyle = RENDER_CONFIG.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width / (window.devicePixelRatio || 1), this.canvas.height / (window.devicePixelRatio || 1));

    // Render track (cached)
    if (!this.trackCacheValid) this.buildTrackCache(track);
    this.ctx.drawImage(
      this.trackCache,
      track.camera.x, track.camera.y,
      this.canvas.width / (window.devicePixelRatio || 1),
      this.canvas.height / (window.devicePixelRatio || 1),
      0, 0,
      this.canvas.width / (window.devicePixelRatio || 1),
      this.canvas.height / (window.devicePixelRatio || 1)
    );

    // Render checkpoints
    this.renderCheckpoints(track);

    // Render cars
    this.renderCars(track);

    // Render particles
    this.renderParticles(dt);

    // Render minimap
    this.renderMinimap(track);

    // Render UI overlays (countdown, race over)
    this.renderOverlays(track);
  }

  buildTrackCache(track) {
    const cacheCanvas = document.createElement('canvas');
    cacheCanvas.width = RENDER_CONFIG.worldWidth;
    cacheCanvas.height = RENDER_CONFIG.worldHeight;
    const ctx = cacheCanvas.getContext('2d');

    // Grass background
    ctx.fillStyle = RENDER_CONFIG.grassColor;
    ctx.fillRect(0, 0, RENDER_CONFIG.worldWidth, RENDER_CONFIG.worldHeight);

    // Grass detail pattern
    ctx.fillStyle = RENDER_CONFIG.grassDetailColor;
    for (let x = 0; x < RENDER_CONFIG.worldWidth; x += 16) {
      for (let y = 0; y < RENDER_CONFIG.worldHeight; y += 16) {
        if ((x + y) % 32 === 0) {
          ctx.fillRect(x, y, 8, 8);
        }
      }
    }

    // Track surface
    ctx.fillStyle = RENDER_CONFIG.trackColor;
    // Main track area (approximate - fill between walls)
    ctx.fillRect(100, 100, 600, 400);

    // Track lines
    ctx.strokeStyle = RENDER_CONFIG.trackLineColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([20, 20]);

    // Center lines for figure-8
    ctx.beginPath();
    ctx.moveTo(400, 100);
    ctx.lineTo(400, 500);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(100, 300);
    ctx.lineTo(700, 300);
    ctx.stroke();

    ctx.setLineDash([]);

    // Walls
    for (const wall of track.data.walls) {
      ctx.fillStyle = RENDER_CONFIG.wallColor;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Wall highlight
      ctx.fillStyle = RENDER_CONFIG.wallHighlightColor;
      ctx.fillRect(wall.x, wall.y, wall.w, 3);
      ctx.fillRect(wall.x, wall.y, 3, wall.h);
    }

    // Start/finish line
    const start = track.data.checkpoints[0];
    ctx.fillStyle = '#f8f84a';
    ctx.fillRect(start.x - 2, start.y - start.radius, 4, start.radius * 2);

    // Chevron markers on start line
    ctx.fillStyle = '#f8f8f8';
    for (let i = 0; i < 6; i++) {
      const y = start.y - start.radius + i * (start.radius * 2 / 6) + 4;
      ctx.beginPath();
      ctx.moveTo(start.x - 2, y);
      ctx.lineTo(start.x + 2, y + 4);
      ctx.lineTo(start.x - 2, y + 8);
      ctx.fill();
    }

    this.trackCache = cacheCanvas;
    this.trackCacheValid = true;
  }

  renderCheckpoints(track) {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;

    for (let i = 0; i < track.data.checkpoints.length; i++) {
      const cp = track.data.checkpoints[i];
      const isActive = (track.player.checkpoint % track.data.checkpoints.length) === i;

      ctx.save();
      ctx.globalAlpha = isActive ? 0.6 : 0.3;
      ctx.fillStyle = isActive ? RENDER_CONFIG.checkpointActiveColor : RENDER_CONFIG.checkpointColor;
      ctx.beginPath();
      ctx.arc(cp.x - track.camera.x, cp.y - track.camera.y, cp.radius, 0, Math.PI * 2);
      ctx.fill();

      // Checkpoint number
      if (isActive) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#4af88a';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((i + 1).toString(), cp.x - track.camera.x, cp.y - track.camera.y + 4);
      }
      ctx.restore();
    }
  }

  renderCars(track) {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;

    // Sort by Y for proper layering (cars further back render first)
    const sortedCars = [...track.cars].sort((a, b) => a.y - b.y);

    for (const car of sortedCars) {
      const screenX = car.x - track.camera.x;
      const screenY = car.y - track.camera.y;

      // Skip if off-screen (with margin)
      if (screenX < -50 || screenX > RENDER_CONFIG.worldWidth + 50 ||
          screenY < -50 || screenY > RENDER_CONFIG.worldHeight + 50) {
        continue;
      }

      ctx.save();
      ctx.translate(screenX, screenY);
      ctx.rotate(car.angle + car.driftAngle);

      // Tire smoke particles when drifting
      if (car.drifting && car.speed > 100) {
        this.addTireSmoke(screenX, screenY, car.angle);
      }

      // Car shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Car body
      const bodyGradient = ctx.createLinearGradient(-20, -12, 20, 12);
      bodyGradient.addColorStop(0, this.lightenColor(car.config.color, 0.3));
      bodyGradient.addColorStop(0.5, car.config.color);
      bodyGradient.addColorStop(1, this.darkenColor(car.config.color, 0.3));

      ctx.fillStyle = bodyGradient;
      this.roundRect(ctx, -20, -12, 40, 24, 6);
      ctx.fill();

      // Car outline
      ctx.strokeStyle = this.lightenColor(car.config.color, 0.5);
      ctx.lineWidth = 2;
      this.roundRect(ctx, -20, -12, 40, 24, 6);
      ctx.stroke();

      // Glow effect when drifting
      if (car.drifting) {
        ctx.shadowColor = car.config.glowColor;
        ctx.shadowBlur = 15;
        ctx.strokeStyle = car.config.glowColor;
        ctx.lineWidth = 3;
        this.roundRect(ctx, -20, -12, 40, 24, 6);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Windshield
      ctx.fillStyle = 'rgba(30,50,30,0.7)';
      this.roundRect(ctx, -14, -10, 28, 16, 4);
      ctx.fill();

      // Windshield highlight
      ctx.fillStyle = 'rgba(100,200,100,0.3)';
      ctx.fillRect(-12, -9, 24, 4);

      // Side stripes
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(-22, -8, 4, 16);
      ctx.fillRect(18, -8, 4, 16);

      // Player indicator
      if (car.isPlayer) {
        ctx.fillStyle = '#4af88a';
        ctx.beginPath();
        ctx.arc(0, -18, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f8f8f8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // AI name tag
      if (!car.isPlayer) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        const textWidth = ctx.measureText(car.name).width;
        ctx.fillRect(-textWidth/2 - 4, -30, textWidth + 8, 14);
        ctx.fillStyle = car.config.color;
        ctx.fillText(car.name, 0, -20);
      }

      ctx.restore();
    }
  }

  renderParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;

      const alpha = p.life / p.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalAlpha = 1;
    }
  }

  addTireSmoke(x, y, angle) {
    if (Math.random() < 0.3) {
      const offsetAngle = angle + Math.PI + (Math.random() - 0.5) * 0.5;
      const speed = 50 + Math.random() * 50;
      this.particles.push({
        x: x + Math.cos(angle + Math.PI/2) * 18 * (Math.random() > 0.5 ? 1 : -1),
        y: y + Math.sin(angle + Math.PI/2) * 18 * (Math.random() > 0.5 ? 1 : -1),
        vx: Math.cos(offsetAngle) * speed,
        vy: Math.sin(offsetAngle) * speed,
        size: 3 + Math.random() * 4,
        color: 'rgba(200,200,200,' + (0.3 + Math.random() * 0.3) + ')',
        life: 0.3 + Math.random() * 0.4,
        maxLife: 0.7,
      });
    }
  }

  renderMinimap(track) {
    if (!this.minimapCtx) return;

    const ctx = this.minimapCtx;
    const scale = 180 / Math.max(RENDER_CONFIG.worldWidth, RENDER_CONFIG.worldHeight);
    const offsetX = 90 - (RENDER_CONFIG.worldWidth / 2) * scale;
    const offsetY = 90 - (RENDER_CONFIG.worldHeight / 2) * scale;

    // Clear
    ctx.fillStyle = 'rgba(5,20,5,0.9)';
    ctx.fillRect(0, 0, 180, 180);

    // Track outline
    ctx.strokeStyle = '#2a5a2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(100 * scale + offsetX, 100 * scale + offsetY, 600 * scale, 400 * scale);
    ctx.stroke();

    // Inner walls (simplified)
    ctx.strokeStyle = '#1a4a1a';
    ctx.lineWidth = 1;
    for (const wall of track.data.walls) {
      if (wall.w > 20 && wall.h > 20) { // Only inner walls
        ctx.strokeRect(wall.x * scale + offsetX, wall.y * scale + offsetY, wall.w * scale, wall.h * scale);
      }
    }

    // Cars
    for (const car of track.cars) {
      const x = car.x * scale + offsetX;
      const y = car.y * scale + offsetY;

      ctx.fillStyle = car.isPlayer ? '#4af88a' : car.config.color;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();

      // Direction indicator for player
      if (car.isPlayer) {
        ctx.strokeStyle = '#4af88a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(car.angle) * 8, y + Math.sin(car.angle) * 8);
        ctx.stroke();
      }
    }

    // Camera view indicator
    ctx.strokeStyle = 'rgba(74,248,138,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      track.camera.x * scale + offsetX,
      track.camera.y * scale + offsetY,
      RENDER_CONFIG.worldWidth * scale,
      RENDER_CONFIG.worldHeight * scale
    );
  }

  renderOverlays(track) {
    const ctx = this.ctx;
    const width = this.canvas.width / (window.devicePixelRatio || 1);
    const height = this.canvas.height / (window.devicePixelRatio || 1);

    // Countdown
    if (track.raceState === 'countdown') {
      const count = track.getCountdown();
      const countdownEl = document.getElementById('countdown');
      if (countdownEl) {
        countdownEl.style.display = 'block';
        countdownEl.textContent = count > 0 ? count : 'GO!';
      }
    } else {
      const countdownEl = document.getElementById('countdown');
      if (countdownEl) countdownEl.style.display = 'none';
    }

    // Race over
    if (track.raceState === 'finished') {
      const raceOverEl = document.getElementById('race-over');
      if (raceOverEl) {
        raceOverEl.style.display = 'block';
        const player = track.player;
        const positionSuffix = ['st', 'nd', 'rd'][player.position - 1] || 'th';
        document.getElementById('race-result').textContent = player.position === 1 ? 'VICTORY!' : 'RACE COMPLETE';
        document.getElementById('final-position').textContent = `Position: ${player.position}${positionSuffix}`;
        document.getElementById('total-time').textContent = `Total Time: ${player.formatLapTime(player.finishTime / 1000)}`;
        document.getElementById('final-best').textContent = player.formatLapTime(player.bestLap);
        document.getElementById('final-avg').textContent = Math.round(player.avgSpeed * 3.6);
      }
    }
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  lightenColor(color, amount) {
    const hex = color.replace('#', '');
    const r = Math.min(255, parseInt(hex.substr(0, 2), 16) + 255 * amount);
    const g = Math.min(255, parseInt(hex.substr(2, 2), 16) + 255 * amount);
    const b = Math.min(255, parseInt(hex.substr(4, 2), 16) + 255 * amount);
    return `rgb(${r},${g},${b})`;
  }

  darkenColor(color, amount) {
    const hex = color.replace('#', '');
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - 255 * amount);
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - 255 * amount);
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - 255 * amount);
    return `rgb(${r},${g},${b})`;
  }
}
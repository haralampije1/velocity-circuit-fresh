// Racing game world - track, cars, physics

import { TRACKS, CAR_CONFIG, PHYSICS, RACE_CONFIG, RENDER_CONFIG } from './config.js';

export class Car {
  constructor(config, isPlayer = false, name = '') {
    this.config = config;
    this.isPlayer = isPlayer;
    this.name = name;
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.speed = 0;
    this.driftAngle = 0;
    this.drifting = false;
    this.lap = 0;
    this.checkpoint = 0;
    this.lapTimes = [];
    this.currentLapStart = 0;
    this.bestLap = Infinity;
    this.totalDistance = 0;
    this.finished = false;
    this.finishTime = 0;
    this.position = 1;
    this.avgSpeed = 0;
  }

  reset(x, y, angle) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.speed = 0;
    this.driftAngle = 0;
    this.drifting = false;
    this.lap = 0;
    this.checkpoint = 0;
    this.lapTimes = [];
    this.currentLapStart = performance.now();
    this.bestLap = Infinity;
    this.totalDistance = 0;
    this.finished = false;
    this.finishTime = 0;
    this.position = 1;
    this.avgSpeed = 0;
  }

  update(input, track, dt, cars) {
    if (this.finished) return;

    // Handle input
    let accel = 0;
    let brake = 0;
    let steer = 0;
    let drift = false;

    if (this.isPlayer) {
      if (input.accelerate) accel = 1;
      if (input.brake) brake = 1;
      if (input.left) steer -= 1;
      if (input.right) steer += 1;
      if (input.drift) drift = true;
    } else {
      // AI control
      const aiInput = this.getAIInput(track, cars, dt);
      accel = aiInput.accel;
      brake = aiInput.brake;
      steer = aiInput.steer;
      drift = aiInput.drift;
    }

    // Physics
    const wasDrifting = this.drifting;
    this.drifting = drift && Math.abs(this.speed) > PHYSICS.minDriftSpeed;

    // Acceleration/braking
    if (accel > 0) {
      this.speed += this.config.acceleration * dt * accel;
    }
    if (brake > 0) {
      this.speed -= this.config.brakeForce * dt * brake;
    }

    // Clamp speed
    const maxSpeed = this.drifting ? this.config.maxSpeed * 1.15 : this.config.maxSpeed;
    this.speed = Math.max(-this.config.maxSpeed * 0.3, Math.min(maxSpeed, this.speed));

    // Friction
    const friction = this.drifting ? PHYSICS.driftFriction : PHYSICS.friction;
    this.speed *= Math.pow(friction, dt * 60);

    // Steering
    let turnRate = this.config.turnRate;
    if (this.drifting) {
      turnRate = this.config.driftTurnRate;
      // Drift angle builds up
      const targetDrift = steer * PHYSICS.maxDriftAngle;
      this.driftAngle += (targetDrift - this.driftAngle) * dt * 8;
    } else {
      this.driftAngle *= 0.9;
    }

    // Apply steering
    const effectiveAngle = this.angle + this.driftAngle;
    const turnAmount = steer * turnRate * dt * (Math.abs(this.speed) / this.config.maxSpeed);
    this.angle += turnAmount;

    // Velocity vector
    const vx = Math.cos(effectiveAngle) * this.speed;
    const vy = Math.sin(effectiveAngle) * this.speed;

    // Store old position for collision
    const oldX = this.x;
    const oldY = this.y;

    // Move
    this.x += vx * dt;
    this.y += vy * dt;

    // Track distance
    this.totalDistance += Math.abs(this.speed) * dt;

    // Wall collisions
    this.handleCollisions(track, oldX, oldY);

    // Checkpoint detection
    this.checkCheckpoints(track);

    // Update average speed
    this.avgSpeed = this.totalDistance / Math.max(0.001, (performance.now() - this.currentLapStart) / 1000);
  }

  getAIInput(track, cars, dt) {
    // Find next checkpoint
    const cp = track.checkpoints[this.checkpoint % track.checkpoints.length];
    const dx = cp.x - this.x;
    const dy = cp.y - this.y;
    const targetAngle = Math.atan2(dy, dx);

    // Angle difference
    let angleDiff = targetAngle - this.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    // Steering
    const steer = Math.max(-1, Math.min(1, angleDiff * 1.5));

    // Target speed based on corner sharpness
    const cornerSharpness = Math.abs(angleDiff);
    const targetSpeed = this.config.maxSpeed * (1 - cornerSharpness * 0.5) * this.config.skill;

    // Acceleration/braking
    let accel = 0;
    let brake = 0;
    if (this.speed < targetSpeed - 10) {
      accel = 1;
    } else if (this.speed > targetSpeed + 20) {
      brake = 1;
    }

    // Drifting on sharp corners
    const drift = cornerSharpness > 0.6 && this.speed > PHYSICS.minDriftSpeed * 1.2;

    // Add some randomness
    const noise = (Math.random() - 0.5) * 0.1;

    return {
      accel: Math.max(0, accel + noise),
      brake: Math.max(0, brake + noise),
      steer: Math.max(-1, Math.min(1, steer + noise)),
      drift: drift && Math.random() < this.config.skill,
    };
  }

  handleCollisions(track, oldX, oldY) {
    const carRadius = 18;

    for (const wall of track.walls) {
      // AABB vs circle collision
      const closestX = Math.max(wall.x, Math.min(this.x, wall.x + wall.w));
      const closestY = Math.max(wall.y, Math.min(this.y, wall.y + wall.h));
      const dx = this.x - closestX;
      const dy = this.y - closestY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < carRadius && dist > 0) {
        // Push out
        const nx = dx / dist;
        const ny = dy / dist;
        this.x = closestX + nx * carRadius;
        this.y = closestY + ny * carRadius;

        // Bounce
        const dot = (this.x - oldX) * nx + (this.y - oldY) * ny;
        if (dot < 0) {
          this.speed *= PHYSICS.collisionRestitution;
          // Slide along wall
          const tangentX = -ny;
          const tangentY = nx;
          const tangentDot = (this.x - oldX) * tangentX + (this.y - oldY) * tangentY;
          this.x = oldX + tangentX * tangentDot * PHYSICS.collisionFriction;
          this.y = oldY + tangentY * tangentDot * PHYSICS.collisionFriction;
        }
      }
    }

    // Car-car collisions (simplified)
    for (const other of track.cars) {
      if (other === this) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = 32;

      if (dist < minDist && dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) / 2;
        this.x -= nx * overlap;
        this.y -= ny * overlap;
        other.x += nx * overlap;
        other.y += ny * overlap;

        // Momentum exchange
        const dvx = other.speed * Math.cos(other.angle) - this.speed * Math.cos(this.angle);
        const dvy = other.speed * Math.sin(other.angle) - this.speed * Math.sin(this.angle);
        const dot = dvx * nx + dvy * ny;
        if (dot > 0) {
          const impulse = dot * 0.5;
          this.speed += impulse * 0.5;
          other.speed -= impulse * 0.5;
        }
      }
    }
  }

  checkCheckpoints(track) {
    const cp = track.checkpoints[this.checkpoint % track.checkpoints.length];
    const dx = cp.x - this.x;
    const dy = cp.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < cp.radius) {
      this.checkpoint++;

      // Lap complete
      if (this.checkpoint % track.checkpoints.length === 0) {
        this.lap++;
        const now = performance.now();
        const lapTime = (now - this.currentLapStart) / 1000;
        this.lapTimes.push(lapTime);
        if (lapTime < this.bestLap) this.bestLap = lapTime;
        this.currentLapStart = now;

        // Check finish
        if (this.lap >= RACE_CONFIG.totalLaps && !this.finished) {
          this.finished = true;
          this.finishTime = now;
        }
      }
    }
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  formatLapTime(time) {
    if (!isFinite(time)) return '--:--.---';
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }
}

export class Track {
  constructor(trackId = 'FIGURE_EIGHT') {
    this.data = TRACKS[trackId];
    this.walls = this.data.walls.map(w => ({ ...w }));
    this.checkpoints = this.data.checkpoints.map(c => ({ ...c }));
    this.startPos = { ...this.data.startPos };
    this.cars = [];
    this.raceState = 'countdown'; // countdown, racing, finished
    this.countdown = RACE_CONFIG.countdownTime;
    this.raceTime = 0;
    this.player = null;
    this.camera = { x: 0, y: 0 };
  }

  initialize() {
    // Create player car
    const playerConfig = CAR_CONFIG.player;
    this.player = new Car(playerConfig, true, 'Player');
    this.player.reset(this.startPos.x, this.startPos.y, this.startPos.angle);

    // Create AI cars
    const aiConfigs = CAR_CONFIG.ai;
    for (let i = 0; i < Math.min(RACE_CONFIG.aiCount, aiConfigs.length); i++) {
      const ai = new Car(aiConfigs[i], false, aiConfigs[i].name);
      // Stagger start positions
      const offset = (i + 1) * 15;
      ai.reset(
        this.startPos.x + Math.cos(this.startPos.angle) * offset,
        this.startPos.y + Math.sin(this.startPos.angle) * offset,
        this.startPos.angle
      );
      this.cars.push(ai);
    }

    this.cars.unshift(this.player);
    this.player.totalDistance = 0;
    this.raceState = 'countdown';
    this.countdown = RACE_CONFIG.countdownTime;
    this.raceTime = 0;
  }

  update(input, dt) {
    if (this.raceState === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.raceState = 'racing';
        this.countdown = 0;
      }
      return;
    }

    if (this.raceState === 'racing') {
      this.raceTime += dt;

      // Update all cars
      for (const car of this.cars) {
        car.update(input, this.data, dt, this.cars);
      }

      // Update camera to follow player
      this.camera.x = this.player.x - RENDER_CONFIG.worldWidth / 2;
      this.camera.y = this.player.y - RENDER_CONFIG.worldHeight / 2;

      // Clamp camera
      this.camera.x = Math.max(0, Math.min(800 - RENDER_CONFIG.worldWidth, this.camera.x));
      this.camera.y = Math.max(0, Math.min(600 - RENDER_CONFIG.worldHeight, this.camera.y));

      // Check if race finished
      const finishedCount = this.cars.filter(c => c.finished).length;
      if (finishedCount === this.cars.length || this.raceTime > RACE_CONFIG.maxRaceTime) {
        this.raceState = 'finished';
        this.calculatePositions();
      }
    }
  }

  calculatePositions() {
    // Sort by laps completed, then by checkpoint progress, then by distance to next checkpoint
    this.cars.sort((a, b) => {
      if (a.lap !== b.lap) return b.lap - a.lap;
      if (a.checkpoint !== b.checkpoint) return b.checkpoint - a.checkpoint;

      // Distance to next checkpoint
      const cpA = this.checkpoints[a.checkpoint % this.checkpoints.length];
      const cpB = this.checkpoints[b.checkpoint % this.checkpoints.length];
      const distA = Math.hypot(cpA.x - a.x, cpA.y - a.y);
      const distB = Math.hypot(cpB.x - b.x, cpB.y - b.y);
      return distA - distB;
    });

    // Assign positions
    for (let i = 0; i < this.cars.length; i++) {
      this.cars[i].position = i + 1;
    }
  }

  getPlayer() {
    return this.player;
  }

  getCars() {
    return this.cars;
  }

  getRaceState() {
    return this.raceState;
  }

  getCountdown() {
    return Math.ceil(this.countdown);
  }

  getRaceTime() {
    return this.raceTime;
  }
}
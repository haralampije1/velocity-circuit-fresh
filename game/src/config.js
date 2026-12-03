// Racing game configuration

export const TRACKS = {
  FIGURE_EIGHT: {
    name: 'Figure Eight Circuit',
    laps: 3,
    checkpoints: [
      { x: 400, y: 300, radius: 60 },   // Start/finish
      { x: 200, y: 300, radius: 60 },   // Left loop
      { x: 600, y: 300, radius: 60 },   // Right loop
      { x: 400, y: 150, radius: 50 },   // Top crossover
      { x: 400, y: 450, radius: 50 },   // Bottom crossover
    ],
    walls: [
      // Outer walls
      { x: 100, y: 100, w: 600, h: 20 },  // Top
      { x: 100, y: 480, w: 600, h: 20 },  // Bottom
      { x: 100, y: 100, w: 20, h: 380 },  // Left
      { x: 680, y: 100, w: 20, h: 380 },  // Right
      // Inner figure-8 walls
      { x: 280, y: 180, w: 80, h: 20 },   // Top left inner
      { x: 440, y: 180, w: 80, h: 20 },   // Top right inner
      { x: 280, y: 400, w: 80, h: 20 },   // Bottom left inner
      { x: 440, y: 400, w: 80, h: 20 },   // Bottom right inner
      // Center barriers
      { x: 380, y: 200, w: 40, h: 200 },  // Center vertical
    ],
    startPos: { x: 400, y: 300, angle: -Math.PI / 2 },
    aiPaths: [
      // Left loop path
      [{ x: 400, y: 300 }, { x: 250, y: 250 }, { x: 180, y: 300 }, { x: 250, y: 350 }, { x: 400, y: 300 }],
      // Right loop path
      [{ x: 400, y: 300 }, { x: 550, y: 250 }, { x: 620, y: 300 }, { x: 550, y: 350 }, { x: 400, y: 300 }],
    ],
  },
  OVAL: {
    name: 'Speed Oval',
    laps: 5,
    checkpoints: [
      { x: 400, y: 150, radius: 80 },
      { x: 400, y: 450, radius: 80 },
    ],
    walls: [
      { x: 150, y: 100, w: 500, h: 20 },
      { x: 150, y: 480, w: 500, h: 20 },
      { x: 150, y: 100, w: 20, h: 380 },
      { x: 630, y: 100, w: 20, h: 380 },
      { x: 300, y: 180, w: 200, h: 20 },
      { x: 300, y: 400, w: 200, h: 20 },
    ],
    startPos: { x: 400, y: 150, angle: -Math.PI / 2 },
    aiPaths: [
      [{ x: 400, y: 150 }, { x: 550, y: 300 }, { x: 400, y: 450 }, { x: 250, y: 300 }, { x: 400, y: 150 }],
    ],
  },
  TECHNICAL: {
    name: 'Technical Circuit',
    laps: 3,
    checkpoints: [
      { x: 150, y: 200, radius: 50 },
      { x: 650, y: 200, radius: 50 },
      { x: 650, y: 400, radius: 50 },
      { x: 150, y: 400, radius: 50 },
    ],
    walls: [
      { x: 80, y: 80, w: 640, h: 20 },
      { x: 80, y: 520, w: 640, h: 20 },
      { x: 80, y: 80, w: 20, h: 440 },
      { x: 700, y: 80, w: 20, h: 440 },
      // Chicanes
      { x: 250, y: 180, w: 20, h: 150 },
      { x: 350, y: 270, w: 20, h: 150 },
      { x: 450, y: 180, w: 20, h: 150 },
      { x: 550, y: 270, w: 20, h: 150 },
    ],
    startPos: { x: 150, y: 200, angle: 0 },
    aiPaths: [
      [{ x: 150, y: 200 }, { x: 300, y: 200 }, { x: 650, y: 200 }, { x: 650, y: 400 }, { x: 150, y: 400 }, { x: 150, y: 200 }],
    ],
  },
};

export const CAR_CONFIG = {
  player: {
    maxSpeed: 320,
    acceleration: 450,
    brakeForce: 600,
    driftForce: 0.85,
    turnRate: 3.5,
    driftTurnRate: 5.0,
    grip: 0.92,
    color: '#4af88a',
    glowColor: 'rgba(74,248,138,0.4)',
  },
  ai: [
    { maxSpeed: 280, acceleration: 380, brakeForce: 500, driftForce: 0.82, turnRate: 3.0, skill: 0.85, color: '#f88a4a', name: 'Blaze' },
    { maxSpeed: 290, acceleration: 400, brakeForce: 520, driftForce: 0.83, turnRate: 3.2, skill: 0.88, color: '#4af8e8', name: 'Hydro' },
    { maxSpeed: 270, acceleration: 360, brakeForce: 480, driftForce: 0.80, turnRate: 2.8, skill: 0.80, color: '#f84ae8', name: 'Volt' },
    { maxSpeed: 300, acceleration: 420, brakeForce: 550, driftForce: 0.86, turnRate: 3.4, skill: 0.92, color: '#e8f84a', name: 'Solar' },
    { maxSpeed: 285, acceleration: 390, brakeForce: 510, driftForce: 0.84, turnRate: 3.1, skill: 0.86, color: '#a88af8', name: 'Void' },
    { maxSpeed: 295, acceleration: 410, brakeForce: 530, driftForce: 0.85, turnRate: 3.3, skill: 0.90, color: '#f8a84a', name: 'Flare' },
    { maxSpeed: 275, acceleration: 370, brakeForce: 490, driftForce: 0.81, turnRate: 2.9, skill: 0.82, color: '#4af8a8', name: 'Glacier' },
  ],
};

export const PHYSICS = {
  friction: 0.985,
  driftFriction: 0.94,
  minDriftSpeed: 80,
  maxDriftAngle: Math.PI / 3,
  collisionRestitution: 0.3,
  collisionFriction: 0.5,
};

export const RENDER_CONFIG = {
  worldWidth: 800,
  worldHeight: 600,
  backgroundColor: '#0a1a0a',
  trackColor: '#1a2a1a',
  trackLineColor: '#2a4a2a',
  wallColor: '#2a3a2a',
  wallHighlightColor: '#3a5a3a',
  checkpointColor: 'rgba(74,248,138,0.3)',
  checkpointActiveColor: 'rgba(74,248,138,0.6)',
  grassColor: '#0a150a',
  grassDetailColor: '#0f1f0f',
};

export const INPUT_CONFIG = {
  keys: {
    accelerate: ['w', 'arrowup'],
    brake: ['s', 'arrowdown'],
    left: ['a', 'arrowleft'],
    right: ['d', 'arrowright'],
    drift: [' ', 'shift'],
    reset: ['r'],
  },
};

export const RACE_CONFIG = {
  totalLaps: 3,
  countdownTime: 3,
  maxRaceTime: 300, // 5 minutes max
  aiCount: 7,
};

export const COLORS = {
  uiBg: 'rgba(5,20,5,0.95)',
  uiBorder: '#2a5a2a',
  uiText: '#c8f8c8',
  uiTextDim: '#6aa66a',
  uiAccent: '#4af88a',
  uiWarning: '#f8e868',
  uiDanger: '#f86868',
  speedLow: '#4af88a',
  speedMed: '#f8e868',
  speedHigh: '#f88a4a',
  speedMax: '#f84a4a',
};
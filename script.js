
let isMuted = false;
let chordMode = false;
let randomizeSpeed = false;
let randomizeDirection = false;

const canvas = document.getElementById('gridCanvas');
const ctx = canvas.getContext('2d');
const keySelect = document.getElementById('keySelect');
const gridSelect = document.getElementById('gridSizeSelect');
const muteToggle = document.getElementById('muteToggle');
const chordToggle = document.getElementById('chordToggle');
const speedToggle = document.getElementById('randomSpeedToggle');
const directionToggle = document.getElementById('randomDirectionToggle');
const speedInput = document.getElementById('speedInput');
const bpmSelect = document.getElementById('bpmSelect');

const circles = [];
const collisionCooldown = new WeakMap();
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const baseFrequencies = {
  C: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25],
  D: [293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 554.37, 587.33, 659.25, 739.99],
  E: [329.63, 369.99, 415.30, 440.00, 493.88, 554.37, 622.25, 659.25, 739.99, 830.61],
  F: [349.23, 392.00, 440.00, 466.16, 523.25, 587.33, 622.25, 698.46, 783.99, 880.00],
  G: [392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99, 880.00, 987.77],
  A: [440.00, 493.88, 554.37, 587.33, 659.25, 739.99, 830.61, 880.00, 987.77, 1108.73],
  B: [493.88, 554.37, 622.25, 659.25, 739.99, 830.61, 932.33, 987.77, 1108.73, 1244.51]
};

let gridSize = 5;
let cellSize = canvas.width / gridSize;
let rotationSpeed = 0;  // Default speed

muteToggle.addEventListener("click", () => {
  isMuted = !isMuted;
  muteToggle.classList.toggle("active", isMuted);
});

chordToggle.addEventListener("click", () => {
  chordMode = !chordMode;
  chordToggle.classList.toggle("active", chordMode);
});

speedToggle.addEventListener("click", () => {
  randomizeSpeed = !randomizeSpeed;
  speedToggle.classList.toggle("active", randomizeSpeed);
  circles.forEach(c => c.setRotation(randomizeSpeed, randomizeDirection));
});

directionToggle.addEventListener("click", () => {
  randomizeDirection = !randomizeDirection;
  directionToggle.classList.toggle("active", randomizeDirection);
  circles.forEach(c => c.setRotation(randomizeSpeed, randomizeDirection));
});

gridSelect.addEventListener("change", () => {
  gridSize = parseInt(gridSelect.value);
  cellSize = canvas.width / gridSize;
  init();
});

// Handle BPM dropdown with increments of 1
bpmSelect.addEventListener("change", (e) => {
  const bpm = parseInt(e.target.value);
  updateSpeed(bpm);
});

// Handle BPM input and ensure it doesn't display zero
speedInput.addEventListener("input", (e) => {
  let bpm = parseInt(e.target.value);
  if (isNaN(bpm) || bpm <= 0) {
    bpm = 0;
    speedInput.value = '';  // Keep input field empty instead of showing 0
  }
  bpmSelect.value = bpm;
  updateSpeed(bpm);
});

function updateSpeed(bpm) {
  // If bpm is 0, stop rotation, otherwise update rotation speed
  rotationSpeed = bpm === 0 ? 0 : (bpm / 60) * 0.01;
  circles.forEach(c => c.setRotationSpeed(rotationSpeed));
}

function getRandomNote() {
  const key = keySelect.value;
  const scale = baseFrequencies[key] || baseFrequencies["C"];
  return scale[Math.floor(Math.random() * scale.length)];
}

function getRandomChord() {
  const key = keySelect.value;
  const scale = baseFrequencies[key] || baseFrequencies["C"];
  const rootIndex = Math.floor(Math.random() * (scale.length - 3));
  return [
    scale[rootIndex],
    scale[rootIndex + 1],
    scale[rootIndex + 2],
    scale[rootIndex + 3]
  ];
}

function playNote(freq, handType) {
  if (isMuted) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const panner = audioCtx.createStereoPanner();

  let attack, decay, sustain, release;
  if (handType === "hour") {
    attack = 0.15;
    decay = 0.1;
    sustain = 0.6;
    release = 1.0;
  } else if (handType === "minute") {
    attack = 0.08;
    decay = 0.15;
    sustain = 0.4;
    release = 0.3;
  } else {
    attack = 0.03;
    decay = 0.05;
    sustain = 0.4;
    release = 0.15;
  }

  const now = audioCtx.currentTime;
  const maxGain = (handType === 'second') ? 0.08 : 0.05;

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(maxGain, now + attack);
  gain.gain.linearRampToValueAtTime(sustain * maxGain, now + attack + decay);
  gain.gain.linearRampToValueAtTime(0, now + attack + decay + release);

  panner.pan.value = Math.random() * 2 - 1;

  osc.type = 'sine';
  osc.frequency.value = freq;
  osc.connect(gain).connect(panner).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + attack + decay + release);
}

function getRandomColor() {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue}, 100%, 60%)`;
}

class Circle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.color = "#fff";
    this.baseRotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = 0;
    this.direction = 1;
    this.setRotation(randomizeSpeed, randomizeDirection);
  }

  setRotation(randomSpeed, randomDir) {
    this.rotationSpeed = randomSpeed ? 0.005 + Math.random() * 0.02 : 0.01;
    this.direction = randomDir ? (Math.random() < 0.5 ? -1 : 1) : 1;
  }

  setRotationSpeed(speed) {
    this.rotationSpeed = speed;
  }

  update(now) {
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = now.getHours() % 12 + min / 60;

    this.secAngle = (Math.PI * 2) * (sec / 60) + this.baseRotation;
    this.minAngle = (Math.PI * 2) * (min / 60) + this.baseRotation;
    this.hrAngle = (Math.PI * 2) * (hr / 12) + this.baseRotation;

    this.baseRotation += this.rotationSpeed * this.direction;
  }

  draw() {
    const r = cellSize / 2 - 2;

    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.stroke();

    const angles = [
      { angle: this.hrAngle, type: 'hour' },
      { angle: this.minAngle, type: 'minute' },
      { angle: this.secAngle, type: 'second' }
    ];

    for (const { angle } of angles) {
      const px = this.x + r * Math.cos(angle);
      const py = this.y + r * Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(px, py);
      ctx.strokeStyle = this.color;
      ctx.stroke();
    }

    ctx.fillStyle = this.color;
    ctx.font = `${Math.floor((cellSize / 2 - 2) * 0.14)}px 'Epilogue'`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const angle = this.baseRotation + (Math.PI * 2) * (i / 12);
      const tx = this.x + (r - 12) * Math.cos(angle);
      const ty = this.y + (r - 12) * Math.sin(angle);
      ctx.fillText(i.toString(), tx, ty);
    }
  }

  getEndpoints() {
    const r = cellSize / 2 - 2;
    return [
      { angle: this.hrAngle, type: 'hour' },
      { angle: this.minAngle, type: 'minute' },
      { angle: this.secAngle, type: 'second' }
    ].map(d => ({
      x: this.x + r * Math.cos(d.angle),
      y: this.y + r * Math.sin(d.angle),
      parent: this,
      type: d.type
    }));
  }
}

function detectCollisions(endpoints) {
  const threshold = 8;
  const now = performance.now();

  for (let i = 0; i < endpoints.length; i++) {
    for (let j = i + 1; j < endpoints.length; j++) {
      const a = endpoints[i];
      const b = endpoints[j];
      if (a.parent === b.parent) continue;

      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < threshold) {
        const lastTimeA = collisionCooldown.get(a.parent) || 0;
        const lastTimeB = collisionCooldown.get(b.parent) || 0;

        if (now - lastTimeA > 300 && now - lastTimeB > 300) {
          const notes = chordMode ? getRandomChord() : [getRandomNote()];
          for (let note of notes) playNote(note, a.type);
          a.parent.color = getRandomColor();
          b.parent.color = getRandomColor();
          collisionCooldown.set(a.parent, now);
          collisionCooldown.set(b.parent, now);
        }
      }
    }
  }
}

function updateClockDisplay() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hr = hours % 12 || 12;
  document.getElementById('clockTime').textContent =
    `${hr.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')} ${ampm}`;
}

function init() {
  circles.length = 0;
  cellSize = canvas.width / gridSize;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const x = col * cellSize + cellSize / 2;
      const y = row * cellSize + cellSize / 2;
      circles.push(new Circle(x, y));
    }
  }
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const now = new Date();
  const allEndpoints = [];

  for (const circle of circles) {
    circle.update(now);
    circle.draw();
    allEndpoints.push(...circle.getEndpoints());
  }

  detectCollisions(allEndpoints);
  requestAnimationFrame(animate);
}

document.fonts.ready.then(() => {
  init();
  updateClockDisplay();
  setInterval(updateClockDisplay, 1000);
  animate();
});

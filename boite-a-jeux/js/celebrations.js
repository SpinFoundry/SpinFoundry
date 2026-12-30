/**
 * La Boîte à Jeux — Joyful & Funny Canvas Celebration Engine
 * 6 rotating toddler-friendly victory animations:
 *   0: Rainbow Confetti & Stars Burst
 *   1: Interactive Giant Soap Bubbles (tap to POP!)
 *   2: Silly Musical Rocket Across the Sky
 *   3: Interactive Smiley Balloons (tap to POP!)
 *   4: Soft Twinkling Fireworks
 *   5: Bouncing Musical Popcorn (notes, stars, suns)
 */

import { playPop } from './audio.js';

const PALETTE = [
  '#F25C43', // Coral red
  '#F59E0B', // Sunny gold
  '#10B981', // Mint green
  '#0EA5E9', // Lagoon blue
  '#FB923C', // Warm tangerine
  '#FDE047'  // Warm buttercup
];

const REDUCED_MOTION = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class CelebrationStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rockets = [];
    this.rafId = null;
    this.lastTs = 0;
    this.activeUntil = 0;
    this.popCount = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this._onResize = this.resize.bind(this);
    this._onPointerDown = this._handleTap.bind(this);
    this._loop = this._tick.bind(this);

    window.addEventListener('resize', this._onResize);
    window.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Small immediate radial sparkle burst when the child taps an instrument
   */
  burstAt(x, y, color, count = 14) {
    const actualCount = REDUCED_MOTION() ? Math.min(6, count) : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.4;
      const speed = 120 + Math.random() * 210;
      this.particles.push({
        kind: i % 3 === 0 ? 'star' : 'dot',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 340,
        size: 7 + Math.random() * 7,
        color: i % 4 === 0 ? '#FACC15' : color,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 7,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3
      });
    }
    this._ensureRunning(900);
  }

  /**
   * Trigger one of the 6 funny victory celebrations
   * Returns duration in ms.
   */
  playVictory(styleIndex = 0) {
    const variant = ((styleIndex % 6) + 6) % 6;
    const w = this.width;
    const h = this.height;
    const reduced = REDUCED_MOTION();

    if (reduced) {
      this._spawnConfetti(w, h, 24);
      this._ensureRunning(1900);
      return 1900;
    }

    if (variant === 0) {
      // 0: Rainbow Confetti & Stars explosion from bottom corners & center
      this._spawnConfetti(w, h, 72);
      this._ensureRunning(2600);
      return 2350;
    }

    if (variant === 1) {
      // 1: Giant Interactive Soap Bubbles (tap to pop!)
      this._spawnBubbles(w, h, 18);
      this._ensureRunning(3200);
      return 2600;
    }

    if (variant === 2) {
      // 2: Silly Cartoon Rocket zipping diagonally with rainbow star trail
      this.rockets.push({
        x: -60,
        y: h * 0.72,
        targetX: w + 90,
        targetY: h * 0.16,
        progress: 0,
        duration: 1.55,
        wobbleFreq: 7.5
      });
      this._spawnConfetti(w, h, 26);
      this._ensureRunning(2700);
      return 2350;
    }

    if (variant === 3) {
      // 3: Interactive Smiley Balloons floating up (tap to pop!)
      this._spawnBalloons(w, h, 14);
      this._ensureRunning(3300);
      return 2600;
    }

    if (variant === 4) {
      // 4: Soft Twinkling Fireworks (3 staggered sky bursts)
      this._spawnFirework(w * 0.28, h * 0.28, 0);
      this._spawnFirework(w * 0.72, h * 0.25, 0.28);
      this._spawnFirework(w * 0.5, h * 0.2, 0.56);
      this._ensureRunning(2800);
      return 2400;
    }

    // 5: Bouncing Musical Popcorn (giant notes & stars leaping from bottom)
    this._spawnMusicalPopcorn(w, h, 34);
    this._ensureRunning(2700);
    return 2400;
  }

  _spawnConfetti(w, h, count) {
    const origins = [
      { x: w * 0.2, y: h * 0.78 },
      { x: w * 0.5, y: h * 0.72 },
      { x: w * 0.8, y: h * 0.78 }
    ];
    for (let i = 0; i < count; i++) {
      const o = origins[i % origins.length];
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const speed = 340 + Math.random() * 420;
      const shapes = ['confetti', 'star', 'note'];
      this.particles.push({
        kind: shapes[i % shapes.length],
        x: o.x + (Math.random() - 0.5) * 60,
        y: o.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        gravity: 480,
        drag: 0.99,
        size: 11 + Math.random() * 11,
        color: PALETTE[i % PALETTE.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
        glyph: i % 2 === 0 ? '♪' : '♫',
        life: 0,
        maxLife: 1.8 + Math.random() * 0.8
      });
    }
  }

  _spawnBubbles(w, h, count) {
    for (let i = 0; i < count; i++) {
      const r = 24 + Math.random() * 24;
      this.particles.push({
        kind: 'bubble',
        interactive: true,
        x: 40 + Math.random() * Math.max(40, w - 80),
        y: h + r + Math.random() * 220,
        vx: (Math.random() - 0.5) * 45,
        vy: -(115 + Math.random() * 105),
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 2.2 + Math.random() * 2,
        size: r,
        color: PALETTE[i % PALETTE.length],
        life: 0,
        maxLife: 3.1 + Math.random() * 0.7
      });
    }
  }

  _spawnBalloons(w, h, count) {
    for (let i = 0; i < count; i++) {
      const r = 26 + Math.random() * 14;
      this.particles.push({
        kind: 'balloon',
        interactive: true,
        x: 44 + Math.random() * Math.max(40, w - 88),
        y: h + r * 2 + Math.random() * 240,
        vx: (Math.random() - 0.5) * 35,
        vy: -(130 + Math.random() * 95),
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 2.5 + Math.random() * 1.5,
        size: r,
        color: PALETTE[i % PALETTE.length],
        life: 0,
        maxLife: 3.2 + Math.random() * 0.6
      });
    }
  }

  _spawnFirework(cx, cy, delaySec) {
    const baseColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
      const speed = 120 + Math.random() * 210;
      this.particles.push({
        kind: i % 2 === 0 ? 'star' : 'dot',
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 165,
        drag: 0.96,
        size: 8 + Math.random() * 8,
        color: i % 3 === 0 ? '#FACC15' : baseColor,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 6,
        delay: delaySec,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.45
      });
    }
  }

  _spawnMusicalPopcorn(w, h, count) {
    const glyphs = ['♪', '♫', '★', '☀'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'note',
        x: 30 + Math.random() * Math.max(40, w - 60),
        y: h + 10 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 180,
        vy: -(520 + Math.random() * 340),
        gravity: 660,
        size: 26 + Math.random() * 18,
        color: PALETTE[i % PALETTE.length],
        rotation: (Math.random() - 0.5) * 0.6,
        vr: (Math.random() - 0.5) * 4,
        glyph: glyphs[i % glyphs.length],
        delay: Math.random() * 0.45,
        life: 0,
        maxLife: 2.0 + Math.random() * 0.6
      });
    }
  }

  _handleTap(e) {
    if (!this.particles.length) return;
    const x = e.clientX;
    const y = e.clientY;

    // Check interactive bubbles/balloons from top-most to bottom
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p.interactive) continue;
      const dx = x - p.x;
      const dy = y - p.y;
      const hitRadius = p.size * 1.45; // Generous 3-year-old hit radius!
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        this.particles.splice(i, 1);
        this.popCount += 1;
        playPop(this.popCount);
        this.burstAt(p.x, p.y, p.color, 12);
        break;
      }
    }
  }

  _ensureRunning(durationMs) {
    const now = performance.now();
    this.activeUntil = Math.max(this.activeUntil, now + durationMs);
    if (!this.rafId) {
      this.lastTs = now;
      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  clear() {
    this.particles = [];
    this.rockets = [];
    this.activeUntil = 0;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  destroy() {
    this.clear();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointerdown', this._onPointerDown);
  }

  _tick(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Update & draw rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.progress += dt / r.duration;
      if (r.progress >= 1) {
        this.rockets.splice(i, 1);
        continue;
      }
      const prevX = r.x;
      const prevY = r.y;
      const t = r.progress;
      const baseX = -60 + (r.targetX + 60) * t;
      const baseY = this.height * 0.72 + (r.targetY - this.height * 0.72) * t;
      r.x = baseX;
      r.y = baseY + Math.sin(t * Math.PI * r.wobbleFreq) * 28;
      const angle = Math.atan2(r.y - prevY, r.x - prevX);

      // Emit rainbow exhaust stars
      if (Math.random() < 0.85) {
        this.particles.push({
          kind: 'star',
          x: r.x - Math.cos(angle) * 24,
          y: r.y - Math.sin(angle) * 24,
          vx: -Math.cos(angle) * 70 + (Math.random() - 0.5) * 60,
          vy: -Math.sin(angle) * 70 + (Math.random() - 0.5) * 60,
          gravity: 80,
          size: 7 + Math.random() * 8,
          color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 6,
          life: 0,
          maxLife: 0.65
        });
      }

      this._drawRocket(ctx, r.x, r.y, angle);
    }

    // Update & draw particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.delay && p.delay > 0) {
        p.delay -= dt;
        continue;
      }

      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'bubble' || p.kind === 'balloon') {
        p.wobblePhase += p.wobbleSpeed * dt;
        p.x += (p.vx + Math.sin(p.wobblePhase) * 32) * dt;
        p.y += p.vy * dt;
      } else {
        if (p.drag) {
          p.vx *= Math.pow(p.drag, dt * 60);
          p.vy *= Math.pow(p.drag, dt * 60);
        }
        p.vy += (p.gravity || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.rotation !== undefined) {
          p.rotation += (p.vr || 0) * dt;
        }
      }

      const progress = p.life / p.maxLife;
      const alpha = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56, 3);
        } else {
          ctx.rect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
        }
        ctx.fill();
      } else if (p.kind === 'star') {
        this._drawStar(ctx, p.x, p.y, p.size, p.rotation, p.color);
      } else if (p.kind === 'dot') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'note') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.font = `900 ${Math.round(p.size)}px ui-rounded, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.strokeText(p.glyph || '♪', 0, 0);
        ctx.fillText(p.glyph || '♪', 0, 0);
      } else if (p.kind === 'bubble') {
        this._drawBubble(ctx, p.x, p.y, p.size, p.color);
      } else if (p.kind === 'balloon') {
        this._drawBalloon(ctx, p.x, p.y, p.size, p.color, p.wobblePhase);
      }

      ctx.restore();
    }

    if (this.particles.length > 0 || this.rockets.length > 0 || ts < this.activeUntil) {
      this.rafId = requestAnimationFrame(this._loop);
    } else {
      this.rafId = null;
      ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  _drawStar(ctx, x, y, radius, rotation, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = color;
    ctx.beginPath();
    const spikes = 5;
    const outerR = radius;
    const innerR = radius * 0.48;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBubble(ctx, x, y, r, tint) {
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1, tint + '88');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Cute glossy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawBalloon(ctx, x, y, r, color, phase) {
    // Wiggly string
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.15);
    ctx.quadraticCurveTo(x + Math.sin(phase) * 12, y + r * 1.8, x + Math.cos(phase) * 8, y + r * 2.4);
    ctx.stroke();

    // Balloon body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.92, r * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Knot
    ctx.beginPath();
    ctx.moveTo(x - 5, y + r * 1.12);
    ctx.lineTo(x + 5, y + r * 1.12);
    ctx.lineTo(x, y + r * 1.02);
    ctx.closePath();
    ctx.fill();

    // Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.36, r * 0.18, r * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Cute smiling face on the balloon!
    ctx.fillStyle = '#2B2118';
    ctx.beginPath();
    ctx.arc(x - r * 0.24, y - r * 0.05, 3, 0, Math.PI * 2);
    ctx.arc(x + r * 0.24, y - r * 0.05, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + r * 0.06, r * 0.24, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }

  _drawRocket(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Flame
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-24, -10);
    ctx.lineTo(-46 - Math.random() * 14, 0);
    ctx.lineTo(-24, 10);
    ctx.closePath();
    ctx.fill();

    // Fins
    ctx.fillStyle = '#F25C43';
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-28, -28);
    ctx.lineTo(-24, -10);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(-28, 28);
    ctx.lineTo(-24, 10);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(2, 0, 30, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nose cone
    ctx.fillStyle = '#F25C43';
    ctx.beginPath();
    ctx.moveTo(16, -14);
    ctx.quadraticCurveTo(38, 0, 16, 14);
    ctx.closePath();
    ctx.fill();

    // Window
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-2, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }
}

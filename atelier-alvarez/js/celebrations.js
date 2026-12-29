/**
 * L'Atelier des Sons — Calm, Joyful Montessori Celebration Canvas
 * Warm golden stars, gentle tappable soap bubbles, and soft pastel confetti
 * calibrated to celebrate effort without overstimulating a 3-year-old.
 */

import { playPop } from './speech.js';

const PALETTE = ['#D92D20', '#1D56C4', '#15803D', '#F59E0B', '#EC4899', '#0EA5E9'];

const REDUCED_MOTION = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class CelebrationStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rafId = null;
    this.lastTs = 0;
    this.activeUntil = 0;
    this.popCount = 0;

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

  burstAt(x, y, color = '#F59E0B', count = 14) {
    const n = REDUCED_MOTION() ? Math.min(5, count) : count;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      const spd = 110 + Math.random() * 190;
      this.particles.push({
        kind: i % 2 === 0 ? 'star' : 'dot',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        gravity: 310,
        size: 7 + Math.random() * 6,
        color: i % 3 === 0 ? '#FACC15' : color,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.25
      });
    }
    this._ensureRunning(950);
  }

  celebrate(styleIndex = 0) {
    const w = this.width;
    const h = this.height;
    if (REDUCED_MOTION()) {
      this.burstAt(w / 2, h / 2, '#F59E0B', 14);
      return 1500;
    }

    const mode = ((styleIndex % 3) + 3) % 3;
    if (mode === 0) {
      // Golden stars & colorful confetti
      const origins = [{ x: w * 0.25, y: h * 0.72 }, { x: w * 0.5, y: h * 0.68 }, { x: w * 0.75, y: h * 0.72 }];
      for (let i = 0; i < 48; i++) {
        const o = origins[i % origins.length];
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.3;
        const spd = 300 + Math.random() * 340;
        this.particles.push({
          kind: i % 2 === 0 ? 'star' : 'confetti',
          x: o.x + (Math.random() - 0.5) * 40,
          y: o.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 100,
          gravity: 420,
          size: 10 + Math.random() * 9,
          color: PALETTE[i % PALETTE.length],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 7,
          life: 0,
          maxLife: 1.65 + Math.random() * 0.6
        });
      }
      this._ensureRunning(2200);
      return 2000;
    }

    if (mode === 1) {
      // Interactive pastel bubbles (tap to pop!)
      for (let i = 0; i < 14; i++) {
        const r = 22 + Math.random() * 20;
        this.particles.push({
          kind: 'bubble',
          interactive: true,
          x: 40 + Math.random() * Math.max(40, w - 80),
          y: h + r + Math.random() * 180,
          vx: (Math.random() - 0.5) * 35,
          vy: -(110 + Math.random() * 95),
          phase: Math.random() * Math.PI * 2,
          size: r,
          color: PALETTE[i % PALETTE.length],
          life: 0,
          maxLife: 2.8 + Math.random() * 0.5
        });
      }
      this._ensureRunning(2800);
      return 2200;
    }

    // Gentle floating golden star shower
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        kind: 'star',
        x: 30 + Math.random() * Math.max(40, w - 60),
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 50,
        vy: 140 + Math.random() * 120,
        gravity: 40,
        size: 11 + Math.random() * 11,
        color: i % 2 === 0 ? '#F59E0B' : PALETTE[i % PALETTE.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 5,
        life: 0,
        maxLife: 2.0 + Math.random() * 0.5
      });
    }
    this._ensureRunning(2400);
    return 2000;
  }

  _handleTap(e) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p.interactive) continue;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      const r = p.size * 1.45;
      if (dx * dx + dy * dy <= r * r) {
        this.particles.splice(i, 1);
        this.popCount += 1;
        playPop(this.popCount);
        this.burstAt(p.x, p.y, p.color, 10);
        break;
      }
    }
  }

  _ensureRunning(ms) {
    const now = performance.now();
    this.activeUntil = Math.max(this.activeUntil, now + ms);
    if (!this.rafId) {
      this.lastTs = now;
      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  clear() {
    this.particles = [];
    this.activeUntil = 0;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  _tick(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'bubble') {
        p.phase += 2.6 * dt;
        p.x += (p.vx + Math.sin(p.phase) * 28) * dt;
        p.y += p.vy * dt;
      } else {
        p.vy += (p.gravity || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += (p.vr || 0) * dt;
      }

      const ratio = p.life / p.maxLife;
      const alpha = ratio > 0.72 ? Math.max(0, 1 - (ratio - 0.72) / 0.28) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.kind === 'star') {
        this._drawStar(ctx, p.x, p.y, p.size, p.rotation, p.color);
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
      } else if (p.kind === 'dot') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'bubble') {
        const g = ctx.createRadialGradient(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.1, p.x, p.y, p.size);
        g.addColorStop(0, 'rgba(255,255,255,0.85)');
        g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
        g.addColorStop(1, p.color + '77');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.particles.length > 0 || ts < this.activeUntil) {
      this.rafId = requestAnimationFrame(this._loop);
    } else {
      this.rafId = null;
      ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  _drawStar(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

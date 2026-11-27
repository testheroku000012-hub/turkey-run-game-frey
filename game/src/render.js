// Every pixel is drawn here, straight from the world state: the autumn farm
// in three stages, Gus the turkey, the chasing farmer, ovens, knives, corn
// and pie, plus the HUD and the title / pause / end screens. No images, no
// fonts fetched, only canvas paths and the system font.

import { ESCAPE_DISTANCE, FARMER, FIELD, LIVES, PALETTE, TURKEY } from './config.js';
import { PX_PER_METRE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = 'rgba(43, 24, 8, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize(cssWidth, cssHeight) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    const scale = Math.min(cssWidth / FIELD.width, cssHeight / FIELD.height);
    this.scale = scale * dpr;
    this.offsetX = (this.canvas.width - FIELD.width * this.scale) / 2;
    this.offsetY = (this.canvas.height - FIELD.height * this.scale) / 2;
  }

  draw(world, screen, ui) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#241608';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.offsetX, this.offsetY);
    this.drawBackdrop(world);
    if (screen === SCREEN_TITLE) {
      this.drawTitle(world, ui);
    } else {
      this.drawPlayfield(world);
      if (screen === SCREEN_PLAY) this.drawHud(world, ui);
      if (screen === SCREEN_PAUSE) this.drawPause(world, ui);
      if (screen === SCREEN_OVER) this.drawEnd(world, ui);
    }
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(230, 57, 70, ${Math.min(0.35, world.flash)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  drawBackdrop(world) {
    const ctx = this.ctx;
    const stage = world.stage();
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low autumn sun.
    ctx.fillStyle = stage.sun;
    ellipse(ctx, 1060, 130, 52, 52);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ellipse(ctx, 1060, 130, 78, 78);
    // Rolling hills and the barn silhouette, drifting with distance.
    const drift = (world.distance * 40) % 640;
    ctx.fillStyle = stage.hill;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = -640; x <= FIELD.width + 640; x += 80) {
      ctx.quadraticCurveTo(x + 40, FIELD.groundY - 110, x + 80, FIELD.groundY);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    this.drawBarn(980 - drift * 0.4, FIELD.groundY - 150, stage);
    this.drawBarn(220 - drift * 0.4 + 1280, FIELD.groundY - 150, stage);
    // Ground and grass tufts.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < FIELD.width; x += 64) {
      const offset = (x + (world.distance * 40) % 64) % FIELD.width;
      ctx.fillRect(offset, FIELD.groundY + 26, 34, 5);
    }
    if (world.stageIndex === 2) this.drawKitchenWall();
  }

  drawBarn(x, y, stage) {
    const ctx = this.ctx;
    ctx.fillStyle = stage.barn;
    ctx.fillRect(x, y + 50, 150, 100);
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 52);
    ctx.lineTo(x + 75, y - 6);
    ctx.lineTo(x + 160, y + 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x + 58, y + 92, 34, 58);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 58, y + 92, 34, 58);
  }

  drawKitchenWall() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(30, 18, 40, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, 240);
    // A round window with the night outside, top left.
    ctx.fillStyle = '#1b2a4a';
    ctx.beginPath();
    ctx.arc(150, 110, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9edf2';
    ctx.beginPath();
    ctx.arc(168, 92, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(150, 110, 62, 0, Math.PI * 2);
    ctx.stroke();
    // Shelves with pots hanging from them, top right.
    ctx.fillStyle = '#c9a86a';
    for (let x = 760; x < FIELD.width; x += 180) {
      ctx.fillRect(x, 60, 120, 14);
    }
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#8a5a2b';
    for (let x = 810; x < FIELD.width; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, 74);
      ctx.lineTo(x, 118);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, 140, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayfield(world) {
    this.drawPickups(world);
    this.drawObstacles(world);
    this.drawKnives(world);
    this.drawFarmer(world);
    this.drawTurkey(world);
    this.drawParticles(world);
    this.drawEscapeGate(world);
  }

  drawTurkey(world) {
    const ctx = this.ctx;
    const t = world.turkey;
    const sliding = t.sliding > 0;
    const blink = t.invulnerable > 0 && Math.floor(t.invulnerable * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const feetY = t.y;
    const bodyY = feetY - (sliding ? 22 : 38);
    const bob = t.y >= FIELD.groundY ? Math.sin(t.runPhase * 2.2) * 3 : 0;
    const legSwing = t.y >= FIELD.groundY ? Math.sin(t.runPhase * 2.2) * 10 : 8;
    // Tail feathers, fanned behind.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      const len = sliding ? 34 : 46;
      ctx.save();
      ctx.translate(TURKEY.x + 8, bodyY - 6 + bob);
      ctx.rotate(angle - Math.PI / 2 + 0.5);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ctx.beginPath();
      ctx.ellipse(0, -len / 2, 11, len / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#f4a261';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(TURKEY.x + 26, feetY - 12);
    ctx.lineTo(TURKEY.x + 26 + legSwing, feetY);
    ctx.moveTo(TURKEY.x + 40, feetY - 12);
    ctx.lineTo(TURKEY.x + 40 - legSwing, feetY);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, TURKEY.x + 32, bodyY + bob, sliding ? 36 : 30, sliding ? 18 : 26);
    // Wing, mid-flap.
    const flap = t.y >= FIELD.groundY ? Math.sin(t.runPhase * 2.2) * 0.35 : -0.5;
    ctx.save();
    ctx.translate(TURKEY.x + 30, bodyY + bob);
    ctx.rotate(flap);
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 18, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head, beak and wattle.
    const headX = TURKEY.x + 52;
    const headY = bodyY - (sliding ? 8 : 22) + bob;
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, headX, headY, 13, 12);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 2);
    ctx.lineTo(headX + 24, headY + 2);
    ctx.lineTo(headX + 10, headY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, headX + 8, headY + 10, 4, 7);
    ctx.fillStyle = '#22223b';
    ellipse(ctx, headX + 5, headY - 4, 2.4, 2.4);
    // A worried sweat drop while the farmer is close.
    if (world.gap < 110) {
      ctx.fillStyle = '#bde0fe';
      ctx.beginPath();
      ctx.arc(headX - 12, headY - 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFarmer(world) {
    const ctx = this.ctx;
    const x = world.farmerX();
    if (x + FARMER.width < -40) return;
    const run = world.time * 11;
    const legA = Math.sin(run) * 14;
    const legB = Math.sin(run + Math.PI) * 14;
    const armSwing = Math.sin(run) * 10;
    const feetY = FIELD.groundY;
    // Legs in overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 34, feetY - 52);
    ctx.lineTo(x + 34 + legA, feetY);
    ctx.moveTo(x + 52, feetY - 52);
    ctx.lineTo(x + 52 + legB, feetY);
    ctx.stroke();
    // Body: shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, x + 20, feetY - 96, 48, 48, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 24, feetY - 66, 40, 22);
    // Reaching arm, knife in hand.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 62, feetY - 88);
    ctx.lineTo(x + 84, feetY - 78 + armSwing);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 88, feetY - 76 + armSwing);
    ctx.rotate(-0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.fillRect(0, -4, 30, 8);
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-12, -5, 12, 10);
    ctx.restore();
    // Head with straw hat and angry moustache.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, x + 44, feetY - 108, 17, 16);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, x + 44, feetY - 120, 26, 7);
    ctx.fillRect(x + 30, feetY - 134, 28, 14);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(x + 34, feetY - 102, 20, 5);
    ctx.fillStyle = '#22223b';
    ellipse(ctx, x + 38, feetY - 112, 2.2, 2.2);
    ellipse(ctx, x + 50, feetY - 112, 2.2, 2.2);
    // Shout bubble when he is closing in.
    if (world.gap < 120) {
      ctx.fillStyle = '#fff7e6';
      roundRect(ctx, x + 66, feetY - 168, 92, 34, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 76, feetY - 136);
      ctx.lineTo(x + 84, feetY - 122);
      ctx.lineTo(x + 92, feetY - 136);
      ctx.closePath();
      ctx.fill();
      text(ctx, 'DINNER!', x + 112, feetY - 151, 17, '#b4432f');
    }
  }

  drawObstacles(world) {
    for (const o of world.obstacles) {
      if (o.kind === 'oven') this.drawOven(o);
      else if (o.kind === 'fence') this.drawFence(o);
      else if (o.kind === 'hay') this.drawHay(o);
      else if (o.kind === 'pumpkin') this.drawPumpkin(o);
      else this.drawGroundKnife(o);
    }
  }

  drawOven(o) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, o.x, o.y, o.width, o.height, 8);
    ctx.fill();
    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(o.x + 8, o.y + 8, o.width - 16, 10);
    // Glowing door with fire inside.
    ctx.fillStyle = PALETTE.ovenFire;
    roundRect(ctx, o.x + 16, o.y + 34, o.width - 32, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(o.x + 30, o.y + 80);
    ctx.quadraticCurveTo(o.x + 38, o.y + 52, o.x + 48, o.y + 78);
    ctx.quadraticCurveTo(o.x + 58, o.y + 54, o.x + 66, o.y + 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenDoor;
    ctx.fillRect(o.x + 16, o.y + 34, o.width - 32, 52);
    ctx.fillStyle = 'rgba(244, 132, 95, 0.85)';
    ctx.fillRect(o.x + 22, o.y + 40, o.width - 44, 8);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(o.x + o.width / 2, o.y + 66, 9, 0, Math.PI * 2);
    ctx.fill();
    // Chimney and knobs.
    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(o.x + 12, o.y - 22, 18, 24);
    ctx.fillStyle = '#dfe3ea';
    ellipse(ctx, o.x + 20, o.y + 20, 4, 4);
    ellipse(ctx, o.x + o.width - 20, o.y + 20, 4, 4);
    text(ctx, 'HOT!', o.x + o.width / 2, o.y + 104, 15, '#ffd166');
  }

  drawFence(o) {
    const ctx = this.ctx;
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, o.y + 8, o.width, 8);
    ctx.fillRect(o.x, o.y + 34, o.width, 8);
    ctx.fillRect(o.x + 4, o.y, 10, o.height);
    ctx.fillRect(o.x + o.width - 14, o.y, 10, o.height);
  }

  drawHay(o) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e9c46a';
    ellipse(ctx, o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2);
    ctx.fill();
    ctx.strokeStyle = '#b0893c';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + o.height / 2, 18 + Math.abs(i) * 8, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }

  drawPumpkin(o) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e07a2f';
    ellipse(ctx, o.x + o.width / 2, o.y + o.height / 2 + 6, o.width / 2, o.height / 2 - 4);
    ctx.fill();
    ctx.strokeStyle = '#b45a1b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(o.x + o.width / 2, o.y + 8);
    ctx.quadraticCurveTo(o.x + o.width / 2 - 8, o.y + o.height / 2, o.x + o.width / 2, o.y + o.height);
    ctx.stroke();
    ctx.fillStyle = '#5d8a4a';
    ctx.fillRect(o.x + o.width / 2 - 3, o.y - 4, 6, 12);
  }

  drawGroundKnife(o) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(-0.45);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(26, 0);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-22, -7, 22, 14);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, o.x + o.width / 2, FIELD.groundY + 4, 26, 5);
  }

  drawKnives(world) {
    const ctx = this.ctx;
    for (const k of world.knives) {
      ctx.save();
      ctx.translate(k.x + k.width / 2, k.y + k.height / 2);
      ctx.rotate(k.spin % (Math.PI * 2));
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(6, -7);
      ctx.lineTo(32, 0);
      ctx.lineTo(6, 7);
      ctx.lineTo(-8, 5);
      ctx.lineTo(-8, -5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-30, -6, 22, 12);
      ctx.restore();
    }
  }

  drawPickups(world) {
    const ctx = this.ctx;
    for (const p of world.pickups) {
      const bobY = p.y + Math.sin(p.bob) * 4;
      if (p.kind === 'corn') {
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.beginPath();
        ctx.moveTo(p.x - 14, bobY + 12);
        ctx.lineTo(p.x, bobY - 16);
        ctx.lineTo(p.x + 14, bobY + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.corn;
        ellipse(ctx, p.x, bobY, 11, 15);
        ctx.fillStyle = '#d9a62e';
        for (let i = -1; i <= 1; i += 1) ctx.fillRect(p.x + i * 6 - 1, bobY - 10, 2, 20);
      } else if (p.kind === 'pie') {
        ctx.fillStyle = '#f4d35e';
        ctx.beginPath();
        ctx.moveTo(p.x - 16, bobY + 10);
        ctx.lineTo(p.x + 16, bobY + 10);
        ctx.lineTo(p.x, bobY - 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.pie;
        ctx.beginPath();
        ctx.moveTo(p.x - 16, bobY + 10);
        ctx.lineTo(p.x + 16, bobY + 10);
        ctx.lineTo(p.x + 12, bobY + 16);
        ctx.lineTo(p.x - 12, bobY + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8a2f23';
        ellipse(ctx, p.x, bobY - 2, 3, 3);
        ellipse(ctx, p.x + 6, bobY - 6, 2.5, 2.5);
      } else {
        ctx.fillStyle = PALETTE.feather;
        ctx.beginPath();
        ctx.ellipse(p.x, bobY, 8, 16, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.ellipse(p.x - 2, bobY - 2, 4, 10, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawParticles(world) {
    const ctx = this.ctx;
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawEscapeGate(world) {
    const ctx = this.ctx;
    const remaining = ESCAPE_DISTANCE - world.distance;
    if (remaining > 120) return;
    const x = FIELD.width + 80 - remaining * PX_PER_METRE * 0.4;
    if (x > FIELD.width + 40 || x < -120) return;
    ctx.fillStyle = '#5d8a4a';
    ctx.fillRect(x, FIELD.groundY - 190, 16, 190);
    ctx.fillRect(x + 104, FIELD.groundY - 190, 16, 190);
    ctx.fillStyle = '#90be6d';
    ctx.beginPath();
    ctx.arc(x + 60, FIELD.groundY - 190, 60, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#2f6b2f';
    text(ctx, 'FOREST', x + 60, FIELD.groundY - 214, 18, '#e9f5db');
    ctx.fillStyle = 'rgba(144, 190, 109, 0.5)';
    ctx.fillRect(x + 16, FIELD.groundY - 190, 88, 190);
  }

  drawHud(world, ui) {
    const ctx = this.ctx;
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 14, 560, 64, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `SCORE ${world.score}`, 36, 46, 26, PALETTE.text, 'left');
    text(ctx, `${Math.floor(world.distance)} m / ${ESCAPE_DISTANCE} m`, 300, 46, 22, PALETTE.muted, 'left');
    // Hearts.
    for (let i = 0; i < LIVES; i += 1) {
      const x = 600 + i * 44;
      const filled = i < world.lives;
      ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(x + 14, 56);
      ctx.bezierCurveTo(x + 2, 44, x - 8, 36, x + 2, 28);
      ctx.bezierCurveTo(x + 8, 24, x + 14, 30, x + 14, 34);
      ctx.bezierCurveTo(x + 14, 30, x + 20, 24, x + 26, 28);
      ctx.bezierCurveTo(x + 36, 36, x + 26, 44, x + 14, 56);
      ctx.fill();
    }
    // Stage + speed, top right.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, FIELD.width - 316, 14, 300, 64, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    text(ctx, world.stage().name, FIELD.width - 166, 36, 20, PALETTE.text);
    text(ctx, `speed ${Math.round(world.speed / 10) / 10} m/s`, FIELD.width - 166, 60, 16, PALETTE.muted);
    // Farmer proximity bar, bottom left.
    const barW = 220;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, FIELD.height - 52, barW + 120, 38, 10);
    ctx.fill();
    text(ctx, 'FARMER', 30, FIELD.height - 33, 15, PALETTE.muted, 'left');
    const danger = 1 - world.gap / 210;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, 104, FIELD.height - 44, barW, 20, 8);
    ctx.fill();
    ctx.fillStyle = danger > 0.66 ? '#e63946' : danger > 0.33 ? '#f4a261' : '#90be6d';
    roundRect(ctx, 104, FIELD.height - 44, Math.max(8, barW * danger), 20, 8);
    ctx.fill();
    // Distance progress to the forest gate.
    const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, FIELD.height - 10, FIELD.width, 10);
    ctx.fillStyle = '#90be6d';
    ctx.fillRect(0, FIELD.height - 10, FIELD.width * progress, 10);
    // Best score.
    if (ui.best > 0) text(ctx, `BEST ${ui.best}`, FIELD.width - 24, FIELD.height - 33, 16, PALETTE.muted, 'right');
  }

  drawTitle(world, ui) {
    const ctx = this.ctx;
    // The turkey waits on the lawn while the farmer peeks from the barn.
    this.drawPlayfield(world);
    ctx.fillStyle = 'rgba(43, 24, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlinedText(ctx, 'GOBBLE RUN', FIELD.width / 2, 150, 96, '#ffd166');
    outlinedText(ctx, "Gus the Turkey's Great Escape", FIELD.width / 2, 224, 34, PALETTE.text);
    text(ctx, 'Thanksgiving is coming. The farmer is hungry. Run, Gus, run!', FIELD.width / 2, 272, 22, PALETTE.muted);
    // How to play card.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, FIELD.width / 2 - 390, 310, 780, 168, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'SPACE / CLICK — jump (twice for a double jump)', FIELD.width / 2, 344, 21, PALETTE.text);
    text(ctx, 'DOWN / S — slide under the flying carving knives', FIELD.width / 2, 380, 21, PALETTE.text);
    text(ctx, 'Jump the ovens, fences and hay — grab corn, pie and feathers', FIELD.width / 2, 416, 21, PALETTE.text);
    text(ctx, 'Reach the forest gate at 1000 m. Three stumbles and dinner is served.', FIELD.width / 2, 452, 21, PALETTE.text);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    outlinedText(ctx, 'PRESS SPACE OR CLICK TO START', FIELD.width / 2, 540, 30, '#ffd166');
    ctx.globalAlpha = 1;
    if (ui.best > 0) text(ctx, `Best escape so far: ${ui.best} points`, FIELD.width / 2, 590, 20, PALETTE.muted);
    text(ctx, 'P pause · M mute · R restart', FIELD.width / 2, 640, 17, PALETTE.muted);
  }

  drawPause(world, ui) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(43, 24, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlinedText(ctx, 'PAUSED', FIELD.width / 2, 300, 72, '#ffd166');
    text(ctx, 'Gus catches his breath… the farmer waits.', FIELD.width / 2, 370, 22, PALETTE.text);
    text(ctx, 'Press P or click to keep running', FIELD.width / 2, 420, 20, PALETTE.muted);
  }

  drawEnd(world, ui) {
    const ctx = this.ctx;
    const escaped = world.state === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(20, 60, 30, 0.55)' : 'rgba(60, 10, 10, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (escaped) {
      outlinedText(ctx, 'ESCAPED!', FIELD.width / 2, 170, 92, '#90be6d');
      text(ctx, 'Gus slips through the forest gate as the sun comes up.', FIELD.width / 2, 240, 24, PALETTE.text);
      text(ctx, 'The farmer is left holding an empty plate.', FIELD.width / 2, 276, 22, PALETTE.muted);
    } else {
      outlinedText(ctx, 'CAUGHT!', FIELD.width / 2, 170, 92, '#e63946');
      text(ctx, 'The farmer finally gets his Thanksgiving dinner…', FIELD.width / 2, 240, 24, PALETTE.text);
      text(ctx, '…almost. Gus is already planning next year.', FIELD.width / 2, 276, 22, PALETTE.muted);
    }
    // Stats card.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, FIELD.width / 2 - 300, 320, 600, 190, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `SCORE  ${world.score}`, FIELD.width / 2, 356, 30, PALETTE.text);
    text(ctx, `Distance  ${Math.floor(world.distance)} m  ·  Corn ${world.stats.corn}  ·  Pie ${world.stats.pies}  ·  Feathers ${world.stats.feathers}`, FIELD.width / 2, 402, 20, PALETTE.muted);
    text(ctx, `Dodged ${world.stats.dodged} obstacles  ·  Survived ${world.stats.thrown} thrown knives`, FIELD.width / 2, 436, 20, PALETTE.muted);
    const bestLine = world.score >= ui.best && world.score > 0 ? `NEW BEST!  ${world.score} points` : `Best  ${ui.best} points`;
    text(ctx, bestLine, FIELD.width / 2, 474, 22, '#ffd166');
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    outlinedText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 570, 28, '#ffd166');
    ctx.globalAlpha = 1;
  }
}

import type { ThirdAxisTheory, VideoVisualArchetype } from '../types/axis';
import { getTelemetryLabelForPhase } from './dyadValidation';
import { inferVideoArchetype, VIDEO_ARCHETYPE_META } from './videoArchetypes';

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface DrawContext {
  ctx: CanvasRenderingContext2D;
  tSec: number;
  durationSec: number;
  theory: ThirdAxisTheory;
  archetype: VideoVisualArchetype;
  W: number;
  H: number;
  cx: number;
  cy: number;
  act1: number;
  rupture: number;
  thirdLock: number;
  accent: string;
}

function drawBackdropAndStars(d: DrawContext) {
  const { ctx, W, H, cx, cy, tSec, archetype } = d;
  ctx.fillStyle = '#050811';
  ctx.fillRect(0, 0, W, H);

  const nebulaHue =
    archetype === 'thermal_wave'
      ? 'rgba(16, 54, 72, 0.36)'
      : archetype === 'signal_prism'
      ? 'rgba(42, 30, 78, 0.36)'
      : archetype === 'vector_shear'
      ? 'rgba(58, 28, 72, 0.34)'
      : 'rgba(26, 44, 84, 0.38)';

  const nebula = ctx.createRadialGradient(cx, cy, 20, cx, cy, 520);
  nebula.addColorStop(0, nebulaHue);
  nebula.addColorStop(0.6, 'rgba(10, 16, 32, 0.2)');
  nebula.addColorStop(1, 'rgba(5, 8, 17, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 65; i++) {
    const sx = ((Math.sin(i * 19.31) * 43758.5) % 1 + 1) % 1;
    const sy = ((Math.sin(i * 73.17) * 29183.1) % 1 + 1) % 1;
    const twinkle = 0.25 + 0.35 * Math.sin(tSec * 1.4 + i);
    ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx * W, sy * H, i % 3 === 0 ? 1.5 : 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScaleTicksAlongSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  unitScale: string[],
  progress: number,
  color: string
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  unitScale.forEach((tickLabel, idx) => {
    const frac = (idx + 1) / 4.4;
    if (progress >= frac) {
      const px = x0 + dx * frac;
      const py = y0 + dy * frac;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - nx * 7, py - ny * 7);
      ctx.lineTo(px + nx * 7, py + ny * 7);
      ctx.stroke();

      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
      ctx.fillText(tickLabel, px + 12, py + 4);
    }
  });
}

function drawThirdOptionLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  color: string,
  alpha: number,
  align: CanvasTextAlign = 'right'
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha));
  ctx.font = '700 40px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(label, x, y);
  ctx.restore();
}

/* 1. THERMAL WAVE (Hot/Cold, Fire/Ice, Bright/Dark) */
function renderThermalWave(d: DrawContext) {
  const { ctx, cx, cy, tSec, theory, act1, rupture, thirdLock, accent } = d;
  const span = 340;
  const leftX = cx - span * act1;
  const rightX = cx + span * act1;

  // Dual thermal spectrum baseline
  const grad = ctx.createLinearGradient(leftX, cy, rightX, cy);
  grad.addColorStop(0, 'rgba(248, 113, 113, 0.85)');
  grad.addColorStop(0.5, 'rgba(226, 232, 240, 0.35)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.85)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, cy);
  ctx.lineTo(rightX, cy);
  ctx.stroke();

  // Oscillating heat wave (left) & frost lattice wave (right)
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.7)';
  ctx.lineWidth = 2;
  for (let x = leftX; x <= cx; x += 6) {
    const u = (cx - x) / span;
    const amp = 26 * u * act1;
    const y = cy + Math.sin((x - tSec * 120) * 0.05) * amp;
    if (x === leftX) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.beginPath();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  for (let x = cx; x <= rightX; x += 6) {
    const u = (x - cx) / span;
    const amp = 18 * u * act1;
    const y = cy + Math.cos((x + tSec * 70) * 0.07) * amp;
    if (x === cx) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Poles
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(leftX, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FEE2E2';
  ctx.fillText(theory.optionA, leftX, cy - 34);

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(rightX, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E0F2FE';
  ctx.fillText(theory.optionB, rightX, cy - 34);

  if (tSec >= 3) {
    const tx = cx;
    const ty = cy + 215 * rupture;
    const waveColor = accent === '#E5B869' ? '#34D399' : accent;

    // Perpendicular standing Lissajous wave along vertical third axis
    ctx.strokeStyle = waveColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let y = cy; y <= ty; y += 4) {
      const u = (y - cy) / 215;
      const x = cx + Math.sin(u * Math.PI * 4 - tSec * 4) * 18 * u;
      if (y === cy) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    drawScaleTicksAlongSegment(ctx, cx, cy, cx, cy + 215, theory.unitScale, rupture, waveColor);

    if (tSec >= 7) {
      // Phase-torus orbital around Third Option
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(tSec * (k === 0 ? 0.8 : -0.6) + k * 0.8);
        ctx.strokeStyle = waveColor;
        ctx.globalAlpha = 0.45 * thirdLock;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (rupture > 0.65) {
      ctx.fillStyle = waveColor;
      ctx.beginPath();
      ctx.arc(tx, ty, 9 + 2 * Math.sin(tSec * 3.5), 0, Math.PI * 2);
      ctx.fill();
      drawThirdOptionLabel(
        ctx,
        tx - 28,
        ty + 10,
        theory.thirdOption,
        waveColor,
        tSec >= 7 ? 0.5 + 0.5 * thirdLock : rupture
      );
    }
  }
}

/* 2. SPATIAL COMPASS (Left/Right, Up/Down, North/South) */
function renderSpatialCompass(d: DrawContext) {
  const { ctx, cx, cy, tSec, theory, act1, rupture, thirdLock, accent } = d;
  const isVerticalPair = /^(up|down|top|bottom|high|low|north|south)$/i.test(theory.optionA);
  const span = isVerticalPair ? 175 : 335;

  // Compass rings
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  [95, 175, 255].forEach((r) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * (tSec >= 3 ? 1 - 0.42 * rupture : 1), 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  const ax = isVerticalPair ? cx : cx - span * act1;
  const ay = isVerticalPair ? cy - span * act1 : cy;
  const bx = isVerticalPair ? cx : cx + span * act1;
  const by = isVerticalPair ? cy + span * act1 : cy;

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(ax, ay, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(bx, by, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E0F2FE';
  ctx.fillText(theory.optionA, ax, isVerticalPair ? ay - 18 : ay - 26);
  ctx.fillStyle = '#FEE2E2';
  ctx.fillText(theory.optionB, bx, isVerticalPair ? by + 36 : by - 26);

  if (tSec >= 3) {
    // 3D isometric depth vector emerging diagonally/orthogonally out of plane
    const angle = isVerticalPair ? 0.22 : Math.PI * 0.36;
    const len = 225 * rupture;
    const tx = cx + Math.cos(angle) * len;
    const ty = cy + Math.sin(angle) * len;

    // Perspective receding grid rings along depth vector
    for (let k = 1; k <= 4; k++) {
      const f = k / 4;
      if (rupture >= f * 0.8) {
        const rx = cx + Math.cos(angle) * (225 * f);
        const ry = cy + Math.sin(angle) * (225 * f);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(tSec * 2 + k);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 28 + k * 14, 14 + k * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    drawScaleTicksAlongSegment(
      ctx,
      cx,
      cy,
      cx + Math.cos(angle) * 225,
      cy + Math.sin(angle) * 225,
      theory.unitScale,
      rupture,
      accent
    );

    if (rupture > 0.6) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(tx, ty, 9 + 2 * thirdLock, 0, Math.PI * 2);
      ctx.fill();
      drawThirdOptionLabel(
        ctx,
        tx + 24,
        ty + 12,
        theory.thirdOption,
        accent,
        tSec >= 7 ? 0.5 + 0.5 * thirdLock : rupture,
        'left'
      );
    }
  }
}

/* 3. BIOLOGICAL ORBIT (Death/Alive, Awake/Asleep, Seed/Bloom) */
function renderBiologicalOrbit(d: DrawContext) {
  const { ctx, cx, cy, tSec, theory, act1, rupture, thirdLock, accent } = d;
  const sep = 260 * act1;
  const leftX = cx - sep;
  const rightX = cx + sep;

  // Left & Right Biospheres
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(leftX, cy, 46, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.beginPath();
  ctx.arc(rightX, cy, 46 + 4 * Math.sin(tSec * 4), 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(leftX + 46, cy);
  ctx.lineTo(rightX - 46, cy);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(theory.optionA, leftX, cy - 64);
  ctx.fillStyle = '#E0F2FE';
  ctx.fillText(theory.optionB, rightX, cy - 64);

  if (tSec >= 3) {
    const ty = cy + 205 * rupture;
    const bioColor = accent === '#E5B869' ? '#A78BFA' : accent;

    // Helical bridge descending along third axis
    for (let strand = -1; strand <= 1; strand += 2) {
      ctx.beginPath();
      ctx.strokeStyle = strand === 1 ? bioColor : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      for (let y = cy; y <= ty; y += 5) {
        const u = (y - cy) / 205;
        const x = cx + Math.sin(u * Math.PI * 3.5 + tSec * 2.5) * 22 * strand * u;
        if (y === cy) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    drawScaleTicksAlongSegment(ctx, cx, cy, cx, cy + 205, theory.unitScale, rupture, bioColor);

    if (tSec >= 7) {
      // Trefoil orbital halo around Third Option
      ctx.save();
      ctx.translate(cx, ty);
      ctx.strokeStyle = bioColor;
      ctx.globalAlpha = 0.55 * thirdLock;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.08) {
        const r = 34 + 14 * Math.cos(3 * a + tSec * 2);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.65;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (rupture > 0.6) {
      ctx.fillStyle = bioColor;
      ctx.beginPath();
      ctx.arc(cx, ty, 9, 0, Math.PI * 2);
      ctx.fill();
      drawThirdOptionLabel(
        ctx,
        cx - 28,
        ty + 10,
        theory.thirdOption,
        bioColor,
        tSec >= 7 ? 0.5 + 0.5 * thirdLock : rupture
      );
    }
  }
}

/* 4. SIGNAL PRISM (Accept/Decline, Yes/No, True/False) */
function renderSignalPrism(d: DrawContext) {
  const { ctx, cx, cy, tSec, theory, act1, rupture, thirdLock, accent } = d;
  const leftX = cx - 280 * act1;
  const leftY = cy + 30;
  const rightX = cx + 280 * act1;
  const rightY = cy + 30;
  const originY = cy - 60;

  // Incoming carrier beam from top
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, originY - 120 * act1);
  ctx.lineTo(cx, originY);
  ctx.stroke();

  // Binary splitter branches
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, originY);
  ctx.lineTo(leftX, leftY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 113, 113, 0.6)';
  ctx.beginPath();
  ctx.moveTo(cx, originY);
  ctx.lineTo(rightX, rightY);
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(leftX, leftY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D1FAE5';
  ctx.fillText(theory.optionA, leftX, leftY - 22);

  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(rightX, rightY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEE2E2';
  ctx.fillText(theory.optionB, rightX, rightY - 22);

  if (tSec >= 3) {
    // Crystalline triangular prism at origin
    const prismSize = 26 * rupture;
    ctx.strokeStyle = accent;
    ctx.fillStyle = 'rgba(229, 184, 105, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, originY - prismSize);
    ctx.lineTo(cx - prismSize, originY + prismSize * 0.75);
    ctx.lineTo(cx + prismSize, originY + prismSize * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Orthogonal refracted 135° beam
    const tx = cx + 170 * rupture;
    const ty = originY + 235 * rupture;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, originY + 12);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Animated signal pulse packets traveling into the third prism receiver
    if (tSec >= 4.5) {
      for (let p = 0; p < 3; p++) {
        const phase = ((tSec * 0.9 + p * 0.33) % 1);
        const px = cx + (tx - cx) * phase;
        const py = originY + 12 + (ty - (originY + 12)) * phase;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawScaleTicksAlongSegment(
      ctx,
      cx,
      originY + 12,
      cx + 170,
      originY + 235,
      theory.unitScale,
      rupture,
      accent
    );

    if (rupture > 0.6) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(tx, ty, 10, 0, Math.PI * 2);
      ctx.fill();
      drawThirdOptionLabel(
        ctx,
        tx - 24,
        ty + 10,
        theory.thirdOption,
        accent,
        tSec >= 7 ? 0.5 + 0.5 * thirdLock : rupture
      );
    }
  }
}

/* 5. VECTOR SHEAR (Increase/Decrease, Buy/Sell, Push/Pull) */
function renderVectorShear(d: DrawContext) {
  const { ctx, cx, cy, tSec, theory, act1, rupture, thirdLock, accent } = d;
  const barXLeft = cx - 220 * act1;
  const barXRight = cx + 220 * act1;
  const barH = 120 * act1;

  // Equilibrium line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 340, cy);
  ctx.lineTo(cx + 340, cy);
  ctx.stroke();

  // Upward Vector A
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(barXLeft, cy);
  ctx.lineTo(barXLeft, cy - barH);
  ctx.stroke();
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.moveTo(barXLeft, cy - barH - 14);
  ctx.lineTo(barXLeft - 10, cy - barH + 4);
  ctx.lineTo(barXLeft + 10, cy - barH + 4);
  ctx.closePath();
  ctx.fill();

  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D1FAE5';
  ctx.fillText(theory.optionA, barXLeft, cy + 36);

  // Downward Vector B
  ctx.strokeStyle = '#F87171';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(barXRight, cy);
  ctx.lineTo(barXRight, cy + barH);
  ctx.stroke();
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.moveTo(barXRight, cy + barH + 14);
  ctx.lineTo(barXRight - 10, cy + barH - 4);
  ctx.lineTo(barXRight + 10, cy + barH - 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FEE2E2';
  ctx.fillText(theory.optionB, barXRight, cy - 26);

  if (tSec >= 3) {
    // Non-Euclidean sideways topological shear bolt
    const shearColor = accent === '#E5B869' ? '#A78BFA' : accent;
    const pts: Array<[number, number]> = [
      [cx, cy],
      [cx + 42 * rupture, cy + 52 * rupture],
      [cx - 24 * rupture, cy + 108 * rupture],
      [cx + 68 * rupture, cy + 165 * rupture],
      [cx + 12 * rupture, cy + 218 * rupture],
    ];

    ctx.strokeStyle = shearColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    const endPt = pts[pts.length - 1];
    drawScaleTicksAlongSegment(
      ctx,
      cx,
      cy,
      cx + 12,
      cy + 218,
      theory.unitScale,
      rupture,
      shearColor
    );

    if (rupture > 0.65) {
      ctx.fillStyle = shearColor;
      ctx.beginPath();
      ctx.arc(endPt[0], endPt[1], 10 + 2 * thirdLock, 0, Math.PI * 2);
      ctx.fill();

      drawThirdOptionLabel(
        ctx,
        endPt[0] - 26,
        endPt[1] + 10,
        theory.thirdOption,
        shearColor,
        tSec >= 7 ? 0.5 + 0.5 * thirdLock : rupture
      );
    }
  }
}

/* 6. COSMIC LATTICE (Physical Objects / Abstract Nouns like Chair/Table, Apple/Orange) */
function drawWirePolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rot: number,
  color: string
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function renderCosmicLattice(d: DrawContext) {
  const { ctx, cx, cy, tSec, theory, act1, rupture, thirdLock, accent } = d;
  const leftX = cx - 280 * act1;
  const rightX = cx + 280 * act1;

  // Celestial balance beam
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(leftX, cy);
  ctx.lineTo(rightX, cy);
  ctx.stroke();

  // Polyhedral object projections on A and B
  drawWirePolygon(ctx, leftX, cy, 34 * act1, 4, tSec * 0.6, '#38BDF8');
  drawWirePolygon(ctx, rightX, cy, 34 * act1, 6, -tSec * 0.5, '#F87171');

  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E0F2FE';
  ctx.fillText(theory.optionA, leftX, cy - 52);
  ctx.fillStyle = '#FEE2E2';
  ctx.fillText(theory.optionB, rightX, cy - 52);

  if (tSec >= 3) {
    const ty = cy + 205 * rupture;

    // Triangular manifold edges connecting A, B, and Third Option
    ctx.strokeStyle = 'rgba(229, 184, 105, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(leftX, cy);
    ctx.lineTo(cx, ty);
    ctx.lineTo(rightX, cy);
    ctx.stroke();

    // Orthogonal shaft
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, ty);
    ctx.stroke();

    drawScaleTicksAlongSegment(ctx, cx, cy, cx, cy + 205, theory.unitScale, rupture, accent);

    if (rupture > 0.6) {
      drawWirePolygon(ctx, cx, ty, 30 * Math.max(0.4, thirdLock), 3, tSec * 0.9, accent);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, ty, 7, 0, Math.PI * 2);
      ctx.fill();

      drawThirdOptionLabel(
        ctx,
        cx - 42,
        ty + 10,
        theory.thirdOption,
        accent,
        tSec >= 7 ? 0.5 + 0.5 * thirdLock : rupture
      );
    }
  }
}

export function renderDocumentaryFrame(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  durationSec: number,
  theory: ThirdAxisTheory
) {
  const W = 1280;
  const H = 720;
  const cx = W / 2;
  const cy = H * 0.42;

  const archetype = inferVideoArchetype(
    theory.optionA,
    theory.optionB,
    theory.visualArchetype
  );

  const d: DrawContext = {
    ctx,
    tSec,
    durationSec,
    theory,
    archetype,
    W,
    H,
    cx,
    cy,
    act1: easeOutCubic(tSec / 1.4),
    rupture: easeOutCubic((tSec - 3) / 2.2),
    thirdLock: easeOutCubic((tSec - 7) / 1.8),
    accent: theory.accentHex || '#E5B869',
  };

  drawBackdropAndStars(d);

  switch (archetype) {
    case 'thermal_wave':
      renderThermalWave(d);
      break;
    case 'spatial_compass':
      renderSpatialCompass(d);
      break;
    case 'biological_orbit':
      renderBiologicalOrbit(d);
      break;
    case 'signal_prism':
      renderSignalPrism(d);
      break;
    case 'vector_shear':
      renderVectorShear(d);
      break;
    case 'cosmic_lattice':
    default:
      renderCosmicLattice(d);
      break;
  }

  // Broadcast Top Telemetry Bar
  const phase = getTelemetryLabelForPhase(tSec, durationSec);
  const activeScene =
    theory.videoStoryboard.scenes.find((s) => s.phase === phase) ||
    theory.videoStoryboard.scenes[0];
  const meta = VIDEO_ARCHETYPE_META[archetype];

  ctx.fillStyle = 'rgba(10, 15, 29, 0.84)';
  ctx.fillRect(36, 28, W - 72, 48);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 28, W - 72, 48);

  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = d.accent;
  ctx.fillText(
    `${meta.label.toUpperCase()}  ·  ${activeScene.telemetry.toUpperCase()}`,
    56,
    57
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    `${theory.videoStoryboard.title}  ·  ${tSec.toFixed(1)}s / ${durationSec.toFixed(1)}s`,
    W - 56,
    57
  );

  // Broadcast Bottom Caption Scrim
  const scrim = ctx.createLinearGradient(0, H - 150, 0, H);
  scrim.addColorStop(0, 'rgba(5, 8, 17, 0)');
  scrim.addColorStop(0.45, 'rgba(5, 8, 17, 0.85)');
  scrim.addColorStop(1, 'rgba(5, 8, 17, 0.96)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, H - 150, W, 150);

  ctx.textAlign = 'center';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(activeScene.headline, cx, H - 96);

  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  const lines = wrapLines(ctx, activeScene.narration, W - 180);
  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, cx, H - 62 + idx * 28);
  });
}

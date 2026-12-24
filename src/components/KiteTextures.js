import * as THREE from 'three';

const textureCache = new Map();

export const KITE_PALETTES = [
  {
    id: 'reference-hero',
    name: 'Festival Sunrise Patang',
    primary: '#f97316',
    secondary: '#facc15',
    accent: '#dc2626',
    bottomLeft: '#7e22ce',
    trim: '#fff7ed',
    tailColor: '#dc2626',
    ribbonColors: ['#ef4444', '#facc15', '#38bdf8', '#a855f7', '#fb923c'],
    pattern: 'quad-classic',
  },
  {
    id: 'bandhani-saffron',
    name: 'Bandhani Saffron',
    primary: '#f97316',
    secondary: '#facc15',
    accent: '#be123c',
    trim: '#fff7ed',
    tailColor: '#f59e0b',
    ribbonColors: ['#ef4444', '#facc15', '#f97316', '#fde047'],
    pattern: 'bandhani',
  },
  {
    id: 'royal-peacock',
    name: 'Royal Peacock',
    primary: '#0284c7',
    secondary: '#10b981',
    accent: '#facc15',
    trim: '#f0f9ff',
    tailColor: '#f59e0b',
    ribbonColors: ['#facc15', '#10b981', '#38bdf8', '#f97316'],
    pattern: 'quad-peacock',
  },
  {
    id: 'violet-gold',
    name: 'Violet Marigold',
    primary: '#9333ea',
    secondary: '#facc15',
    accent: '#f97316',
    trim: '#fffbeb',
    tailColor: '#9333ea',
    ribbonColors: ['#fbbf24', '#c084fc', '#f97316', '#ef4444'],
    pattern: 'quad-classic',
    bottomLeft: '#e11d48',
  },
  {
    id: 'marigold-sunset',
    name: 'Marigold Sunset',
    primary: '#ea580c',
    secondary: '#fde047',
    accent: '#be123c',
    trim: '#fef3c7',
    tailColor: '#dc2626',
    ribbonColors: ['#fde047', '#dc2626', '#fb923c', '#a855f7'],
    pattern: 'rangoli',
  },
  {
    id: 'emerald-amber',
    name: 'Emerald Harvest',
    primary: '#16a34a',
    secondary: '#facc15',
    accent: '#f97316',
    trim: '#ecfdf5',
    tailColor: '#16a34a',
    ribbonColors: ['#facc15', '#f97316', '#4ade80', '#ef4444'],
    pattern: 'quad-peacock',
  },
  {
    id: 'jaipur-rose',
    name: 'Jaipur Rose',
    primary: '#e11d48',
    secondary: '#fbbf24',
    accent: '#7e22ce',
    trim: '#fff1f2',
    tailColor: '#f43f5e',
    ribbonColors: ['#fde047', '#e11d48', '#fb923c', '#a855f7'],
    pattern: 'chevron',
  },
  {
    id: 'sky-tricolor',
    name: 'Sky Horizon',
    primary: '#0ea5e9',
    secondary: '#f97316',
    accent: '#fef08a',
    trim: '#ffffff',
    tailColor: '#f97316',
    ribbonColors: ['#f97316', '#fef08a', '#38bdf8', '#e11d48'],
    pattern: 'diamond',
  },
];

function drawPaperGrain(ctx, size) {
  ctx.save();
  ctx.globalAlpha = 0.055;
  for (let i = 0; i < 1900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#451a03';
    ctx.fillRect(x, y, 2, 1.5);
  }
  ctx.restore();
}

function drawQuadClassic(ctx, size, palette) {
  // Exact iconic 4-quadrant diamond patang color-blocking (red / orange / gold / violet)
  const cx = size / 2;
  const cy = size / 2;

  // Top-left panel (crimson)
  ctx.fillStyle = palette.accent || '#dc2626';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  // Top-right panel (fiery orange)
  ctx.fillStyle = palette.primary || '#f97316';
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(size, size);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  // Bottom-right panel (bright golden yellow)
  ctx.fillStyle = palette.secondary || '#facc15';
  ctx.beginPath();
  ctx.moveTo(size, size);
  ctx.lineTo(0, size);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  // Bottom-left panel (royal purple)
  ctx.fillStyle = palette.bottomLeft || '#7e22ce';
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();

  // Sunlit glossy highlights inside each quadrant for photorealistic paper sheen
  const sheen = ctx.createRadialGradient(cx * 0.85, cy * 0.65, 16, cx, cy, size * 0.72);
  sheen.addColorStop(0, 'rgba(255, 250, 220, 0.36)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(1, 'rgba(30, 10, 40, 0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  // Crisp gold seam lines separating quadrants
  ctx.strokeStyle = 'rgba(255, 247, 237, 0.82)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, size);
  ctx.moveTo(size, 0);
  ctx.lineTo(0, size);
  ctx.stroke();

  // Inner concentric gold accent line
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, size - 96, size - 96);
}

function drawMandala(ctx, cx, cy, outerR, colors) {
  ctx.save();
  ctx.translate(cx, cy);
  const petals = 12;
  for (let ring = 0; ring < 3; ring++) {
    const r = outerR * (1 - ring * 0.28);
    ctx.fillStyle = colors[ring % colors.length];
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 3;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + ring * 0.26;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.32, -r * 0.62, 0, -r);
      ctx.quadraticCurveTo(-r * 0.32, -r * 0.62, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
  ctx.restore();
}

function drawBandhaniDots(ctx, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  const step = 48;
  for (let y = step; y < size; y += step) {
    for (let x = step; x < size; x += step) {
      const offsetX = (Math.floor(y / step) % 2) * (step / 2);
      ctx.beginPath();
      ctx.arc(x + offsetX, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + offsetX, y, 11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function getKiteTexture(paletteId) {
  if (textureCache.has(paletteId)) return textureCache.get(paletteId);

  const palette = KITE_PALETTES.find((p) => p.id === paletteId) || KITE_PALETTES[0];
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;

  if (palette.pattern === 'quad-classic' || palette.pattern === 'quad-peacock') {
    drawQuadClassic(ctx, size, palette);
    if (palette.pattern === 'quad-peacock') {
      drawMandala(ctx, cx, cy, 88, ['#fef08a', palette.accent, palette.trim]);
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, palette.primary);
    grad.addColorStop(0.55, palette.secondary);
    grad.addColorStop(1, palette.primary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cx, cy);
    ctx.lineTo(0, size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    switch (palette.pattern) {
      case 'bandhani':
        drawBandhaniDots(ctx, size, palette.trim);
        drawMandala(ctx, cx, cy, 122, [palette.accent, palette.secondary, palette.trim]);
        break;
      case 'rangoli':
        drawMandala(ctx, cx, cy, 145, [palette.trim, palette.accent, palette.secondary]);
        drawBandhaniDots(ctx, size, 'rgba(255,253,247,0.68)');
        break;
      case 'chevron':
        for (let i = -size; i < size * 2; i += 52) {
          ctx.strokeStyle = i % 104 === 0 ? palette.accent : palette.trim;
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(cx, i - 90);
          ctx.lineTo(size, i);
          ctx.stroke();
        }
        drawMandala(ctx, cx, cy, 94, [palette.trim, palette.primary, palette.accent]);
        break;
      case 'diamond':
      default:
        ctx.strokeStyle = palette.trim;
        ctx.lineWidth = 8;
        for (let r = 60; r <= 230; r += 44) {
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.stroke();
        }
        drawMandala(ctx, cx, cy, 90, [palette.accent, palette.secondary, palette.trim]);
        break;
    }
  }

  // Crisp luminous outer rim
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  drawPaperGrain(ctx, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  textureCache.set(paletteId, texture);
  return texture;
}

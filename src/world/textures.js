import * as THREE from 'three';
import { mulberry32 } from './terrain.js';

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (Canopy Leaves, Oak/Birch Bark, Forest Floor, Ferns)
// ---------------------------------------------------------------------------
export function createLeafClusterTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const localRand = mulberry32(9012);
  ctx.strokeStyle = '#3f3424';
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + (localRand() - 0.5) * 0.45;
    const len = 105 + localRand() * 90;
    ctx.lineWidth = 4 + localRand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(size / 2, size / 2);
    ctx.quadraticCurveTo(
      size / 2 + Math.cos(angle + 0.25) * len * 0.55,
      size / 2 + Math.sin(angle + 0.25) * len * 0.55,
      size / 2 + Math.cos(angle) * len,
      size / 2 + Math.sin(angle) * len
    );
    ctx.stroke();
  }

  const leafCount = 34;
  for (let i = 0; i < leafCount; i++) {
    const ring = i < 10 ? 0.35 : 0.72;
    const angle = (i / leafCount) * Math.PI * 2 * 2.4 + (localRand() - 0.5) * 0.6;
    const dist = (0.14 + localRand() * 0.68) * (size * 0.43) * ring + localRand() * 46;
    const cx = size / 2 + Math.cos(angle) * dist;
    const cy = size / 2 + Math.sin(angle) * dist;
    if (cx < 44 || cx > size - 44 || cy < 44 || cy > size - 44) continue;

    const leafLen = 38 + localRand() * 34;
    const leafWid = 15 + localRand() * 14;
    const rot = angle + (localRand() - 0.5) * 1.1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    const shade = 0.75 + localRand() * 0.25;
    const grad = ctx.createLinearGradient(-leafLen * 0.5, 0, leafLen * 0.5, 0);
    grad.addColorStop(0, `rgb(${Math.round(145 * shade)}, ${Math.round(192 * shade)}, ${Math.round(98 * shade)})`);
    grad.addColorStop(0.65, `rgb(${Math.round(182 * shade)}, ${Math.round(224 * shade)}, ${Math.round(118 * shade)})`);
    grad.addColorStop(1, `rgb(${Math.round(218 * shade)}, ${Math.round(242 * shade)}, ${Math.round(140 * shade)})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-leafLen * 0.52, 0);
    ctx.bezierCurveTo(-leafLen * 0.22, -leafWid, leafLen * 0.22, -leafWid * 0.82, leafLen * 0.54, 0);
    ctx.bezierCurveTo(leafLen * 0.22, leafWid * 0.82, -leafLen * 0.22, leafWid, -leafLen * 0.52, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(240, 252, 185, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-leafLen * 0.46, 0);
    ctx.lineTo(leafLen * 0.44, 0);
    ctx.stroke();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBarkTextures() {
  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#b4a99d';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#747474';
  bCtx.fillRect(0, 0, w, h);

  const localRand = mulberry32(3104);
  for (let i = 0; i < 340; i++) {
    const x = localRand() * w;
    const y = localRand() * h;
    const bw = 2 + localRand() * 9;
    const bh = 32 + localRand() * 135;
    const dark = localRand() > 0.44;
    cCtx.fillStyle = dark
      ? `rgba(${96 + Math.floor(localRand() * 32)}, ${88 + Math.floor(localRand() * 26)}, ${80 + Math.floor(localRand() * 22)}, 0.52)`
      : `rgba(${210 + Math.floor(localRand() * 32)}, ${202 + Math.floor(localRand() * 28)}, ${190 + Math.floor(localRand() * 24)}, 0.36)`;
    cCtx.fillRect(x, y, bw, bh);
    bCtx.fillStyle = dark ? 'rgba(26,26,26,0.55)' : 'rgba(218,218,218,0.45)';
    bCtx.fillRect(x, y, bw, bh);
  }

  for (let i = 0; i < 95; i++) {
    const x = localRand() * w;
    const y = localRand() * h;
    const bw = 10 + localRand() * 28;
    const bh = 1.5 + localRand() * 2.5;
    cCtx.fillStyle = 'rgba(72, 66, 60, 0.34)';
    cCtx.fillRect(x, y, bw, bh);
    bCtx.fillStyle = 'rgba(42, 42, 42, 0.38)';
    bCtx.fillRect(x, y, bw, bh);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 4);
  return { map, bumpMap };
}

// Authentic papery ivory-white Silver Birch bark with dark horizontal lenticels & craggy root base
export function createBirchBarkTextures() {
  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#ece9e0';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, w, h);

  const localRand = mulberry32(6198);

  for (let i = 0; i < 65; i++) {
    const y = localRand() * h;
    const bh = 6 + localRand() * 20;
    const warm = localRand() > 0.5;
    cCtx.fillStyle = warm ? 'rgba(218, 210, 194, 0.45)' : 'rgba(246, 244, 238, 0.52)';
    cCtx.fillRect(0, y, w, bh);
  }

  for (let i = 0; i < 230; i++) {
    const x = localRand() * w;
    const y = localRand() * h;
    const bw = 12 + localRand() * 44;
    const bh = 1.6 + localRand() * 3.2;
    cCtx.fillStyle = `rgba(38, 35, 32, ${0.48 + localRand() * 0.42})`;
    cCtx.fillRect(x, y, bw, bh);
    bCtx.fillStyle = 'rgba(36, 36, 36, 0.65)';
    bCtx.fillRect(x, y, bw, bh + 1);
  }

  for (let i = 0; i < 18; i++) {
    const x = localRand() * w;
    const y = localRand() * h;
    const rx = 8 + localRand() * 14;
    const ry = 4 + localRand() * 9;
    cCtx.fillStyle = 'rgba(34, 31, 28, 0.78)';
    cCtx.beginPath();
    cCtx.ellipse(x, y, rx, ry, (localRand() - 0.5) * 0.25, 0, Math.PI * 2);
    cCtx.fill();
    bCtx.fillStyle = 'rgba(18, 18, 18, 0.8)';
    bCtx.beginPath();
    bCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 5);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 5);
  return { map, bumpMap };
}

export function createGroundTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#c8ceb8';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const localRand = mulberry32(7731);
  for (let i = 0; i < 4200; i++) {
    const x = localRand() * size;
    const y = localRand() * size;
    const r = 1.2 + localRand() * 5.2;
    const v = 170 + Math.floor(localRand() * 75);
    cCtx.fillStyle = `rgba(${v - 12}, ${v}, ${v - 24}, 0.24)`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = 70 + Math.floor(localRand() * 120);
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  for (let i = 0; i < 520; i++) {
    const x = localRand() * size;
    const y = localRand() * size;
    const rot = localRand() * Math.PI * 2;
    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate(rot);
    cCtx.fillStyle = localRand() > 0.5 ? 'rgba(185, 148, 92, 0.35)' : 'rgba(148, 120, 74, 0.32)';
    cCtx.beginPath();
    cCtx.ellipse(0, 0, 3.6, 1.5, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  return { map, bumpMap };
}

export function createFernTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#5a7e36';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w / 2, h - 10);
  ctx.lineTo(w / 2, 16);
  ctx.stroke();

  const pairs = 22;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = h - 38 - t * (h - 68);
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.14) * (w * 0.44);
    const leafletH = 9 + (1 - t) * 8;

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(w / 2, y);
      ctx.rotate(side * (-0.34 - t * 0.15));
      const g = ctx.createLinearGradient(0, 0, side * span, 0);
      g.addColorStop(0, '#4d7c2d');
      g.addColorStop(0.7, '#72a83c');
      g.addColorStop(1, '#98c954');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * span * 0.55, -leafletH, side * span, -2);
      ctx.quadraticCurveTo(side * span * 0.5, leafletH * 0.85, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

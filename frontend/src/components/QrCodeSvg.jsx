import { useMemo } from 'react';

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildQrModules(value = 'lp.sh/launch-26') {
  const size = 21;
  const grid = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0, c0) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, 14);
  placeFinder(14, 0);

  let seed = hashString(value);
  const nextBit = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 24) % 2 === 0;
  };

  const isReserved = (r, c) =>
    (r < 8 && c < 8) || (r < 8 && c >= 13) || (r >= 13 && c < 8);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (isReserved(r, c)) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
      } else {
        grid[r][c] = nextBit();
      }
    }
  }
  return grid;
}

export function downloadQrPng(value, filename = 'linkpulse-qr.png') {
  const grid = buildQrModules(value);
  const scale = 16;
  const padding = 2;
  const total = (grid.length + padding * 2) * scale;
  const canvas = document.createElement('canvas');
  canvas.width = total;
  canvas.height = total;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, total, total);
  ctx.fillStyle = '#0A0A0A';

  grid.forEach((row, r) => {
    row.forEach((on, c) => {
      if (on) {
        ctx.fillRect((c + padding) * scale, (r + padding) * scale, scale, scale);
      }
    });
  });

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

export function QrCodeSvg({ value = 'lp.sh/launch-26', className = 'w-48 h-48' }) {
  const pathData = useMemo(() => {
    const grid = buildQrModules(value);
    const parts = [];
    grid.forEach((row, r) => {
      row.forEach((on, c) => {
        if (on) parts.push(`M${c} ${r}h1v1h-1z`);
      });
    });
    return parts.join(' ');
  }, [value]);

  return (
    <svg
      viewBox="0 0 21 21"
      className={className}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${value}`}
    >
      <rect width="21" height="21" fill="#FFFFFF" />
      <path d={pathData} fill="#0A0A0A" />
    </svg>
  );
}

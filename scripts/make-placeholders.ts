// Draws the demo "photos". Run by hand (node scripts/make-placeholders.ts); the output is committed.
import { writeFileSync } from 'node:fs';

const skies = [['#f3b38a', '#6f5a86'], ['#9fc6cf', '#4b7390'], ['#e8cf9a', '#a96a6a']] as const;
const paints = ['#d9583f', '#e6b03c', '#3f8f8a', '#5a78b8', '#d98aa0', '#7fa05a'];
const pick = (i: number) => paints[i % paints.length]!;
const rect = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const win = (x: number, y: number, w = 38, h = 50) =>
  rect(x - 4, y - 4, w + 8, h + 8, '#f7efe2') + rect(x, y, w, h, '#2c3b4d') + rect(x, y + h / 2 - 1.5, w, 3, '#f7efe2') + rect(x + 5, y + 5, w / 3, h / 2 - 10, '#f6cf7a');
const door = (x: number, y: number, fill: string) => rect(x - 4, y - 4, 42, 84, '#f7efe2') + rect(x, y, 34, 80, fill) + `<circle cx="${x + 28}" cy="${y + 42}" r="2.5" fill="#f7efe2"/>`;
const roof = (x: number, y: number, w: number, h: number, over = 10) =>
  `<path d="M${x - over} ${y}L${x + w * 0.18} ${y - h}H${x + w * 0.82}L${x + w + over} ${y}Z" fill="#4a3b42"/>`;
const chimney = (x: number, y: number) => rect(x, y, 26, 44, '#8a5a4a') + rect(x + 4, y - 10, 7, 10, '#c98a6a') + rect(x + 15, y - 10, 7, 10, '#c98a6a');
const G = 330;

const draw: Record<string, (v: number) => string> = {
  terraced: (v) => [0, 1, 2, 3, 4].map((i) => {
    const x = -20 + i * 130, y = 150 - i * 8, c = pick(i + v * 2);
    return chimney(x + 98, y - 62) + rect(x, y - 34, 130, 40, '#4a3b42') + rect(x, y, 130, G - y, c) + win(x + 16, y + 22) + win(x + 76, y + 22) + win(x + 16, y + 98, 44) + door(x + 80, G - 80, pick(i + v + 3));
  }).join(''),
  'semi-detached': (v) => chimney(287, 62) + roof(120, 150, 360, 70) + [0, 1].map((i) => {
    const x = 120 + i * 180, c = pick(v + i * 3), bay = i ? x + 88 : x + 14, d = i ? x + 24 : x + 122;
    return rect(x, 150, 180, G - 150, c) + rect(bay - 8, 166, 94, G - 166, '#f0e2cc') + win(bay, 178, 34) + win(bay + 44, 178, 34) + win(bay, 258, 34) + win(bay + 44, 258, 34) + win(d, 178, 32) + door(d, G - 80, pick(v + i + 4));
  }).join(''),
  detached: (v) => chimney(180, 56) + chimney(394, 56) + roof(150, 150, 300, 76, 16) + rect(150, 150, 300, G - 150, pick(v + 1)) + win(176, 176, 48) + win(276, 176, 48) + win(376, 176, 48) + win(176, 256, 48) + win(376, 256, 48) + door(283, G - 80, pick(v + 3)) + rect(470, 260, 90, 70, '#6b5560') + rect(480, 276, 70, 54, '#f0e2cc'),
  flat: (v) => rect(170, 60, 260, G - 60, pick(v + 2)) + rect(162, 50, 276, 14, '#4a3b42') + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => win(192 + c * 58, 82 + r * 70, 32, 42)).join('') + rect(184, 132 + r * 70, 116, 5, '#f7efe2')).join('') + door(283, G - 66, pick(v + 5)),
  bungalow: (v) => chimney(400, 130) + roof(120, 220, 360, 74, 18) + rect(120, 220, 360, G - 220, pick(v + 4)) + win(150, 246, 70, 48) + win(380, 246, 70, 48) + door(283, G - 80, pick(v + 2)),
};

for (const [type, body] of Object.entries(draw)) {
  skies.forEach(([top, low], v) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${low}"/><stop offset="1" stop-color="${top}"/></linearGradient></defs><rect width="600" height="400" fill="url(#s)"/><path d="M0 250Q150 190 300 235T600 205V400H0Z" fill="#2f3f45" opacity=".45"/>${body(v)}<rect y="${G}" width="600" height="70" fill="#39343c"/><rect y="${G}" width="600" height="8" fill="#a89a8c"/></svg>`;
    writeFileSync(new URL(`../public/placeholders/${type}-${v + 1}.svg`, import.meta.url), svg);
  });
}

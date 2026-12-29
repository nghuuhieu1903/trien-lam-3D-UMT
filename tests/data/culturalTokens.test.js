import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import tailwindConfig from '../../tailwind.config.js';

const REQUIRED_GLASS_TOKENS = [
  'glass-canvas',
  'glass-shell',
  'glass-card',
  'glass-card-warm',
  'glass-border',
  'glass-ink',
  'glass-secondary',
  'glass-muted',
  'glass-dark',
  'glass-dark-card',
  'glass-dark-fg',
  'glass-gold',
  'glass-gold-strong',
  'glass-sage',
];

describe('Design tokens cho giao diện kính mờ ấm v58', () => {
  it('khai báo đầy đủ semantic color glass-* trong tokens.json, tokens.css và tailwind.config.js', () => {
    const tokensJson = JSON.parse(readFileSync(path.resolve('design/tokens.json'), 'utf8'));
    const tokensCss = readFileSync(path.resolve('app/tokens.css'), 'utf8');
    const twColors = tailwindConfig.theme?.extend?.colors ?? {};

    for (const name of REQUIRED_GLASS_TOKENS) {
      expect(tokensJson.semantic.color[name], `tokens.json thiếu ${name}`).toBeTruthy();
      expect(tokensCss).toContain(`--color-${name}:`);
      expect(twColors[name], `tailwind.config.js thiếu ${name}`).toContain(`--color-${name}`);
    }
  });

  it('màu chữ nhấn glass-sage đạt tương phản WCAG AA (>= 4.5:1) trên nền kính sáng glass-card', () => {
    const tokensJson = JSON.parse(readFileSync(path.resolve('design/tokens.json'), 'utf8'));
    const parseRgb = (str) => str.split(/\s+/).map(Number);
    const relLum = ([r, g, b]) => {
      const chan = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
    };
    const sageLum = relLum(parseRgb(tokensJson.primitive.color.glasswarm.sage.$value));
    const cardLum = relLum(parseRgb(tokensJson.primitive.color.glasswarm.card.$value));
    const ratio = (Math.max(sageLum, cardLum) + 0.05) / (Math.min(sageLum, cardLum) + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});

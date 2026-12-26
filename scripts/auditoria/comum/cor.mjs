/* Contraste entre cores: a conta do WCAG 2.2, com transparência. */
export const lerCor = v => {
  const h = String(v).trim().match(/^#([\da-f]{3,8})$/i)?.[1];
  if (h) { const x = h.length < 6 ? [...h].map(c => c + c).join('') : h; return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)).concat(x.length > 6 ? parseInt(x.slice(6, 8), 16) / 255 : 1); }
  const m = String(v).match(/^rgba?\(([^)]+)\)$/)?.[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return m?.length >= 3 && m.every(n => !isNaN(n)) ? [m[0], m[1], m[2], m[3] ?? 1] : null;
};
/** A cor `a`, com a sua transparência, posta sobre `b`. */
export const sobre = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
const luz = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
export const contraste = (a, b) => { const [x, y] = [luz(sobre(a, b)), luz(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

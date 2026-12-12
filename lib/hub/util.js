export const initials = (n) => String(n || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
export const tint = (n) => `hsl(${[...String(n)].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360},48%,42%)`;
export const COLORS = { maths: '#e85d66', esl: '#1aa7c8', sci: '#2f9e7a', ent: '#e0831f', hindi: '#6a5bb8', gp: '#4b5563', art: '#d6477f' };

export function ago(ts) {
  const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 604800) return Math.floor(s / 86400) + ' d ago';
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
export const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round((b || 0) / 1024)) + ' KB');
export const safeName = (n) => String(n).replace(/[^A-Za-z0-9._-]+/g, '_');
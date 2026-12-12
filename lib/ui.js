'use client';
import { useEffect, useRef, useState } from 'react';
import PartyButton from './party';

const COLS = ['#f59e0b', '#2563eb', '#059669', '#7c3aed', '#ec4899', '#0ea5e9'];
const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Shell({ children }) {
  useEffect(() => {
    try { const t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
  }, []);
  return (<><div className="bgfx" />{children}</>);
}

export function Nav({ children, title }) {
  return (
    <header className="nav"><div className="navin">
      <div className="brand">
        <img src="/logo.png" alt="Shikha Academy" className="logo" />
        <div><div className="bt">{title || 'IGCSE PUM Calculator'}</div><div className="bs">Shikha Academy</div></div>
      </div>
      <span className="grow" /><PartyButton />
      {children}
    </div></header>
  );
}

export function ThemeButton() {
  const [d, setD] = useState(false);
  useEffect(() => {
    const read = () => {
      const t = document.documentElement.dataset.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      setD(t === 'dark');
    };
    read();
    const o = new MutationObserver(read);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => o.disconnect();
  }, []);
  const toggle = () => {
    const nx = d ? 'light' : 'dark';
    document.documentElement.dataset.theme = nx;
    try { localStorage.setItem('theme', nx); } catch (e) {}
  };
  return <button className="ghost" onClick={toggle} title="Switch theme">{d ? '☀️' : '🌙'}</button>;
}

export function CountUp({ value, decimals = 0, ms = 800 }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now(), a = from.current, b = Number(value) || 0;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = a + (b - a) * e;
      setV(cur); from.current = cur;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{v.toFixed(decimals)}</>;
}

export function fireConfetti() {
  if (typeof document === 'undefined' || reduced()) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const W = (c.width = window.innerWidth), H = (c.height = window.innerHeight);
  const ps = Array.from({ length: 150 }, () => ({
    x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 16, vy: Math.random() * -14 - 3,
    s: Math.random() * 8 + 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
    c: COLS[Math.floor(Math.random() * COLS.length)],
  }));
  let f = 0;
  const step = () => {
    ctx.clearRect(0, 0, W, H);
    ps.forEach((p) => {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
      ctx.restore();
    });
    f++;
    if (f < 200) requestAnimationFrame(step); else c.remove();
  };
  step();
}
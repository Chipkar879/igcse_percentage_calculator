'use client';
import { useEffect, useState } from 'react';

const COLS = ['#e85d66', '#f5a623', '#5bbf9a', '#1aa7c8', '#6a5bb8'];

export default function PartyButton() {
  const [on, setOn] = useState(false);
  useEffect(() => { try { if (localStorage.getItem('party') === '1') setOn(true); } catch (e) {} }, []);
  useEffect(() => {
    if (!on) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none';
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const mouse = { x: -999, y: -999 };
    let W = 0, H = 0, ps = [], raf = 0, last = 0;
    const init = () => {
      W = c.width = window.innerWidth; H = c.height = window.innerHeight;
      const n = Math.min(80, Math.floor((W * H) / 20000));
      ps = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7, r: Math.random() * 2 + 1.2, c: COLS[i % COLS.length] }));
    };
    init();
    const spark = (x, y, dx, dy) => {
      const s = document.createElement('i');
      s.className = 'spark';
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', dx + 'px'); s.style.setProperty('--dy', dy + 'px');
      s.style.background = COLS[Math.floor(Math.random() * COLS.length)];
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 900);
    };
    const mv = (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      const n = performance.now();
      if (n - last > 45) { last = n; spark(e.clientX, e.clientY, (Math.random() - 0.5) * 50, 10 + Math.random() * 40); }
    };
    const dn = (e) => {
      for (let i = 0; i < 12; i++) { const a = (Math.PI * 2 * i) / 12, d = 30 + Math.random() * 45; spark(e.clientX, e.clientY, Math.cos(a) * d, Math.sin(a) * d); }
    };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mousedown', dn);
    window.addEventListener('resize', init);
    const loop = () => {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        const mx = p.x - mouse.x, my = p.y - mouse.y, md = Math.hypot(mx, my);
        if (md > 0 && md < 120) { p.x += (mx / md) * 1.6; p.y += (my / md) * 1.6; }
        ctx.globalAlpha = 0.7; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        ctx.strokeStyle = p.c;
        for (let j = i + 1; j < ps.length; j++) {
          const q = ps[j], d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 120) { ctx.globalAlpha = (1 - d / 120) * 0.35; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        if (md < 170) { ctx.globalAlpha = (1 - md / 170) * 0.55; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mousedown', dn);
      window.removeEventListener('resize', init);
      c.remove();
    };
  }, [on]);
  const toggle = () => { const n = !on; setOn(n); try { localStorage.setItem('party', n ? '1' : '0'); } catch (e) {} };
  return <button className={'ghost' + (on ? ' partyon' : '')} onClick={toggle} title="Party mode">🎉</button>;
}
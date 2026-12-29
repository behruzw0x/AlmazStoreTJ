import { useEffect, useRef } from 'react';
import { makeCrystal, makeFlake, random } from './snowArt';

type Flake = { x: number; y: number; size: number; speed: number; phase: number; swing: number; sway: number; angle: number; turn: number; alpha: number; art: HTMLCanvasElement };

export default function Snow({ above = false }: { above?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const soft = Array.from({ length: 6 }, makeFlake);
    const crystals = Array.from({ length: 2 }, makeCrystal);
    let width = 0;
    let height = 0;
    let ratio = 1;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = performance.now();

    // Бисёр донаҳои хурди дур, камтар миёна, чанде калони наздик.
    const createFlake = (index: number, total: number): Flake => {
      const depth = index / total;
      const near = depth >= 0.93;
      const [size, speed, alpha] = depth < 0.62
        ? [random(2.6, 4.6), random(30, 52), random(0.35, 0.65)]
        : !near
          ? [random(5, 8), random(56, 88), random(0.6, 0.95)]
          : [random(11, 18), random(95, 135), random(0.4, 0.65)];
      return {
        x: random(0, width), y: random(0, height), size, speed, alpha,
        phase: random(0, Math.PI * 2), swing: random(5, 24), sway: random(0.6, 1.8),
        angle: random(0, Math.PI * 2), turn: random(-1.1, 1.1),
        art: near && index % 2 ? crystals[index % crystals.length] : soft[index % soft.length],
      };
    };

    const resize = (): void => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      const oldWidth = width;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      // Ҳангоми кушодани клавиатура танҳо баландӣ иваз мешавад: барфро аз нав намесозем.
      if (width !== oldWidth) {
        const total = Math.min(340, Math.round((width * height) / 1300));
        flakes = Array.from({ length: total }, (_, index) => createFlake(index, total));
      }
    };

    const draw = (now: number): void => {
      frame = requestAnimationFrame(draw);
      // Ҳангоми сплаш барфро намекашем, то аниматсия равон бошад.
      if (document.querySelector('.splash')) { last = now; return; }
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      const time = now / 1000;
      // Шамоли ноҳамвор: гоҳ сахттар, гоҳ суст.
      const wind = Math.sin(time * 0.17) * 20 + Math.sin(time * 0.53) * 9;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const flake of flakes) {
        flake.y += flake.speed * (1 + 0.14 * Math.sin(time * flake.sway * 1.7 + flake.phase)) * delta;
        flake.x += wind * (flake.speed / 60) * delta;
        flake.angle += flake.turn * delta;
        if (flake.y > height + 16) { flake.y = -16; flake.x = random(0, width); }
        if (flake.x > width + 30) flake.x = -30;
        if (flake.x < -30) flake.x = width + 30;
        const x = flake.x + Math.sin(time * flake.sway + flake.phase) * flake.swing;
        const cos = Math.cos(flake.angle) * ratio;
        const sin = Math.sin(flake.angle) * ratio;
        ctx.setTransform(cos, sin, -sin, cos, x * ratio, flake.y * ratio);
        ctx.globalAlpha = flake.alpha;
        ctx.drawImage(flake.art, -flake.size / 2, -flake.size / 2, flake.size, flake.size);
      }
      ctx.globalAlpha = 1;
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className={above ? 'snow-layer above' : 'snow-layer'} aria-hidden="true" />;
}

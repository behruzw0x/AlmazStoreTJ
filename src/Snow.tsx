import { useEffect, useRef } from 'react';

type Flake = { x: number; y: number; r: number; speed: number; phase: number; swing: number; spin: number; alpha: number };

const random = (min: number, max: number): number => min + Math.random() * (max - min);

// Як бор расми донаи барфи нарм месозем ва баъд онро такрор мекашем (барои телефон сабук).
function makeSprite(softness: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(softness, 'rgba(235,247,255,0.85)');
    gradient.addColorStop(1, 'rgba(215,240,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return sprite;
}

export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const crisp = makeSprite(0.55);
    const blurry = makeSprite(0.15);
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = performance.now();

    // Бисёр донаҳои хурди дур, камтар миёна, чанд донаи калони наздик.
    const createFlake = (index: number, total: number): Flake => {
      const depth = index / total;
      const [r, speed, alpha] = depth < 0.6
        ? [random(0.8, 1.7), random(14, 26), random(0.3, 0.55)]
        : depth < 0.93
          ? [random(1.8, 3), random(28, 46), random(0.55, 0.85)]
          : [random(4, 7), random(52, 75), random(0.25, 0.45)];
      return { x: random(0, width), y: random(0, height), r, speed, alpha, phase: random(0, Math.PI * 2), swing: random(8, 26), spin: random(0.5, 1.4) };
    };

    const resize = (): void => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const oldWidth = width;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Ҳангоми кушодани клавиатура танҳо баландӣ иваз мешавад: барфро аз нав намесозем.
      if (width !== oldWidth) {
        const total = Math.min(170, Math.round((width * height) / 2800));
        flakes = Array.from({ length: total }, (_, index) => createFlake(index, total));
      }
    };

    const draw = (now: number): void => {
      // Ҳангоми сплаш барфро намекашем, то аниматсия равон бошад.
      if (document.querySelector('.splash')) { last = now; frame = requestAnimationFrame(draw); return; }
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      const time = now / 1000;
      // Шамоли оҳиста, ки қувваташ тағйир меёбад.
      const wind = Math.sin(time * 0.13) * 14 + Math.sin(time * 0.37) * 6;
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * delta;
        flake.x += wind * (flake.speed / 40) * delta;
        if (flake.y > height + 10) { flake.y = -10; flake.x = random(0, width); }
        if (flake.x > width + 30) flake.x = -30;
        if (flake.x < -30) flake.x = width + 30;
        const x = flake.x + Math.sin(time * flake.spin + flake.phase) * flake.swing;
        const size = flake.r * 2.6;
        ctx.globalAlpha = flake.alpha;
        ctx.drawImage(flake.r > 3.5 ? blurry : crisp, x - size / 2, flake.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="snow-layer" aria-hidden="true" />;
}

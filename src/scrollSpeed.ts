// Суръати скролл (px дар 1 мс) — то аниматсияҳо ҳангоми скролли сахт «чашмак» назананд.
let speed = 0, lastY = 0, lastTime = 0, direction = 1;

if (typeof window !== 'undefined') {
  window.addEventListener('scroll', () => {
    const y = window.scrollY, now = performance.now(), gap = now - lastTime;
    if (y === lastY) return;
    direction = y > lastY ? 1 : -1;
    // Баъди таваққуф аз нав ҳисоб мекунем; ҳамворкунӣ то як ҷаҳиши тасодуфӣ таъсир накунад
    speed = gap > 150 ? 0 : speed * .5 + (Math.abs(y - lastY) / Math.max(gap, 16)) * .5;
    lastY = y;
    lastTime = now;
  }, { passive: true, capture: true });
}

export type ScrollPace = 'slow' | 'medium' | 'fast';

export function scrollPace(): ScrollPace {
  if (performance.now() - lastTime > 150 || speed < .8) return 'slow';
  return speed < 2 ? 'medium' : 'fast';
}

export const scrollDirection = () => direction;

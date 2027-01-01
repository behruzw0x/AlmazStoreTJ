import { useEffect } from 'react';
import { scrollDirection } from './scrollSpeed';

// Аниматсияи мағозаҳо ва бастаҳо ҳангоми скролл («Анимацияи баланд» дар танзимот).
// Танҳо transform (бе opacity, то корти намоён «чашмак» назанад), то телефонҳои суст низ ранҷ накашанд.
const TARGETS = '.store-slot, .product-card';
const EASE = 'cubic-bezier(.2,.8,.3,1)';

export function useScrollReveal(enabled: boolean) {
  useEffect(() => {
    const root = document.querySelector('.main-content');
    if (!enabled || !root || !('IntersectionObserver' in window) || !('animate' in Element.prototype)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const seen = new WeakSet<Element>();
    const running = new Set<Animation>();
    const play = (node: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      if (!node) return;
      const animation = node.animate(frames, { fill: 'backwards', ...options });
      running.add(animation);
      animation.onfinish = () => running.delete(animation);
    };

    const enter = new IntersectionObserver((entries) => {
      const direction = scrollDirection();
      let order = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || seen.has(target)) continue;
        seen.add(target);
        const store = target.matches('.store-slot');
        const delay = store ? order++ * 70 : Math.min(order++, 5) * 55;
        const shift = (store ? 44 : 28) * direction;
        play(target, [{ transform: `translateY(${shift}px) scale(.94)` }, { transform: 'none' }], { duration: store ? 460 : 400, delay, easing: EASE });
        if (store) {
          play(target.querySelector('.store-tile-art'), [{ transform: 'scale(.65) rotate(-8deg)' }, { transform: 'scale(1.08) rotate(2deg)', offset: .7 }, { transform: 'none' }], { duration: 600, delay: delay + 100, easing: 'ease-out' });
          play(target.querySelector('.store-tile-text svg'), [{ transform: 'none' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 420, delay: delay + 400 });
        } else {
          play(target.querySelector('.product-visual img'), [{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 420, delay: delay + 220 });
        }
      }
    }, { threshold: 0.01 });

    // Танҳо баъди хеле дур шудан аз экран аз нав омода мешавад, то дар канор такрор накунад
    const leave = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) if (!isIntersecting) seen.delete(target);
    }, { rootMargin: '400px 0px' });

    const watch = () => root.querySelectorAll(TARGETS).forEach((node) => { enter.observe(node); leave.observe(node); });
    watch();
    const mutations = new MutationObserver(watch);
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      enter.disconnect(); leave.disconnect(); mutations.disconnect();
      running.forEach((animation) => animation.cancel());
    };
  }, [enabled]);
}

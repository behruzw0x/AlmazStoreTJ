import { CreditCard, Headset, LockKeyhole, Megaphone, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { scrollPace } from './scrollSpeed';

const TEXT = {
  tj: { channel: 'Канали мо', reviews: 'Шарҳҳо', badges: ['Бе пароли аккаунт', 'Пардохт бо DC', 'Пуштибонӣ дар апп'] },
  ru: { channel: 'Наш канал', reviews: 'Отзывы', badges: ['Без пароля аккаунта', 'Оплата через DC', 'Поддержка в приложении'] },
  en: { channel: 'Our channel', reviews: 'Reviews', badges: ['No account password', 'Pay with DC', 'In-app support'] },
} as const;

const BADGE_ICONS = [LockKeyhole, CreditCard, Headset];

function openTelegram(url: string) {
  const app = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (url: string) => void } } }).Telegram?.WebApp;
  if (app?.openTelegramLink) app.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener');
}

// Поёнаи менюи асосӣ: ҷудокунаки алмосӣ ҳамеша намоён аст; боқимонда бо аниматсия пайдо ва пинҳон мешавад.
export default function StoreFooter({ language }: { language: 'tj' | 'ru' | 'en' }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);
  const text = TEXT[language];

  useEffect(() => {
    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) { setShown(true); return; }
    // Ҳангоми поён рафтан пайдо мешавад, ҳангоми боло баргаштан пинҳон. -90px: ҷойи менюи поён
    const observer = new IntersectionObserver(([entry]) => { setInstant(scrollPace() === 'fast'); setShown(entry.intersectionRatio >= 0.55); },
      { rootMargin: '0px 0px -90px 0px', threshold: [0, 0.55] });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <>
    <div className="footer-divider" aria-hidden="true">
      <span /><i />
      <svg viewBox="0 0 48 40"><path d="M12 3H36L46 15L24 37L2 15Z" /><path className="facets" d="M2 15H46M12 3L17 15L24 37L31 15L36 3M17 15L24 3L31 15" /></svg>
      <i /><span />
    </div>
    <div ref={ref} className={`store-footer${shown ? ' shown' : ''}${instant ? ' instant' : ''}`}>
      <div className="footer-links">
        <button className="footer-link footer-channel" type="button" onClick={() => openTelegram('https://t.me/AlmazStoreTJ')}>
          <span className="footer-icon"><Megaphone size={22} /></span><strong>{text.channel}</strong><small>@AlmazStoreTJ</small>
        </button>
        <button className="footer-link footer-reviews" type="button" onClick={() => openTelegram('https://t.me/otz_behruz')}>
          <span className="footer-icon"><Star size={22} fill="currentColor" /></span><strong>{text.reviews}</strong><small>@otz_behruz</small>
        </button>
      </div>
      <div className="footer-badges">{text.badges.map((badge, i) => { const Icon = BADGE_ICONS[i]; return <span key={badge} style={{ '--i': i } as CSSProperties}><Icon size={12} />{badge}</span>; })}</div>
      <p className="footer-copy">AlmazStoreTJ © 2027</p>
    </div>
    </>
  );
}

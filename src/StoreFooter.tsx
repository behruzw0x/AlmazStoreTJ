import { CreditCard, Headset, LockKeyhole, Megaphone, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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

// Поёнаи менюи асосӣ: танҳо вақте ки корбар то ин ҷо мерасад, бо аниматсияи худ пайдо мешавад.
export default function StoreFooter({ language }: { language: 'tj' | 'ru' | 'en' }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const text = TEXT[language];

  useEffect(() => {
    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) { setShown(true); return; }
    // -90px: ҷойи менюи поён ба ҳисоб намеравад
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); observer.disconnect(); }
    }, { rootMargin: '0px 0px -90px 0px', threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`store-footer${shown ? ' shown' : ''}`}>
      <div className="footer-links">
        <button className="footer-link footer-channel" type="button" onClick={() => openTelegram('https://t.me/AlmazStoreTJ')}>
          <span className="footer-icon"><Megaphone size={22} /></span><strong>{text.channel}</strong><small>@AlmazStoreTJ</small>
        </button>
        <button className="footer-link footer-reviews" type="button" onClick={() => openTelegram('https://t.me/otz_behruz')}>
          <span className="footer-icon"><Star size={22} fill="currentColor" /></span><strong>{text.reviews}</strong><small>@otz_behruz</small>
        </button>
      </div>
      <div className="footer-badges">{text.badges.map((badge, i) => { const Icon = BADGE_ICONS[i]; return <span key={badge} style={{ animationDelay: `${.45 + i * .15}s` }}><Icon size={12} />{badge}</span>; })}</div>
      <p className="footer-copy">AlmazStoreTJ © 2027</p>
    </div>
  );
}

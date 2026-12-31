import { useState } from 'react';
import { ChevronRight } from 'lucide-react';

type TelegramUser = { id?: number; first_name?: string; last_name?: string; photo_url?: string };

// Маълумоти профили корбар аз Telegram (танҳо барои намоиш).
function readUser(): TelegramUser | undefined {
  const app = window.Telegram?.WebApp as { initDataUnsafe?: { user?: TelegramUser } } | undefined;
  return app?.initDataUnsafe?.user;
}

const GREETINGS = {
  tj: ['Шаб ба хайр', 'Субҳ ба хайр', 'Рӯз ба хайр', 'Шом ба хайр'],
  ru: ['Доброй ночи', 'Доброе утро', 'Добрый день', 'Добрый вечер'],
  en: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'],
};

function greeting(language: keyof typeof GREETINGS): string {
  const hour = new Date().getHours();
  return GREETINGS[language][hour < 5 || hour >= 22 ? 0 : hour < 11 ? 1 : hour < 17 ? 2 : 3];
}

export default function UserBadge({ onClick, admin, adminLabel, language }: { onClick: () => void; admin: boolean; adminLabel: string; language: 'tj' | 'ru' | 'en' }) {
  const [user] = useState(readUser);
  const [photoFailed, setPhotoFailed] = useState(false);
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'AlmazStoreTJ';
  const initial = Array.from(name.trim())[0] ?? 'A';

  return (
    <button className={`brand-lockup user-badge${admin ? ' is-admin' : ''}`} type="button" onClick={onClick} title={admin ? adminLabel : undefined}>
      <span className="user-avatar">
        {user?.photo_url && !photoFailed
          ? <img src={user.photo_url} alt="" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
          : <span className="user-initial">{initial}</span>}
        {admin ? (
          <svg className="admin-crown" viewBox="0 0 40 30" aria-hidden="true">
            <path d="M5 23 2.5 7.500 12 14 20 2.500 28 14 37.500 7.500 35 23z" fill="#ffc83d" stroke="#b97a0a" strokeWidth="1.400" strokeLinejoin="round" />
            <rect x="5" y="23" width="30" height="5" rx="1.500" fill="#ffdd75" stroke="#b97a0a" strokeWidth="1.200" />
            <circle cx="20" cy="16.500" r="2.600" fill="#4ab6ff" />
          </svg>
        ) : (
          <svg className="santa-hat" viewBox="0 0 40 32" aria-hidden="true">
            <path d="M5 24C7 11 16 3 25 5c6 1 9 7 10 14l-5-2c0 3 0 5 1 7z" fill="#e3242b" />
            <path d="M25 5c6 1 9 7 10 14l-5-2c-1-5-3-9-5-12z" fill="#b5121b" />
            <rect x="2" y="22" width="32" height="8" rx="4" fill="#fff" />
            <circle cx="35" cy="20" r="4.5" fill="#fff" />
          </svg>
        )}
      </span>
      <span className="user-text">
        <strong>{greeting(language)},</strong>
        <small>{name}</small>
      </span>
      {admin && <ChevronRight className="user-badge-open" size={15} />}
    </button>
  );
}

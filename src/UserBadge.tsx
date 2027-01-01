import { useState } from 'react';
import { readUser, fullName } from './telegramUser';

const GREETINGS = {
  tj: ['Шаб ба хайр', 'Субҳ ба хайр', 'Рӯз ба хайр', 'Шом ба хайр'],
  ru: ['Доброй ночи', 'Доброе утро', 'Добрый день', 'Добрый вечер'],
  en: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'],
};

function greeting(language: keyof typeof GREETINGS): string {
  const hour = new Date().getHours();
  return GREETINGS[language][hour < 5 || hour >= 22 ? 0 : hour < 11 ? 1 : hour < 17 ? 2 : 3];
}

export default function UserBadge({ admin, adminLabel, language }: { admin: boolean; adminLabel: string; language: 'tj' | 'ru' | 'en' }) {
  const [user] = useState(readUser);
  const [photoFailed, setPhotoFailed] = useState(false);
  const name = fullName(user);
  const initial = Array.from(name.trim())[0] ?? 'A';

  return (
    <div className={`brand-lockup user-badge${admin ? ' is-admin' : ''}`} title={admin ? adminLabel : undefined}>
      <span className="user-avatar">
        {user?.photo_url && !photoFailed
          ? <img src={user.photo_url} alt="" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
          : <span className="user-initial">{initial}</span>}
        {admin && (
          <svg className="admin-crown" viewBox="0 0 40 30" aria-hidden="true">
            <path d="M5 23 2.5 7.500 12 14 20 2.500 28 14 37.500 7.500 35 23z" fill="#ffc83d" stroke="#b97a0a" strokeWidth="1.400" strokeLinejoin="round" />
            <rect x="5" y="23" width="30" height="5" rx="1.500" fill="#ffdd75" stroke="#b97a0a" strokeWidth="1.200" />
            <circle cx="20" cy="16.500" r="2.600" fill="#4ab6ff" />
          </svg>
        )}
      </span>
      <span className="user-text">
        <strong>{greeting(language)},</strong>
        <small>{name}</small>
      </span>
    </div>
  );
}

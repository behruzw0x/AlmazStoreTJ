export type TelegramUser = { id?: number; first_name?: string; last_name?: string; username?: string; photo_url?: string };

// Маълумоти профили корбар аз Telegram (танҳо барои намоиш).
export function readUser(): TelegramUser | undefined {
  const app = window.Telegram?.WebApp as { initDataUnsafe?: { user?: TelegramUser } } | undefined;
  return app?.initDataUnsafe?.user;
}

export const fullName = (user?: TelegramUser) => [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'AlmazStoreTJ';

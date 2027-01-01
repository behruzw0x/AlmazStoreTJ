import { useCallback, useEffect, useState } from 'react';
import { ASTJ_API } from './catalog';
import type { Language } from './catalog';

export type WalletEntry = { id: number; type: string; amount: number; fee: number; peer: string; peer_name: string; note: string; date: string };
export type WalletUser = { id: string; name: string; username: string; balance: number };
type Data = { success?: boolean; code?: string; balance?: number; price?: number; name?: string; history?: WalletEntry[]; users?: WalletUser[] };

export async function walletApi(path: string, initData: string, body: Record<string, unknown> = {}): Promise<Data & { ok: boolean; code: string }> {
  try {
    const response = await fetch(`${ASTJ_API}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, initData }) });
    const data = (await response.json()) as Data;
    return { ...data, ok: response.ok && data.success === true, code: String(data.code || 'server') };
  } catch {
    return { ok: false, code: 'network' };
  }
}

// Ҳисоб бо дирам (бутун), мисли сервер
export const toDirams = (value: string | number) => Math.round((Number(String(value).replace(',', '.')) || 0) * 100);
export const fixed = (dirams: number) => (dirams / 100).toFixed(2);
export const feeOf = (amount: number) => Math.ceil(amount / 100);
export function maxSend(balance: number) {
  let amount = Math.floor((balance * 100) / 101);
  while (amount + 1 + feeOf(amount + 1) <= balance) amount += 1;
  return amount;
}
export const cleanAmount = (value: string) => {
  const [whole = '', ...rest] = value.replace(',', '.').replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole.slice(0, 7)}.${rest.join('').slice(0, 2)}` : whole.slice(0, 7);
};
export const newRequestId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
export const currencyName = (language: Language) => (language === 'en' ? 'TJS' : 'смн');

export function useBalance(initData: string, ready: boolean, menuVisible: boolean) {
  const [balance, setBalance] = useState<number | null>(null);
  const refresh = useCallback(async () => {
    if (!initData) return;
    const result = await walletApi('wallet/summary', initData);
    if (result.ok) setBalance(Number(result.balance));
  }, [initData]);
  useEffect(() => { if (ready && menuVisible) void refresh(); }, [ready, menuVisible, refresh]);
  // Корбар аз чати бот баргашт — балансро нав мекунем
  useEffect(() => {
    const onShow = () => { if (ready && !document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    return () => { document.removeEventListener('visibilitychange', onShow); window.removeEventListener('focus', onShow); };
  }, [ready, refresh]);
  return { balance, setBalance, refresh };
}

export const WALLET_TEXT = {
  tj: {
    yourBalance: 'Баланси шумо', topup: 'Пур кардан', topupRow: 'Пуркунӣ', history: 'Таърихи амалиётҳо', orders: 'Фармоишҳои ман', admin: 'Панели админ', back: 'Қафо',
    transfer: 'Интиқоли маблағ', balance: 'Баланс', recipient: 'Чат ID-и қабулкунанда', send: 'Интиқол', share: 'Ба дӯстон фиристодан', commentShort: 'Комментария', time: 'Вақт', receipt: 'Чеки интиқол', charged: 'Гирифта шуд', stamp: 'ИҶРО ШУД', again: 'Интиқоли нав', hideBalance: 'Пинҳон кардани баланс', hideBalanceHint: 'Дар экран •••• намоён мешавад', device: 'Дастгоҳ', homeScreen: 'Илова ба экрани асосӣ', homeScreenHint: 'Мағозаро бо як пахш кушоед', clearIds: 'Тоза кардани ID-ҳои захирашуда', clearIdsHint: 'ID ва username-ҳои фармоишҳои пештара', clearConfirm: 'Барои тасдиқ боз пахш кунед', cleared: 'Тоза шуд',
    amount: 'Маблағ', amountMin: 'Маблағ (ҳадди ақал 1 смн)', all: 'Ҳамааш', comment: 'Комментария (ихтиёрӣ)', fee: 'Комиссия - 1%', total: 'Гирифта мешавад', pay: 'Пардохт',
    checking: 'Санҷиш…', to: 'Қабулкунанда', sent: 'Маблағ фиристода шуд.',
    topupAmount: 'Маблағ (ҳадди ақал 2 смн)', method: 'Усули пардохт', next: 'Идома', other: 'Дигар бонкҳо',
    createdTitle: 'Пуркунии баланс', createdText: 'Маблағи дақиқ {amount} смн-ро пардохт кунед. Тафсилот дар чати бот. Чек фиристодан лозим нест.',
    empty: 'Ҳоло ягон амалиёт нест.',
    types: { topup: 'Пуркунӣ', transfer_out: 'Интиқол ба', transfer_in: 'Интиқол аз', purchase: 'Харид', refund: 'Баргардонидан', admin: 'Тағйири админ' },
    errors: { no_money: 'Маблағ дар баланс намерасад.', bad_amount: 'Маблағ нодуруст аст.', no_user: 'Ин корбар ботро истифода намебарад.', self: 'Ба худатон фиристода намешавад.', bad_recipient: 'Чат ID нодуруст аст.', too_many: 'Пуркуниҳои пардохтнашуда зиёданд. Каме дертар кӯшиш кунед.', busy: 'Ҳоло банд аст, каме дертар кӯшиш кунед.', bot_unreachable: 'Аввал дар чати бот /start пахш кунед.', not_subscribed: 'Аввал ба канал обуна шавед.', blocked: 'Аккаунт маҳдуд аст.', network: 'Пайваст нашуд. Дубора кӯшиш кунед.', server: 'Хато шуд. Дубора кӯшиш кунед.' },
    payBalance: 'Аз баланс', notEnough: 'намерасад', fromBalance: 'Маблағ аз баланс гирифта мешавад:', paidTitle: 'Фармоиш қабул шуд', paidText: 'Пардохт аз баланс гирифта шуд.',
    adminTab: 'Баланс', search: 'Ном, @username ё ID', find: 'Ҷустуҷӯ', add: 'Илова', take: 'Кам', notFound: 'Корбар ёфт нашуд.', saved: 'Баланс тағйир ёфт.',
  },
  ru: {
    yourBalance: 'Ваш баланс', topup: 'Пополнить', topupRow: 'Пополнение', history: 'История операций', orders: 'Мои заказы', admin: 'Панель админа', back: 'Назад',
    transfer: 'Перевод средств', balance: 'Баланс', recipient: 'Chat ID получателя', send: 'Перевод', share: 'Поделиться с друзьями', commentShort: 'Комментарий', time: 'Время', receipt: 'Чек перевода', charged: 'Списано', stamp: 'ВЫПОЛНЕНО', again: 'Новый перевод', hideBalance: 'Скрыть баланс', hideBalanceHint: 'На экране будет ••••', device: 'Устройство', homeScreen: 'Добавить на главный экран', homeScreenHint: 'Открывайте магазин одним нажатием', clearIds: 'Удалить сохранённые ID', clearIdsHint: 'ID и username из прошлых заказов', clearConfirm: 'Нажмите ещё раз для подтверждения', cleared: 'Удалено',
    amount: 'Сумма', amountMin: 'Сумма (минимум 1 смн)', all: 'Всё', comment: 'Комментарий (необязательно)', fee: 'Комиссия - 1%', total: 'Будет списано', pay: 'Оплатить',
    checking: 'Проверка…', to: 'Получатель', sent: 'Перевод отправлен.',
    topupAmount: 'Сумма (минимум 2 смн)', method: 'Способ оплаты', next: 'Продолжить', other: 'Другие банки',
    createdTitle: 'Пополнение баланса', createdText: 'Переведите точно {amount} смн. Детали в чате бота. Чек отправлять не нужно.',
    empty: 'Операций пока нет.',
    types: { topup: 'Пополнение', transfer_out: 'Перевод для', transfer_in: 'Перевод от', purchase: 'Покупка', refund: 'Возврат', admin: 'Изменение админом' },
    errors: { no_money: 'Недостаточно средств.', bad_amount: 'Неверная сумма.', no_user: 'Этот пользователь не пользуется ботом.', self: 'Себе перевести нельзя.', bad_recipient: 'Неверный Chat ID.', too_many: 'Много неоплаченных пополнений. Попробуйте позже.', busy: 'Сейчас занято, попробуйте позже.', bot_unreachable: 'Сначала нажмите /start в чате бота.', not_subscribed: 'Сначала подпишитесь на канал.', blocked: 'Аккаунт ограничен.', network: 'Нет связи. Повторите.', server: 'Ошибка. Повторите.' },
    payBalance: 'С баланса', notEnough: 'недостаточно', fromBalance: 'С баланса будет списано:', paidTitle: 'Заказ принят', paidText: 'Оплачено с баланса.',
    adminTab: 'Баланс', search: 'Имя, @username или ID', find: 'Найти', add: 'Добавить', take: 'Снять', notFound: 'Пользователь не найден.', saved: 'Баланс изменён.',
  },
  en: {
    yourBalance: 'Your balance', topup: 'Top up', topupRow: 'Top up', history: 'Transaction history', orders: 'My orders', admin: 'Admin panel', back: 'Back',
    transfer: 'Send money', balance: 'Balance', recipient: 'Recipient chat ID', send: 'Send', share: 'Share with friends', commentShort: 'Comment', time: 'Time', receipt: 'Transfer receipt', charged: 'Charged', stamp: 'COMPLETED', again: 'New transfer', hideBalance: 'Hide balance', hideBalanceHint: 'Shows •••• on screen', device: 'Device', homeScreen: 'Add to home screen', homeScreenHint: 'Open the store in one tap', clearIds: 'Clear saved IDs', clearIdsHint: 'IDs and usernames from past orders', clearConfirm: 'Tap again to confirm', cleared: 'Cleared',
    amount: 'Amount', amountMin: 'Amount (min 1 TJS)', all: 'All', comment: 'Comment (optional)', fee: 'Fee - 1%', total: 'Total charged', pay: 'Pay',
    checking: 'Checking…', to: 'Recipient', sent: 'Money sent.',
    topupAmount: 'Amount (min 2 TJS)', method: 'Payment method', next: 'Continue', other: 'Other banks',
    createdTitle: 'Balance top-up', createdText: 'Pay exactly {amount} TJS. Details are in the bot chat. No receipt needed.',
    empty: 'No transactions yet.',
    types: { topup: 'Top up', transfer_out: 'Sent to', transfer_in: 'Received from', purchase: 'Purchase', refund: 'Refund', admin: 'Admin change' },
    errors: { no_money: 'Not enough balance.', bad_amount: 'Invalid amount.', no_user: 'This user has not used the bot.', self: 'You cannot send to yourself.', bad_recipient: 'Invalid chat ID.', too_many: 'Too many unpaid top-ups. Try later.', busy: 'Busy, try later.', bot_unreachable: 'Press /start in the bot chat first.', not_subscribed: 'Subscribe to the channel first.', blocked: 'Account restricted.', network: 'No connection. Try again.', server: 'Something went wrong. Try again.' },
    payBalance: 'From balance', notEnough: 'not enough', fromBalance: 'Will be taken from balance:', paidTitle: 'Order received', paidText: 'Paid from your balance.',
    adminTab: 'Balance', search: 'Name, @username or ID', find: 'Search', add: 'Add', take: 'Subtract', notFound: 'User not found.', saved: 'Balance updated.',
  },
} as const;

export const errorText = (language: Language, code: string) => {
  const errors: Record<string, string> = WALLET_TEXT[language].errors;
  return errors[code] ?? errors.server;
};

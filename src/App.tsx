import { useScrollLimit } from './scrollLimit';
import { useScrollReveal } from './scrollReveal';
import { useEffect, useMemo, useRef, useState } from 'react';
import StarAmount, { STAR_KEY, STAR_RATE, customStarsProduct, isStarAmount, starError, starsInPack } from './StarAmount';
import OrdersPanel from './Orders';
import ReviewModal from './ReviewModal';
import type { OrderView, OrderStats } from './Orders';
import './orders.css';
import SupportPanel, { useUnreadSupport } from './Support';
import SubscribeGate from './SubscribeGate';
import UserBadge from './UserBadge';
import StoreMenu from './StoreMenu';
import Profile from './Profile';
import type { ProfileView } from './Profile';
import { WALLET_TEXT, currencyName, newRequestId, toDirams, useBalance } from './wallet';
import './stores.css';
import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  BadgeCheck,
  Banknote,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Clipboard,
  Crown,
  Gem,
  Headphones,
  House,
  Info,
  Languages,
  Coins,
  Gift,
  MessageCircle,
  Music2,
  Package,
  PanelTop,
  Send,
  Settings,
  ShieldCheck,
  Wand2,
  Sparkles,
  Star,
  Ticket,
  UserRound,
  WalletCards,
  X,
  EyeOff,
  Smartphone,
  SquarePlus,
  Trash2,
} from 'lucide-react';
import AdminPanel from './AdminPanel';
import { assetUrl } from './assets';
import { isPlayerId, maxIdLength, cleanPlayerId, WUWA_SERVERS, nicknameOptional, showPrice, setShownCurrency, isConverted, CURRENCIES,
  ASTJ_API,
  DEFAULT_PRODUCTS,
  RECENT_KEYS,
  PACK_GROUPS,
  STORE_CATEGORIES,
  STORE_LABELS,
  addRecent,
  applySelection,
  fetchCatalog,
  formatPercent,
  isRecord,
  isValidUsername,
  lineTotal,
  maxQuantity,
  money,
  normalizeUsername,
  orderTotal,
  packGroupOf,
  toStoreId,
  priceDisplay,
  readRecents,
  resolveImage,
  saveRecents,
} from './catalog';
import type { CatalogPayload, HeroImages, Language, Product, StoreId } from './catalog';
import { extraTranslations } from './translations.extra';

type PaymentMethod = 'alif' | 'dc' | 'other' | 'balance';
type Screen = 'catalog' | 'uid' | 'payment';
type AuthStatus = 'checking' | 'ready' | 'missing' | 'failed';

type StoredOrder = {
  id: string;
  uid: string;
  pkg: string;
  pkgName: string;
  price: string;
  status: string;
  date: string;
  store?: StoreId;
  nickname?: string;
  payment?: string;
  items?: { key: string; qty: number }[];
  server?: string;
};

type TelegramWebApp = {
  initData?: string;
  ready: () => void;
  expand: () => void;
  openLink?: (url: string) => void;
  openTelegramLink?: (url: string) => void;
  close?: () => void;
  isVersionAtLeast?: (version: string) => boolean;
  requestWriteAccess?: (callback: (granted: boolean) => void) => void;
  showPopup?: (params: { title?: string; message: string; buttons?: { id: string; type?: 'default'; text?: string }[] }, callback?: (buttonId: string) => void) => void;
  initDataUnsafe?: { start_param?: string; user?: { allows_write_to_pm?: boolean } };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const BOT_LINK = 'https://t.me/AlmazStoreTJ_Bot';
const REVIEWS_LINK = 'https://t.me/otz_behruz';
const RULES_LINK = 'https://telegra.ph/Sozishnomai-korbar--ALMAZSTORETJ-12-07';
const HAS_LICENSED_AUDIO = true;

const translations: Record<Language, Record<string, string>> = {
  tj: {
    brandSub: 'FREE FIRE TOP-UP STORE',
    heroEyebrow: 'Дӯкони расмии ASTJ',
    heroTitle: 'FREE FIRE DIAMONDS',
    heroSub: 'Быстро. Удобно. Надёжно.',
    heroCaption: 'Бастаатонро интихоб кунед ва UID-и бозиро ворид намоед.',
    diamonds: 'Алмосҳо',
    memberships: 'Membership / Ваучерҳо',
    levelUp: 'Level Up Pass',
    popular: 'Маъруф',
    select: 'Интихоб',
    selected: 'Интихоб шуд',
    currency: 'TJS',
    quantity: 'Миқдор',
    orderSummary: 'Хулосаи фармоиш',
    total: 'Ҳамагӣ',
    continue: 'Идома',
    back: 'Бозгашт',
    settings: 'Танзимот',
    profile: 'Профил',
    effects: 'Эффект',
    language: 'Забон',
    anim: 'Анимацияи баланд',
    animHint: 'Ҳангоми скролли мағозаҳо ва бастаҳо',
    music: 'Мусиқии пасзамина',
    musicHint: 'Оҳанг ҳангоми истифодаи барнома',
    musicReady: 'Файли мусиқии иҷозатдодашуда ҳоло илова нашудааст',
    orders: 'Фармоишҳо',
    support: 'Пуштибонӣ',
    noOrders: 'Фармоишҳои шумо дар ин ҷо пайдо мешаванд',
    openSupport: 'Ба Telegram нависед',
    whatsapp: 'WhatsApp',
    reviews: 'Дидани баррасиҳо',
    uidTitle: 'UID-и бозиро ворид кунед',
    uidHint: 'UID-и 5 то 12 рақамаи Free Fire-ро нависед.',
    uidPlaceholder: 'Масалан, 123456789',
    uidRequired: 'UID лозим аст',
    uidInvalid: 'UID бояд аз 5 то 12 рақам иборат бошад',
    paymentTitle: 'Тарзи пардохтро интихоб кунед',
    paymentHint: 'Тарзи пардохтро интихоб кунед. Тугмаи пардохт ба чати бот меояд.',
    continueToPay: 'Идома ба пардохт',
    createdTitle: 'Фармоиш сабт шуд ✅',
    createdText: 'Маълумоти пардохтро ба чати бот фиристодем. Пардохт кунед ва акси чекро ҳамон ҷо фиристед.',
    toChat: 'Ба чати бот',
    botTitle: 'Аввал ботро кушоед',
    botText: 'Бот ба шумо паём фиристода наметавонад. Чати ботро кушоед, Start-ро пахш кунед ва боз кӯшиш кунед.',
    tooMany: 'Фармоишҳои пардохтнашуда бисёр шуданд. Каме дертар кӯшиш кунед ё ба пуштибонӣ нависед.',
    busyAmount: 'Ҳоло фармоишҳо бисёранд. Баъди чанд дақиқа боз кӯшиш кунед.',
    payAlif: 'Пардохт тавассути Alif Mobi',
    payDC: 'Пардохт тавассути Dushanbe City',
    payOther: 'Тавассути бонки дигар',
    paymentSelected: 'Интихоб шуд',
    paymentRequired: 'Пеш аз идома як тарзи пардохтро интихоб кунед',
    exactAmount: 'Маблағи дақиқро фиристед:',
    bankTitle: 'Пардохт тавассути бонки дигар',
    bankStep1: 'Барномаи бонки худро кушоед ва интиқол ба ҳамёнро интихоб кунед.',
    bankStep2: 'Бонкро интихоб кунед: Dushanbe City.',
    bankStep3: 'Ба рақами 800076063 маблағи дақиқро фиристед.',
    bankDone: 'Фаҳмо',
    copied: 'Нусха шуд',
    copy: 'Нусха',
    screenshotTitle: 'Скриншоти чекро бор кунед',
    screenshotHint: 'Чеки пардохтро ҳамчун тасвир интихоб кунед.',
    chooseScreenshot: 'Интихоби скриншот',
    removeScreenshot: 'Нест кардан',
    submitOrder: 'Фиристодани фармоиш',
    authRequired: 'Барои фармоиш додан, мағозаро аз Telegram кушоед.',
    authFailed: 'Telegram тасдиқ нашуд. Аз нав кӯшиш кунед.',
    orderSent: 'Фармоиш фиристода шуд',
    orderSentHint: 'Фармоиш худкор иҷро мешавад.',
    orderId: 'ID фармоиш',
    playerId: 'UID бозингар',
    done: 'Тамом',
    uploadRequired: 'Скриншоти чекро бор кунед',
    serverError: 'Фармоиш фиристода нашуд. Баъдтар кӯшиш кунед.',
    connectionError: 'Пайвастшавӣ ба сервер қатъ шуд.',
    noSelection: 'Аввал як бастаро интихоб кунед.',
    levelNote: 'Бастаҳои сатҳӣ дар як аккаунт танҳо як бор истифода мешаванд.',
    generalPass: 'General Level Up Pass',
    allLevels: 'Ҳамаи сатҳҳо',
    faq: 'Саволҳои маъмул',
    faq1: 'Чанд вақт лозим аст?',
    faq1a: 'Ҳамагӣ 1-5 дақиқа. Бот авто-донат аст.',
    faq2: 'UID-ро аз куҷо ёбам?',
    faq2a: 'Free Fire-ро кушоед, ба Profile дароед ва рақами зери аватарро нусха кунед.',
    faq3: 'Кадом пардохтҳо қабул мешаванд?',
    faq3a: 'Alif Mobi, Dushanbe City ва интиқол аз бонки дигар қабул мешаванд.',
    connected: 'Telegram пайваст аст',
    openInTelegram: 'Дар Telegram кушоед',
    status: 'Ҳолат',
    pending: 'Дар интизорӣ',
    productDetails: 'Тафсилоти баста',
    close: 'Пӯшидан',
  },
  ru: {
    brandSub: 'FREE FIRE TOP-UP STORE',
    heroEyebrow: 'Официальный магазин ASTJ',
    heroTitle: 'FREE FIRE DIAMONDS',
    heroSub: 'Быстро. Удобно. Надёжно.',
    heroCaption: 'Выберите пакет и введите UID своей игры.',
    diamonds: 'Алмазы',
    memberships: 'Membership / Ваучеры',
    levelUp: 'Level Up Pass',
    popular: 'Популярно',
    select: 'Выбрать',
    selected: 'Выбрано',
    currency: 'TJS',
    quantity: 'Количество',
    orderSummary: 'Ваш заказ',
    total: 'Итого',
    continue: 'Продолжить',
    back: 'Назад',
    settings: 'Настройки',
    profile: 'Профиль',
    effects: 'Эффект',
    language: 'Язык',
    anim: 'Яркие анимации',
    animHint: 'При прокрутке магазинов и пакетов',
    music: 'Фоновая музыка',
    musicHint: 'Мелодия во время работы с приложением',
    musicReady: 'Лицензированный аудиофайл пока не добавлен',
    orders: 'Заказы',
    support: 'Поддержка',
    noOrders: 'Ваши заказы появятся здесь',
    openSupport: 'Написать в Telegram',
    whatsapp: 'WhatsApp',
    reviews: 'Смотреть отзывы',
    uidTitle: 'Введите UID игры',
    uidHint: 'Укажите UID Free Fire длиной от 5 до 12 цифр.',
    uidPlaceholder: 'Например, 123456789',
    uidRequired: 'Введите UID',
    uidInvalid: 'UID должен содержать от 5 до 12 цифр',
    paymentTitle: 'Выберите способ оплаты',
    paymentHint: 'Выберите способ оплаты. Кнопка оплаты придёт в чат бота.',
    continueToPay: 'Перейти к оплате',
    createdTitle: 'Заказ создан ✅',
    createdText: 'Мы отправили данные для оплаты в чат бота. Оплатите и пришлите туда скриншот чека.',
    toChat: 'В чат бота',
    botTitle: 'Сначала откройте бота',
    botText: 'Бот не может отправить вам сообщение. Откройте чат бота, нажмите Start и попробуйте снова.',
    tooMany: 'Слишком много неоплаченных заказов. Попробуйте позже или напишите в поддержку.',
    busyAmount: 'Сейчас много заказов. Попробуйте через несколько минут.',
    payAlif: 'Оплатить через Alif Mobi',
    payDC: 'Оплатить через Dushanbe City',
    payOther: 'Через другой банк',
    paymentSelected: 'Выбрано',
    paymentRequired: 'Выберите способ оплаты перед продолжением',
    exactAmount: 'Переведите точную сумму:',
    bankTitle: 'Оплата через другой банк',
    bankStep1: 'Откройте приложение банка и выберите перевод на кошелёк.',
    bankStep2: 'Выберите банк: Dushanbe City.',
    bankStep3: 'Переведите точную сумму на номер 800076063.',
    bankDone: 'Понятно',
    copied: 'Скопировано',
    copy: 'Копировать',
    screenshotTitle: 'Загрузите скриншот чека',
    screenshotHint: 'Выберите изображение с подтверждением оплаты.',
    chooseScreenshot: 'Выбрать скриншот',
    removeScreenshot: 'Удалить',
    submitOrder: 'Отправить заказ',
    authRequired: 'Откройте магазин через Telegram, чтобы сделать заказ.',
    authFailed: 'Telegram не подтверждён. Попробуйте ещё раз.',
    orderSent: 'Заказ отправлен',
    orderSentHint: 'Заказ выполняется автоматически.',
    orderId: 'Номер заказа',
    playerId: 'UID игрока',
    done: 'Готово',
    uploadRequired: 'Загрузите скриншот чека',
    serverError: 'Не удалось отправить заказ. Попробуйте позже.',
    connectionError: 'Соединение с сервером потеряно.',
    noSelection: 'Сначала выберите пакет.',
    levelNote: 'Пакеты прокачки можно использовать только один раз на аккаунт.',
    generalPass: 'General Level Up Pass',
    allLevels: 'Все уровни',
    faq: 'Частые вопросы',
    faq1: 'Сколько времени занимает заказ?',
    faq1a: 'Всего 1-5 минут. Бот является авто-донатом.',
    faq2: 'Где найти UID?',
    faq2a: 'Откройте Free Fire, перейдите в Profile и скопируйте номер под аватаром.',
    faq3: 'Какие способы оплаты доступны?',
    faq3a: 'Alif Mobi, Dushanbe City и перевод из другого банка.',
    connected: 'Telegram подключён',
    openInTelegram: 'Откройте в Telegram',
    status: 'Статус',
    pending: 'В обработке',
    productDetails: 'Детали пакета',
    close: 'Закрыть',
  },
  en: {
    brandSub: 'FREE FIRE TOP-UP STORE',
    heroEyebrow: 'Official ASTJ store',
    heroTitle: 'FREE FIRE DIAMONDS',
    heroSub: 'Fast. Simple. Reliable.',
    heroCaption: 'Choose a package and enter your player UID.',
    diamonds: 'Diamonds',
    memberships: 'Membership / Vouchers',
    levelUp: 'Level Up Pass',
    popular: 'Popular',
    select: 'Select',
    selected: 'Selected',
    currency: 'TJS',
    quantity: 'Quantity',
    orderSummary: 'Order summary',
    total: 'Total',
    continue: 'Continue',
    back: 'Back',
    settings: 'Settings',
    profile: 'Profile',
    effects: 'Effects',
    language: 'Language',
    anim: 'Rich animations',
    animHint: 'When scrolling stores and packages',
    music: 'Background music',
    musicHint: 'Plays while you use the app',
    musicReady: 'No licensed audio file has been added yet',
    orders: 'Orders',
    support: 'Support',
    noOrders: 'Your orders will appear here',
    openSupport: 'Message on Telegram',
    whatsapp: 'WhatsApp',
    reviews: 'View reviews',
    uidTitle: 'Enter your game UID',
    uidHint: 'Enter your 5–12 digit Free Fire UID.',
    uidPlaceholder: 'For example, 123456789',
    uidRequired: 'UID is required',
    uidInvalid: 'UID must contain 5–12 digits',
    paymentTitle: 'Choose a payment method',
    paymentHint: 'Choose a payment method. The pay button will arrive in the bot chat.',
    continueToPay: 'Continue to payment',
    createdTitle: 'Order created ✅',
    createdText: 'We sent the payment details to the bot chat. Pay and send a screenshot of the receipt there.',
    toChat: 'Open bot chat',
    botTitle: 'Open the bot first',
    botText: 'The bot cannot message you. Open the bot chat, press Start and try again.',
    tooMany: 'Too many unpaid orders. Try again later or contact support.',
    busyAmount: 'Many orders right now. Try again in a few minutes.',
    payAlif: 'Pay via Alif Mobi',
    payDC: 'Pay via Dushanbe City',
    payOther: 'Pay via another bank',
    paymentSelected: 'Selected',
    paymentRequired: 'Select a payment method before continuing',
    exactAmount: 'Send the exact amount:',
    bankTitle: 'Pay via another bank',
    bankStep1: 'Open your banking app and choose transfer to wallet.',
    bankStep2: 'Choose bank: Dushanbe City.',
    bankStep3: 'Send the exact amount to 800076063.',
    bankDone: 'Got it',
    copied: 'Copied',
    copy: 'Copy',
    screenshotTitle: 'Upload your receipt screenshot',
    screenshotHint: 'Choose an image showing your payment confirmation.',
    chooseScreenshot: 'Choose screenshot',
    removeScreenshot: 'Remove',
    submitOrder: 'Submit order',
    authRequired: 'Open the store through Telegram to place an order.',
    authFailed: 'Telegram could not be verified. Try again.',
    orderSent: 'Order submitted',
    orderSentHint: 'Your order is processed automatically.',
    orderId: 'Order ID',
    playerId: 'Player UID',
    done: 'Done',
    uploadRequired: 'Upload a receipt screenshot',
    serverError: 'The order could not be submitted. Try again later.',
    connectionError: 'The connection to the server was lost.',
    noSelection: 'Select a package first.',
    levelNote: 'Level-up packages can only be used once per account.',
    generalPass: 'General Level Up Pass',
    allLevels: 'All levels',
    faq: 'Frequently asked questions',
    faq1: 'How long does an order take?',
    faq1a: 'Totally 1-5 minutes. Our bot is Auto-TopUp.',
    faq2: 'Where can I find my UID?',
    faq2a: 'Open Free Fire, go to Profile, and copy the number below your avatar.',
    faq3: 'Which payments are accepted?',
    faq3a: 'Alif Mobi, Dushanbe City, and transfers from another bank.',
    connected: 'Telegram connected',
    openInTelegram: 'Open in Telegram',
    status: 'Status',
    pending: 'Pending',
    productDetails: 'Package details',
    close: 'Close',
  },
};

// Strings for the Telegram store and the Admin Panel live in translations.extra.ts.
(Object.keys(extraTranslations) as Language[]).forEach((lang) => Object.assign(translations[lang], extraTranslations[lang]));

function getStored(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function setStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The app remains usable for this session when storage is unavailable.
  }
}

function getTelegramApp(): TelegramWebApp | undefined {
  return window.Telegram?.WebApp;
}

function readOrders(): StoredOrder[] {
  try {
    const parsed: unknown = JSON.parse(getStored('almaz_orders', '[]'));
    return Array.isArray(parsed) ? parsed as StoredOrder[] : [];
  } catch {
    return [];
  }
}

// Ҷавоби серверро бо рӯйхати телефон муттаҳид мекунад
function mergeOrders(local: StoredOrder[], fresh: OrderView[]): StoredOrder[] {
  const byId = new Map(local.map((o) => [o.id, o]));
  const merged = fresh.map((o): StoredOrder => {
    const old = byId.get(o.id);
    return { ...o, pkg: old?.pkg ?? '', store: toStoreId(o.store), nickname: o.nickname || old?.nickname, payment: o.payment || old?.payment };
  });
  const ids = new Set(fresh.map((o) => o.id));
  return [...merged, ...local.filter((o) => !ids.has(o.id))];
}

function CategoryIcon({ category, size }: { category: string; size: number }) {
  if (category === 'diamonds') return <Gem size={size} />;
  if (category === 'uc') return <Coins size={size} />;
  if (category === 'packs') return <Gift size={size} />;
  if (category === 'wow') return <Sparkles size={size} />;
  if (category === 'lunite') return <Gem size={size} />;
  if (category === 'subscription') return <Crown size={size} />;
  if (category === 'coins') return <Coins size={size} />;
  if (category === 'bp') return <Ticket size={size} />;
  if (category === 'special') return <Gift size={size} />;
  if (category === 'golds') return <Coins size={size} />;
  if (category === 'passes') return <Ticket size={size} />;
  if (category === 'memberships') return <Ticket size={size} />;
  if (category === 'stars') return <Star size={size} />;
  if (category === 'premium') return <Crown size={size} />;
  return <BadgeCheck size={size} />;
}

function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = getStored('almaz_lang', 'tj');
    return saved === 'ru' || saved === 'en' ? saved : 'tj';
  });
  // Four stores share one shell. Category, selection and recipient are kept per store
  // so nothing chosen in one store leaks into the other.
  const [store, setStore] = useState<StoreId>('freefire');
  const [catalog, setCatalog] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [heroImages, setHeroImages] = useState<HeroImages>({ freefire: null, pubg: null, bloodstrike: null, oxide: null, wuwa: null, telegram: null });
  const [categoryByStore, setCategoryByStore] = useState<Record<StoreId, string>>({ freefire: 'diamonds', pubg: 'uc', bloodstrike: 'golds', oxide: 'coins', wuwa: 'lunite', telegram: 'stars' });
  // null — миқдор аз бастаҳои интихобшуда меояд; матн — муштарӣ худаш навиштааст
  const [customStars, setCustomStars] = useState<string | null>(null);
  const [starRate, setStarRate] = useState(STAR_RATE);
  const [selectionByStore, setSelectionByStore] = useState<Record<StoreId, Record<string, number>>>({ freefire: {}, pubg: {}, bloodstrike: {}, oxide: {}, wuwa: {}, telegram: {} });
  const [recipientByStore, setRecipientByStore] = useState<Record<StoreId, string>>({ freefire: '', pubg: '', bloodstrike: '', oxide: '', wuwa: '', telegram: '' });
  const [recents, setRecents] = useState<Record<StoreId, string[]>>(() => ({ freefire: readRecents('freefire'), pubg: readRecents('pubg'), bloodstrike: readRecents('bloodstrike'), oxide: readRecents('oxide'), wuwa: readRecents('wuwa'), telegram: readRecents('telegram') }));
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  // Апп бо менюи мағозаҳо (экрани асосӣ) кушода мешавад
  const [menuOpen, setMenuOpen] = useState(true);
  const [screen, setScreen] = useState<Screen>('catalog');
  const [uidError, setUidError] = useState('');
  const [uidChecking, setUidChecking] = useState(false);
  const [uidNickname, setUidNickname] = useState('');
  const [uidCheckError, setUidCheckError] = useState('');
  const [uidVerifiedFor, setUidVerifiedFor] = useState('');
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(() => getStored('almaz_hide_balance', '0') === '1');
  useEffect(() => { setStored('almaz_hide_balance', hideBalance ? '1' : '0'); }, [hideBalance]);
  const [ordersOpen, setOrdersOpen] = useState(() => new URLSearchParams(window.location.search).get('tgWebAppStartParam') === 'orders'
    || getTelegramApp()?.initDataUnsafe?.start_param === 'orders');
  const [needSubscribe, setNeedSubscribe] = useState(false);
  const [orders, setOrders] = useState<StoredOrder[]>(readOrders);
  const [orderStats, setOrderStats] = useState<OrderStats | undefined>(undefined);
  const [supportInitialView, setSupportInitialView] = useState<'home' | 'agent'>('home');
  const [animEnabled, setAnimEnabled] = useState(() => getStored('almaz_anim', '1') !== '0');
  useScrollReveal(animEnabled);
  useScrollLimit(animEnabled);
  const [musicEnabled, setMusicEnabled] = useState(() => getStored('almaz_music', '1') !== '0');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking');
  const [payableTotal, setPayableTotal] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [server, setServer] = useState('');
  const [currency, setCurrency] = useState(() => CURRENCIES.find((item) => item === getStored('almaz_currency', 'TJS')) ?? 'TJS');
  setShownCurrency(currency);
  useEffect(() => { setStored('almaz_currency', currency); }, [currency]);

  const t = (key: string): string => translations[language][key] ?? key;
  const tgApp = getTelegramApp();
  const initData = tgApp?.initData?.trim() ?? '';
  // Тугмаи «Дастгирӣ»-и бот аппро бо startapp=support мекушояд
  const [supportOpen, setSupportOpen] = useState(() => {
    const unsafe = (tgApp as { initDataUnsafe?: { start_param?: string } } | undefined)?.initDataUnsafe;
    return (unsafe?.start_param || new URLSearchParams(window.location.search).get('tgWebAppStartParam')) === 'support';
  });
  const supportUnread = useUnreadSupport(ASTJ_API, initData, supportOpen);
  // Тугмаҳои «Пуркунӣ» ва «Интиқол»-и /profile аппро бо startapp мекушоянд
  const [profile, setProfile] = useState<ProfileView | null>(() => {
    const param = (tgApp as { initDataUnsafe?: { start_param?: string } } | undefined)?.initDataUnsafe?.start_param
      || new URLSearchParams(window.location.search).get('tgWebAppStartParam');
    return param === 'topup' || param === 'transfer' ? param : null;
  });
  const { balance, setBalance, refresh: refreshBalance } = useBalance(initData, authStatus === 'ready', menuOpen);
  // Агар ҷавоб гум шавад ва корбар дубора пахш кунад, пул ду бор гирифта намешавад
  const balanceRequest = useRef({ key: '', id: '' });
  const [focusOrder, setFocusOrder] = useState<string | null>(null);
  const [supportOrder, setSupportOrder] = useState<string | null>(null);
  const syncOrders = (fresh: OrderView[]) => {
    const next = mergeOrders(readOrders(), fresh);
    setOrders(next);
    setStored('almaz_orders', JSON.stringify(next));
  };
  const openSupport = (view: 'home' | 'agent' = 'home') => { setOrdersOpen(false); setSettingsOpen(false); setSupportInitialView(view); setSupportOpen(true); };
  const isTelegram = store === 'telegram';
  const isBloodStrike = store === 'bloodstrike';
  const category = categoryByStore[store];
  const selection = selectionByStore[store];
  const uid = recipientByStore[store];
  const setUid = (value: string): void => {
    setRecipientByStore((current) => ({ ...current, [store]: value }));
    setUidNickname('');
    setUidVerifiedFor('');
    setUidCheckError('');
    setUidError('');
    setUidChecking(false);
  };
  const setCategory = (value: string): void => setCategoryByStore((current) => ({ ...current, [store]: value }));

  const applyCatalog = (payload: CatalogPayload): void => {
    if (payload.starRate) setStarRate(payload.starRate);
    setCatalog(payload.products);
    setHeroImages(payload.hero);
  };

  useEffect(() => {
    if (screen !== 'uid' || store === 'telegram') return;
    const normalized = uid.trim();
    if (!isPlayerId(store, normalized)) {
      setUidChecking(false);
      setUidNickname('');
      setUidVerifiedFor('');
      setUidCheckError('');
      return;
    }
    const controller = new AbortController();
    setUidChecking(true);
    setUidNickname('');
    setUidVerifiedFor('');
    setUidCheckError('');
    const timeout = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(`${ASTJ_API}/api/check-uid`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: normalized, game: store, server }),
            signal: controller.signal,
          });
          const result: unknown = await response.json().catch(() => null);
          if (controller.signal.aborted) return;
          if (!response.ok || !isRecord(result) || result['success'] !== true) {
            setUidCheckError('ⓘ Аккаунт ёфт нашуд. Лутфан дурустии UID-ро санҷед.');
            return;
          }
          const nestedData = isRecord(result['data']) ? result['data'] : null;
          const nestedResult = isRecord(result['result']) ? result['result'] : null;
          const nickname = String(result['nickname'] || result['name'] || result['player_name'] || result['username'] ||
            nestedData?.['nickname'] || nestedData?.['name'] || nestedData?.['player_name'] ||
            nestedResult?.['nickname'] || '').trim();
          if (!nickname) {
            setUidCheckError('ⓘАккаунт ёфт нашуд. Лутфан дурустии UID-ро санҷед.');
            return;
          }
          setUidNickname(nickname);
          setUidVerifiedFor(normalized);
        } catch {
          if (!controller.signal.aborted) {
            setUidCheckError('ⓘ Аккаунт ёфт нашуд. Лутфан дурустии UID-ро санҷед.');
          }
        } finally {
          if (!controller.signal.aborted) setUidChecking(false);
        }
      })();
    }, 700);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [screen, store, uid, server]);

  useEffect(() => {
    let active = true;
    void fetchCatalog().then((payload) => {
      if (active && payload) applyCatalog(payload);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const app = getTelegramApp();
    app?.ready();
    app?.expand();
    if (!app?.initData?.trim()) {
      setAuthStatus('missing');
      return;
    }
    let active = true;
    fetch(`${ASTJ_API}/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: app.initData.trim() }),
    })
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!active) return;
        if (response.ok && isRecord(result) && result['success'] === true) {
          setAuthStatus('ready');
          // The server decides who the administrator is; every admin request is verified again there.
          setIsAdmin(result['is_admin'] === true);
          setNeedSubscribe(result['subscribed'] === false);
          // Забони дар бот интихобшуда; интихоби дастии апп то ивази забони бот мемонад
          const botLang = result['lang'];
          if ((botLang === 'tj' || botLang === 'ru' || botLang === 'en') && botLang !== getStored('almaz_bot_lang', '')) {
            setStored('almaz_bot_lang', botLang);
            setLanguage(botLang);
          }
        } else {
          setAuthStatus('failed');
        }
      })
      .catch(() => {
        if (active) setAuthStatus('failed');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'tj' ? 'tg' : language;
    setStored('almaz_lang', language);
  }, [language]);

  useEffect(() => {
    setStored('almaz_anim', animEnabled ? '1' : '0');
  }, [animEnabled]);

  useEffect(() => {
    setStored('almaz_music', musicEnabled ? '1' : '0');

    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.35;

    if (!musicEnabled) {
      audio.pause();
      return;
    }

    let active = true;
    let playbackStarted = false;

    const removeStartListeners = () => {
      window.removeEventListener('scroll', tryPlay);
      window.removeEventListener('touchmove', tryPlay);
    };

    const tryPlay = () => {
      if (!active || playbackStarted) return;

      void audio.play().then(() => {
        if (!active) return;
        playbackStarted = true;
        removeStartListeners();
      }).catch(() => undefined);
    };

    tryPlay();
    window.addEventListener('scroll', tryPlay, { passive: true });
    window.addEventListener('touchmove', tryPlay, { passive: true });

    return () => {
      active = false;
      removeStartListeners();
    };
  }, [musicEnabled]);

  const storeProducts = useMemo(() => catalog.filter((product) => product.store === store).sort((a, b) => a.sort - b.sort), [catalog, store]);
  const categories = STORE_CATEGORIES[store];

  let selectedItems = useMemo(() => storeProducts
    .filter((product) => (selection[product.key] ?? 0) > 0)
    .map((product) => ({ product, quantity: selection[product.key] ?? 1 })), [storeProducts, selection]);

  const typedStars = isTelegram && customStars !== null ? Number(customStars) : null;
  if (typedStars !== null && isStarAmount(typedStars)) selectedItems = [{ product: customStarsProduct(typedStars, starRate), quantity: 1 }, ...selectedItems];
  const starLines = selectedItems.filter(({ product }) => product.category === 'stars');
  const starSum = starLines.reduce((sum, { product, quantity }) => sum + starsInPack(product) * quantity, 0);
  const starValue = customStars ?? (starSum ? String(starSum) : '');
  // Нархи бастаҳо аз каталог; миқдори дастнавиш аз рӯи курс
  const starTotal = orderTotal(starLines);
  const onStarAmount = (value: string): void => {
    setCustomStars(value);
    setSelectionByStore((current) => ({
      ...current,
      telegram: Object.fromEntries(Object.entries(current.telegram).filter(([key]) => storeProducts.find((item) => item.key === key)?.category !== 'stars')),
    }));
  };
  const total = orderTotal(selectedItems);
  const hasSelection = selectedItems.length > 0;
  const currentCategoryProducts = storeProducts.filter((product) => product.category === category);
  const effectiveTotal = payableTotal ?? total;
const totalLabel = showPrice(payment === 'balance' ? total : effectiveTotal);

  const showToast = (message: string): void => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  };

  const setSelectionForProduct = (key: string, nextQuantity: number): void => {
    // Пахши бастаи Stars миқдори дастнавишро иваз мекунад
    if (storeProducts.find((item) => item.key === key)?.category === 'stars') setCustomStars(null);
    setSelectionByStore((current) => ({ ...current, [store]: applySelection(storeProducts, current[store], key, nextQuantity) }));
  };

  const openStoreMenu = (): void => {
    setScreen('catalog');
    setMenuOpen(true);
    window.scrollTo(0, 0);
  };

  const enterStore = (next: StoreId): void => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
    if (next === store && screen === 'catalog') return;
    setStore(next);
    setUidNickname('');
    setPayableTotal(null);
    setCustomStars(null);
    setPayment(null);
    setError('');
    setUidError('');
    setUidChecking(false);
    setUidCheckError('');
    setUidVerifiedFor('');
    setOrdersOpen(false);
    setScreen('catalog');
  };

  const checkSubscription = async (): Promise<boolean> => {
    try {
      const response = await fetch(`${ASTJ_API}/auth`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData }) });
      const result: unknown = await response.json();
      const ok = isRecord(result) && result['success'] === true && result['subscribed'] !== false;
      if (ok) setNeedSubscribe(false);
      return ok;
    } catch {
      return false;
    }
  };

  const quotePrice = async (price: number): Promise<number> => {
    try {
      const qRes = await fetch(`${ASTJ_API}/api/quote-price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price }),
      });
      const qData = await qRes.json().catch(() => null);
      return qData?.ok && typeof qData.price === 'number' ? qData.price : price;
    } catch {
      return price;
    }
  };

  // «Такрор»: ҳамон бастаҳо ва ҳамон қабулкунанда, рост ба интихоби пардохт
  const repeatOrder = async (orderId: string): Promise<void> => {
    const past = orders.find((item) => item.id === orderId);
    if (!past?.items?.length) return;
    const next = toStoreId(past.store);
    const shelf = catalog.filter((product) => product.store === next);
    const picked: Record<string, number> = {};
    let stars: number | null = null;
    for (const item of past.items) {
      if (item.key === STAR_KEY && next === 'telegram' && isStarAmount(item.qty)) stars = item.qty;
      else {
        const product = shelf.find((entry) => entry.key === item.key);
        if (!product) {
          showToast(t('repeatGone'));
          return;
        }
        picked[item.key] = Math.min(Math.max(1, item.qty), maxQuantity(product));
      }
    }
    const lines = shelf.filter((product) => picked[product.key]).map((product) => ({ product, quantity: picked[product.key] }));
    if (stars !== null) lines.unshift({ product: customStarsProduct(stars, starRate), quantity: 1 });
    const recipient = next === 'telegram' ? normalizeUsername(past.uid) : past.uid;
    const nickname = next === 'telegram' ? '' : past.nickname || '';
    setOrdersOpen(false);
    setFocusOrder(null);
    setStore(next);
    setSelectionByStore((current) => ({ ...current, [next]: picked }));
    setRecipientByStore((current) => ({ ...current, [next]: recipient }));
    setCustomStars(stars === null ? null : String(stars));
    setUidNickname(nickname);
    setUidVerifiedFor(nickname ? recipient : '');
    setUidCheckError('');
    setUidError('');
    setError('');
    setPayment(null);
    if (next === 'wuwa') setServer(past.server || '');
    setPayableTotal(await quotePrice(orderTotal(lines)));
    setMenuOpen(false);
    // Бе сервер пардохт намешавад
    setScreen(next === 'wuwa' && !past.server ? 'uid' : 'payment');
    window.scrollTo(0, 0);
  };

  const continueFromCatalog = (): void => {
    if (isTelegram && customStars && !isStarAmount(Number(customStars))) {
      showToast(starError(language));
      return;
    }
    if (!hasSelection) {
      showToast(t('noSelection'));
      return;
    }
    setError('');
    setScreen('uid');
  };

  const continueFromUid = async (): Promise<void> => {
    if (isTelegram) {
      const username = normalizeUsername(uid);
      if (!username) {
        setUidError(t('tgUserRequired'));
        return;
      }
      if (!isValidUsername(username)) {
        setUidError(t('tgUserInvalid'));
        return;
      }
      setUid(username);
    } else {
      const normalized = uid.trim();
      if (!isPlayerId(store, normalized)) {
        setUidError(t('uidRange').replace('{max}', String(maxIdLength(store))));
        return;
      }
      // Дар Blood Strike ва Oxide ник ихтиёрӣ аст: наёбад ҳам фармоиш пеш меравад
      if (!nicknameOptional(store) && (uidChecking || !uidNickname || uidVerifiedFor !== normalized)) {
        setUidError('Аввал интизор шавед, то никнейми аккаунт тасдиқ шавад.');
        return;
      }
    }

    if (store === 'wuwa' && !server) {
      setUidError(t('serverRequired'));
      return;
    }

    setUidError('');
    setError('');
    setPayableTotal(await quotePrice(total));
    setPayment(null);
    setScreen('payment');
  };

  const choosePayment = (method: PaymentMethod): void => {
    setPayment(method);
    setError('');
  };

  const openBotChat = (): void => {
    const app = getTelegramApp();
    app?.openTelegramLink?.(BOT_LINK);
    app?.close?.();
  };

  const showChatPopup = (title: string, message: string, onDone: () => void): void => {
    const app = getTelegramApp();
    if (app?.showPopup && app.isVersionAtLeast?.('6.2')) {
      app.showPopup({ title, message, buttons: [{ id: 'chat', type: 'default', text: t('toChat') }] }, onDone);
      return;
    }
    window.alert(`${title}\n\n${message}`);
    onDone();
  };

  const showNotice = (title: string, message: string, onDone: () => void): void => {
    const app = getTelegramApp();
    if (app?.showPopup && app.isVersionAtLeast?.('6.2')) {
      app.showPopup({ title, message, buttons: [{ id: 'ok', type: 'default', text: 'OK' }] }, onDone);
      return;
    }
    window.alert(`${title}\n\n${message}`);
    onDone();
  };

  // Садои кӯтоҳи «фармоиш қабул шуд»: ду нота, бе файли иловагӣ
  const soundRef = useRef<AudioContext | null>(null);
  const unlockSound = (): void => {
    try {
      soundRef.current ??= new AudioContext();
      void soundRef.current.resume();
    } catch { /* садо дастгирӣ намешавад */ }
  };
  const playOrderSound = (): void => {
    const ctx = soundRef.current;
    if (!ctx) return;
    [[880, 0], [1318.5, 0.12]].forEach(([frequency, delay]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + delay;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.25, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  };

  const continueFromPayment = async (): Promise<void> => {
    if (submitting) return;
    if (!payment) {
      setError(t('paymentRequired'));
      return;
    }
    if (!initData || authStatus !== 'ready') {
      setError(authStatus === 'failed' ? t('authFailed') : t('authRequired'));
      return;
    }
    setError('');
    setSubmitting(true);
    unlockSound();
    const recipient = isTelegram ? normalizeUsername(uid) : uid.trim();
    const fromBalance = payment === 'balance';
    if (fromBalance) {
      const key = JSON.stringify([store, recipient, server, selectedItems.map(({ product, quantity }) => [product.key, quantity]), customStars]);
      if (balanceRequest.current.key !== key) balanceRequest.current = { key, id: newRequestId() };
    }
    try {
      const app = getTelegramApp();
      // Бот бояд ба муштарӣ навишта тавонад
      if (!fromBalance && app?.requestWriteAccess && app.isVersionAtLeast?.('6.9') && app.initDataUnsafe?.user?.allows_write_to_pm !== true) {
        await new Promise<void>((resolve) => app.requestWriteAccess?.(() => resolve()));
      }
      const response = await fetch(`${ASTJ_API}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData,
          payment,
          ...(fromBalance ? { request_id: balanceRequest.current.id } : {}),
          order: {
            uid: isTelegram ? `@${recipient}` : recipient,
            price: money(effectiveTotal),
            service_type: store,
            ...(isTelegram ? { recipient_username: recipient } : {}),
            nickname: isTelegram ? '' : uidNickname,
            ...(store === 'wuwa' ? { server } : {}),
            // The server prices these items itself from its own catalog.
            items: selectedItems.map(({ product, quantity }) => ({ key: product.key, qty: product.key === STAR_KEY ? Number(customStars) : quantity })),
          },
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !isRecord(result) || result['success'] !== true) {
        const code = isRecord(result) ? result['code'] : '';
        if (code === 'not_subscribed') {
          setNeedSubscribe(true);
        } else if (code === 'price_mismatch') {
          const fresh = await fetchCatalog();
          if (fresh) applyCatalog(fresh);
          setPayableTotal(null);
          setError(t('priceChanged'));
        } else if (code === 'bot_unreachable') {
          showChatPopup(t('botTitle'), t('botText'), openBotChat);
        } else if (code === 'no_money') {
          void refreshBalance();
          setError(WALLET_TEXT[language].errors.no_money);
        } else {
          setError(t(code === 'too_many' ? 'tooMany' : code === 'busy' ? 'busyAmount' : 'serverError'));
        }
        return;
      }
      const order: StoredOrder = {
        id: String(result['order_id']),
        // Telegram orders keep "@username" in the legacy uid field so older parts of the backend keep working.
        uid: isTelegram ? `@${recipient}` : recipient,
        pkg: selectedItems.map(({ product }) => product.key).join(','),
        pkgName: selectedItems.map(({ product, quantity }) => product.key === STAR_KEY ? product.name[language] : `${product.name[language]} × ${quantity}`).join(', '),
        price: `${money(Number(result['price']))} TJS`,
        status: 'pending',
        date: new Date().toISOString(),
        store,
        items: selectedItems.map(({ product, quantity }) => ({ key: product.key, qty: product.key === STAR_KEY ? Number(customStars) : quantity })),
        ...(store === 'wuwa' ? { server } : {}),
        nickname: String(result['nickname'] || ''),
        payment,
      };
      const nextOrders = [order, ...readOrders().filter((item) => item.id !== order.id)];
      setOrders(nextOrders);
      setStored('almaz_orders', JSON.stringify(nextOrders));
      // Recipients are remembered only after the server accepted the order.
      const nextRecents = addRecent(recents[store], recipient);
      setRecents((current) => ({ ...current, [store]: nextRecents }));
      saveRecents(store, nextRecents);
      playOrderSound();
      if (fromBalance) {
        balanceRequest.current = { key: '', id: '' };
        setBalance(Number(result['balance']));
        showNotice(WALLET_TEXT[language].paidTitle, WALLET_TEXT[language].paidText, () => {
          resetOrder();
          setOrdersOpen(true);
        });
        return;
      }
      showChatPopup(t('createdTitle'), t('createdText'), () => {
        resetOrder();
        openBotChat();
      });
    } catch {
      setError(t('connectionError'));
    } finally {
      setSubmitting(false);
    }
  };

  const clearSavedIds = (): void => {
    (Object.keys(RECENT_KEYS) as StoreId[]).forEach((id) => saveRecents(id, []));
    setRecents({ freefire: [], pubg: [], bloodstrike: [], oxide: [], wuwa: [], telegram: [] });
  };

  const shareStore = (): void => {
    const link = `https://t.me/share/url?url=${encodeURIComponent(BOT_LINK)}&text=${encodeURIComponent('AlmazStoreTJ')}`;
    const app = getTelegramApp();
    if (app?.openTelegramLink) app.openTelegramLink(link);
    else window.open(link, '_blank', 'noopener');
  };

  const resetOrder = (): void => {
    setSelectionByStore((current) => ({ ...current, [store]: {} }));
    setUid('');
    setPayableTotal(null);
    setCustomStars(null);
    setPayment(null);
    setError('');
    setUidError('');
    setScreen('catalog');
  };

  const stepBack = (): void => {
    if (screen === 'uid') setScreen('catalog');
    if (screen === 'payment') setScreen('uid');
  };

  const heroImage = heroImages[store];
  const isPubg = store === 'pubg';
  const brandSub = t(isTelegram ? 'tgBrandSub' : isPubg ? 'pubgBrandSub' : isBloodStrike ? 'bloodstrikeBrandSub' : store === 'oxide' ? 'oxideBrandSub' : store === 'wuwa' ? 'wuwaBrandSub' : 'brandSub');
  const hero = isTelegram
    ? { eyebrow: 'tgHeroEyebrow', title: 'tgHeroTitle', sub: 'tgHeroSub', caption: 'tgHeroCaption' }
    : isPubg
      ? { eyebrow: 'pubgHeroEyebrow', title: 'pubgHeroTitle', sub: 'pubgHeroSub', caption: 'pubgHeroCaption' }
      : isBloodStrike
        ? { eyebrow: 'bloodstrikeHeroEyebrow', title: 'bloodstrikeHeroTitle', sub: 'bloodstrikeHeroSub', caption: 'bloodstrikeHeroCaption' }
        : store === 'oxide'
          ? { eyebrow: 'oxideHeroEyebrow', title: 'oxideHeroTitle', sub: 'oxideHeroSub', caption: 'oxideHeroCaption' }
          : store === 'wuwa'
            ? { eyebrow: 'wuwaHeroEyebrow', title: 'wuwaHeroTitle', sub: 'wuwaHeroSub', caption: 'wuwaHeroCaption' }
            : { eyebrow: 'heroEyebrow', title: 'heroTitle', sub: 'heroSub', caption: 'heroCaption' };
  const packSections = category === 'packs'
    ? PACK_GROUPS.map((group) => ({ group, items: currentCategoryProducts.filter((product) => packGroupOf(product) === group) })).filter((section) => section.items.length > 0)
    : [];
  const renderCard = (product: Product) => <ProductCard key={product.key} product={product} language={language} t={t} quantity={selection[product.key] ?? 0} onSelect={setSelectionForProduct} />;

  const navIndex = supportOpen ? 2 : profile ? 3 : ordersOpen ? 1 : settingsOpen ? -1 : screen === 'catalog' ? 0 : -1;

  return (
    <div className={`app-shell store-${store}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      
      <audio ref={audioRef} src={assetUrl('freefire-bg.mp3')} preload="auto" loop aria-hidden="true" />
      <header className="site-header">
        <UserBadge language={language} admin={isAdmin} adminLabel={t('adminPanel')} />
        <div className="header-actions">
          {!menuOpen && <span className={`auth-status ${authStatus}`}><span className="status-dot" />{authStatus === 'ready' ? t('connected') : t('openInTelegram')}</span>}
          <select className="language-select" value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={t('language')}>
            <option value="tj">TJ</option><option value="ru">RU</option><option value="en">EN</option>
          </select>
          <button className="icon-button" type="button" onClick={() => setSettingsOpen(true)} aria-label={t('settings')}><Settings size={19} /></button>
        </div>
      </header>

      <main className="main-content">
        {menuOpen && <StoreMenu t={t} language={language} onSelect={enterStore} onAgent={() => openSupport('agent')} balance={balance} hideBalance={hideBalance} onTopup={() => setProfile('topup')} onTransfer={() => setProfile('transfer')} />}
        {!menuOpen && screen === 'catalog' && <>
          <section className="hero-section" key={`hero-${store}`}>
            <div className="hero-copy">
              <p className="eyebrow"><Sparkles size={14} /> {t(hero.eyebrow)}</p>
              <h1>{t(hero.title)}</h1>
              <p className="hero-subtitle">{t(hero.sub)}</p>
              <p className="hero-caption">{t(hero.caption)}</p>
              <div className="hero-actions">
                <button className="primary-button store-switch" type="button" onClick={openStoreMenu}><House size={20} /> {t('changeStore')}</button>
                <span className="secure-note"><ShieldCheck size={15} /> {authStatus === 'ready' ? t('connected') : t('openInTelegram')}</span>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true"><div className="hero-ring" />
              {heroImage
                ? <img className="hero-custom" src={resolveImage(heroImage)} alt="" />
                : isTelegram
                  ? <div className="hero-placeholder"><Send size={72} strokeWidth={1.8} /><span className="hero-placeholder-star"><Star size={26} /></span></div>
                  : <img src={assetUrl(isPubg ? 'stores/pubg.webp' : isBloodStrike ? 'stores/bloodstrike.webp' : store === 'oxide' ? 'products/oxide/hero.webp' : store === 'wuwa' ? 'products/wuwa/hero.webp' : 'ff-icon.png')} alt="" />}
            <span className="hero-chip">{isTelegram ? <Send size={14} /> : isPubg ? <Coins size={14} /> : isBloodStrike ? <Sparkles size={14} /> : <Gem size={14} />} ASTJ</span></div>
          </section>

          <section className="catalog-section" aria-labelledby="catalog-title" key={`catalog-${store}`}>
            <div className="section-heading"><div><p className="eyebrow muted"><PanelTop size={14} /> {t('productDetails')}</p><h2 id="catalog-title">{t(category)}</h2></div><span className="selection-count">{selectedItems.length} {t('selected').toLowerCase()}</span></div>
            <div className={`category-tabs cols-${categories.length}`} role="tablist" aria-label={t('productDetails')}>
              {categories.map((item) => <button key={item} className={`category-tab ${category === item ? 'active' : ''}`} type="button" role="tab" aria-selected={category === item} onClick={() => setCategory(item)}><span className="category-icon"><CategoryIcon category={item} size={18} /></span><span>{t(item)}</span></button>)}
            </div>
            {category === 'levelUp' && <div className="level-note"><Info size={16} /><span>{t('levelNote')}</span></div>}
            {category === 'premium' && <div className="level-note premium-note"><Info size={16} /><span>{t('premiumNote')}</span></div>}
            {isTelegram && category === 'stars' && <StarAmount language={language} value={starValue} total={starTotal} rate={starRate} currency={t('currency')} onChange={onStarAmount} />}
            {category === 'packs' ? <>
              <div className="pack-nav">{packSections.map(({ group }) => <button key={group} type="button" onClick={() => document.getElementById(`pack-${group}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{t(group)}</button>)}</div>
              {packSections.map(({ group, items }) => <section className="pack-section" id={`pack-${group}`} key={group}>
                <h3 className="pack-title"><span>{t(group)}</span><small>{items.length}</small></h3>
                <div className="product-grid">{items.map(renderCard)}</div>
              </section>)}
            </> : <div className="product-grid">{currentCategoryProducts.map(renderCard)}</div>}
          </section>
          <section className="trust-strip"><div><ShieldCheck size={20} /><span><strong>{t('connected')}</strong><small>{brandSub}</small></span></div><div><WalletCards size={20} /><span><strong>{t('payAlif')}</strong><small>{t('payDC')}</small></span></div><div role="button" tabIndex={0} onClick={() => openSupport()}><Headphones size={20} /><span><strong>{t('support')}</strong><small>{t('openSupport')}</small></span></div></section>
        </>}

        {!menuOpen && screen !== 'catalog' && <OrderScreen balance={balance} baseTotal={total} screen={screen} store={store} recents={recents[store]} submitting={submitting} t={t} language={language} selectedItems={selectedItems} totalLabel={totalLabel} exactTjs={String(effectiveTotal)} server={server} setServer={setServer} uid={uid} uidError={uidError} uidChecking={uidChecking} uidNickname={uidNickname} uidCheckError={uidCheckError} uidVerifiedFor={uidVerifiedFor} payment={payment} error={error} setUid={setUid} onBack={stepBack} onUidContinue={continueFromUid} onPaymentSelect={choosePayment} onPaymentContinue={continueFromPayment} />}

      </main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        
        <span className="nav-pill" aria-hidden="true" style={{ transform: `translateX(calc(${Math.max(navIndex, 0)} * (100% + 4px)))`, opacity: navIndex < 0 ? 0 : 1 }} />
        <button type="button" className={navIndex === 0 ? 'active' : ''} onClick={() => { if (ordersOpen || settingsOpen || supportOpen || profile) { setProfile(null); setOrdersOpen(false); setSettingsOpen(false); setSupportOpen(false); } else { setMenuOpen(false); setScreen('catalog'); } }}>{menuOpen ? <House size={19} /> : isTelegram ? <Send size={19} /> : isPubg ? <Coins size={19} /> : isBloodStrike ? <Sparkles size={19} /> : store === 'oxide' ? <Coins size={19} /> : store === 'wuwa' ? <Sparkles size={19} /> : <Gem size={19} />}<span>{menuOpen ? t('home') : isTelegram ? STORE_LABELS.telegram : isPubg ? 'UC' : isBloodStrike ? 'Golds' : store === 'oxide' ? 'Coins' : store === 'wuwa' ? 'Lunite' : t('diamonds')}</span></button>
        <button type="button" className={navIndex === 1 ? 'active' : ''} onClick={() => { setProfile(null); setSettingsOpen(false); setSupportOpen(false); setFocusOrder(null); setOrdersOpen(true); }}><Package size={19} /><span>{t('orders')}</span></button>
        <button type="button" className={navIndex === 2 ? 'active' : ''} onClick={() => { setProfile(null); openSupport(); }}><MessageCircle size={19} />{supportUnread && <i className="nav-dot" />}<span>{t('support')}</span></button>
        <button type="button" className={navIndex === 3 ? 'active' : ''} onClick={() => { setOrdersOpen(false); setSettingsOpen(false); setSupportOpen(false); setProfile('main'); }}><UserRound size={19} /><span>{t('profile')}</span></button>
      </nav>

      {hasSelection && !menuOpen && screen === 'catalog' && <div className="checkout-dock"><div><small>{t('orderSummary')}</small><strong>{selectedItems.length} · {totalLabel}</strong></div><button className="primary-button compact" type="button" onClick={continueFromCatalog}>{t('continue')} <ArrowRight size={16} /></button></div>}

      {ordersOpen && <OrdersPanel api={ASTJ_API} initData={initData} language={language} orders={orders} stats={orderStats} onStats={setOrderStats} focusId={focusOrder} onClose={() => { setOrdersOpen(false); setFocusOrder(null); }} onNewOrder={() => { setOrdersOpen(false); setFocusOrder(null); setMenuOpen(false); resetOrder(); }} onProblem={(id) => { setSupportOrder(id); openSupport(); }} onSync={syncOrders} onRepeat={(id) => void repeatOrder(id)} />}
      {supportOpen && <SupportPanel api={ASTJ_API} initData={initData} language={language} orderId={supportOrder} initialView={supportInitialView} onClose={() => { setSupportOpen(false); setSupportOrder(null); }} />}
      {settingsOpen && <SettingsPanel hideBalance={hideBalance} setHideBalance={setHideBalance} onClearIds={clearSavedIds} currency={currency} setCurrency={setCurrency} onSupport={() => openSupport()} language={language} t={t} musicEnabled={musicEnabled} animEnabled={animEnabled} setAnimEnabled={setAnimEnabled} openFaq={openFaq} setLanguage={setLanguage} setMusicEnabled={setMusicEnabled} setOpenFaq={setOpenFaq} onClose={() => setSettingsOpen(false)} />}
      {profile && <Profile initData={initData} language={language} balance={balance} hideBalance={hideBalance} onShare={shareStore} initialView={profile} isAdmin={isAdmin} onBalance={setBalance} onRefresh={refreshBalance} onAdmin={() => { setProfile(null); setAdminOpen(true); }} onOrders={() => { setProfile(null); setFocusOrder(null); setOrdersOpen(true); }} onClose={() => setProfile(null)} onTopupSent={(price) => { const text = WALLET_TEXT[language]; showChatPopup(text.createdTitle, text.createdText.replace('{amount}', price.toFixed(2)), () => { setProfile(null); openBotChat(); }); }} />}
      {adminOpen && isAdmin && <AdminPanel t={t} language={language} initData={initData} catalog={catalog} heroImages={heroImages} onCatalog={applyCatalog} onClose={() => setAdminOpen(false)} />}
      <ReviewModal api={ASTJ_API} initData={initData} t={t} paused={adminOpen || screen === 'payment'} />
      {needSubscribe && <SubscribeGate language={language} onCheck={checkSubscription} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

type ProductCardProps = { product: Product; language: Language; t: (key: string) => string; quantity: number; onSelect: (key: string, quantity: number) => void };

function ProductCard({ product, language, t, quantity, onSelect }: ProductCardProps) {
  const selected = quantity > 0;
  const limit = maxQuantity(product);
  const display = priceDisplay(product, quantity || 1);
  return <article className={`product-card ${selected ? 'selected' : ''}`}>
    <button className="product-main" type="button" onClick={() => onSelect(product.key, selected ? 0 : 1)} aria-pressed={selected}>
      <div className="product-visual"><img src={resolveImage(product.image)} alt="" /><span className="product-tag"><CategoryIcon category={product.category} size={12} /></span>{product.key === 'd341' && <span className="popular-tag">{t('popular')}</span>}{display.percent !== null && <span className="discount-tag" title={t('savings')}>−{formatPercent(display.percent)}%</span>}</div>
      <div className="product-info"><h3>{product.name[language]}</h3><p>{product.description[language]}</p>{display.original !== null && <span className="price-compare">{showPrice(display.original)}</span>}<strong className={display.original !== null ? 'price-sale' : ''}>{showPrice(display.price)}</strong></div>
      <span className={`select-mark ${selected ? 'checked' : ''}`}>{selected ? <Check size={15} /> : <PlusIcon />}</span>
    </button>
    {selected && limit > 1 && <div className="quantity-control" aria-label={`${product.name[language]} ${t('quantity')}`}><button type="button" onClick={() => onSelect(product.key, quantity - 1)} aria-label="Decrease quantity">−</button><span>{quantity}</span><button type="button" disabled={quantity >= limit} onClick={() => onSelect(product.key, quantity + 1)} aria-label="Increase quantity">+</button></div>}
  </article>;
}

function PlusIcon() {
  return <span className="plus-icon">+</span>;
}

type OrderScreenProps = { balance: number | null; baseTotal: number;
  screen: Exclude<Screen, 'catalog' | 'confirmation'>;
  store: StoreId;
  recents: string[];
  submitting: boolean;
  t: (key: string) => string;
  language: Language;
  selectedItems: { product: Product; quantity: number }[];
  totalLabel: string;
  exactTjs: string;
  server: string;
  setServer: (value: string) => void;
  uid: string;
  uidError: string;
  uidChecking: boolean;
  uidNickname: string;
  uidCheckError: string;
  uidVerifiedFor: string;
  payment: PaymentMethod | null;
  error: string;
  setUid: (value: string) => void;
  onBack: () => void;
  onUidContinue: () => void | Promise<void>;
  onPaymentSelect: (method: PaymentMethod) => void;
  onPaymentContinue: () => void;
};

function OrderScreen({ balance, baseTotal, screen, store, recents, submitting, t, language, selectedItems, totalLabel, exactTjs, server, setServer, uid, uidError, uidChecking, uidNickname, uidCheckError, uidVerifiedFor, payment, error, setUid, onBack, onUidContinue, onPaymentSelect, onPaymentContinue }: OrderScreenProps) {
  const step = screen === 'uid' ? 1 : 2;
  const isTelegram = store === 'telegram';
  const isBloodStrike = store === 'bloodstrike';
  const wallet = WALLET_TEXT[language];
  const enough = balance !== null && toDirams(balance) >= toDirams(baseTotal);
  return <section className="order-screen"><div className="order-header"><button className="back-button" type="button" onClick={onBack}><ArrowLeft size={18} /> {t('back')}</button><span className="step-count">0{step} / 03</span></div><div className="order-layout"><div className="order-copy"><p className="eyebrow"><Sparkles size={14} /> {t('orderSummary')}</p><h1>{screen === 'uid' ? t(isTelegram ? 'tgUserTitle' : 'uidTitle') : t('paymentTitle')}</h1><p>{screen === 'uid' ? t(isTelegram ? 'tgUserHint' : store === 'pubg' ? 'pubgUidHint' : isBloodStrike ? 'bloodstrikeUidHint' : store === 'oxide' ? 'oxideUidHint' : store === 'wuwa' ? 'wuwaUidHint' : 'uidHint') : t('paymentHint')}</p><div className="order-summary-card"><div className="summary-label"><Clipboard size={15} /> {t('orderSummary')}</div>{screen === 'payment' ? [
    [t('rowService'), STORE_LABELS[store]],
    [t('rowPack'), selectedItems.map(({ product, quantity }) => product.key === STAR_KEY ? product.name[language] : `${product.name[language]} × ${quantity}`).join(', ')],
    [t('rowRecipient'), isTelegram ? `@${normalizeUsername(uid)}` : uid],
    ...(store === 'wuwa' ? [[t('serverLabel'), server]] : []),
    ...(!isTelegram && uidNickname ? [[t('rowNickname'), uidNickname]] : []),
    [t('rowPrice'), showPrice(selectedItems.reduce((sum, { product, quantity }) => sum + lineTotal(product, quantity), 0))],
  ].map(([label, value]) => <div className="summary-line summary-detail" key={label}><span>{label}</span><strong>{value}</strong></div>) : selectedItems.map(({ product, quantity }) => <div className="summary-line" key={product.key}><span>{product.name[language]} × {quantity}</span><strong>{showPrice(lineTotal(product, quantity))}</strong></div>)}<div className="summary-total"><span>{t('total')}</span><strong>{totalLabel}</strong></div></div></div><div className="order-card">
    {screen === 'uid' && <div className="form-stack"><label className="field-label" htmlFor="player-uid">{isTelegram ? t('tgUserLabel') : 'UID'}</label><div className={`input-wrap ${uidError ? 'has-error' : ''}`}>{isTelegram ? <AtSign size={18} /> : <UserRound size={18} />}{isTelegram ? <input id="player-uid" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={60} value={uid} onChange={(event) => setUid(event.target.value.replace(/\s/g, ''))} placeholder={t('tgUserPlaceholder')} autoFocus /> : <input id="player-uid" inputMode={store === 'oxide' ? 'text' : 'numeric'} autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={maxIdLength(store)} value={uid} onChange={(event) => setUid(cleanPlayerId(store, event.target.value))} placeholder={t('uidPlaceholder')} autoFocus />}</div>{uidError && <p className="field-error"><CircleAlert size={14} /> {uidError}</p>}{!isTelegram && uid.length > 0 && <div className="uid-check-box" style={{ border: `1px solid ${uidNickname ? 'rgba(34,197,94,.60)' : 'rgba(234,179,8,.65)'}`, background: uidNickname ? 'rgba(34,197,94,.10)' : 'rgba(234,179,8,.10)', color: uidNickname ? '#16a34a' : '#ca8a04', borderRadius: 12, padding: '11px 13px', fontSize: 13, lineHeight: 1.5 }} role="status" aria-live="polite">{uidChecking ? 'Санҷиши аккаунт...' : uidNickname ? <><Check size={16} /> Никнейм: <strong>{uidNickname}</strong></> : uidCheckError ? uidCheckError : isPlayerId(store, uid) ? 'Санҷиши аккаунт...' : t('uidRange').replace('{max}', String(maxIdLength(store)))}</div>}{store === 'wuwa' && <><span className="field-label">{t('serverLabel')}</span><div className="language-options">{WUWA_SERVERS.map((item) => <button className={server === item ? 'active' : ''} type="button" key={item} aria-pressed={server === item} onClick={() => setServer(item)}>{item}{server === item && <Check size={15} />}</button>)}</div></>}{recents.length > 0 && <div className="recent-recipients"><span>{t('recentRecipients')}</span><div>{recents.map((item) => <button type="button" key={item} className={uid === item ? 'active' : ''} onClick={() => setUid(item)}>{isTelegram ? `@${item}` : item}</button>)}</div></div>}<button className="primary-button full" type="button" disabled={isTelegram ? false : nicknameOptional(store) ? !isPlayerId(store, uid.trim()) || (store === 'wuwa' && !server) : uidChecking || !uidNickname || uidVerifiedFor !== uid.trim()} onClick={onUidContinue}>{uidChecking && !nicknameOptional(store) ? 'Санҷиши UID…' : t('continue')} <ArrowRight size={17} /></button></div>}
    {screen === 'payment' && <div className="form-stack"><PaymentOption method="balance" selected={payment === 'balance'} disabled={!enough} icon={<WalletCards size={22} />} label={`${wallet.payBalance} · ${balance === null ? '—' : balance.toFixed(2)} ${currencyName(language)}${balance !== null && !enough ? ` (${wallet.notEnough})` : ''}`} onClick={() => onPaymentSelect('balance')} /><PaymentOption method="alif" selected={payment === 'alif'} icon={<img src={assetUrl('products/payment-alif.webp')} alt="" />} label={t('payAlif')} onClick={() => onPaymentSelect('alif')} /><PaymentOption method="dc" selected={payment === 'dc'} icon={<img src={assetUrl('products/payment-dc.webp')} alt="" />} label={t('payDC')} onClick={() => onPaymentSelect('dc')} /><PaymentOption method="other" selected={payment === 'other'} icon={<Banknote size={22} />} label={t('payOther')} onClick={() => onPaymentSelect('other')} /><div className="payment-reminder"><Info size={16} />{payment === 'balance' ? <span>{wallet.fromBalance} <strong>{money(baseTotal)} TJS</strong></span> : <span>{t('exactAmount')} <strong>{money(Number.parseFloat(exactTjs))} TJS</strong>{isConverted() && ` (≈ ${totalLabel})`}</span>}</div>{error && <p className="field-error"><CircleAlert size={14} /> {error}</p>}<button className="primary-button full" type="button" disabled={!payment || submitting} onClick={() => void onPaymentContinue()}>{submitting ? t('sending') : payment === 'balance' ? wallet.pay : t('continueToPay')} <ArrowRight size={17} /></button></div>}
  </div></div></section>;
}

type PaymentOptionProps = { method: PaymentMethod; selected: boolean; icon: ReactNode; label: string; onClick: () => void; disabled?: boolean };
function PaymentOption({ method, selected, icon, label, onClick, disabled }: PaymentOptionProps) {
  return <button className={`payment-option payment-${method} ${selected ? 'selected' : ''}`} type="button" disabled={disabled} onClick={onClick}><span className="payment-icon">{icon}</span><span>{label}</span><span className="payment-check">{selected ? <Check size={16} /> : <ChevronRight size={17} />}</span></button>;
}

type SettingsPanelProps = { hideBalance: boolean; setHideBalance: (value: boolean) => void; onClearIds: () => void; currency: (typeof CURRENCIES)[number]; setCurrency: (value: (typeof CURRENCIES)[number]) => void; language: Language; t: (key: string) => string; animEnabled: boolean; setAnimEnabled: (enabled: boolean) => void; musicEnabled: boolean; openFaq: number | null; setLanguage: (language: Language) => void; setMusicEnabled: (enabled: boolean) => void; setOpenFaq: (index: number | null) => void; onClose: () => void; onSupport: () => void };
function SettingsPanel({ hideBalance, setHideBalance, onClearIds, currency, setCurrency, onSupport, language, t, animEnabled, setAnimEnabled, musicEnabled, openFaq, setLanguage, setMusicEnabled, setOpenFaq, onClose }: SettingsPanelProps) {
  const wallet = WALLET_TEXT[language];
  const [clearStep, setClearStep] = useState(0);
  const homeApp = window.Telegram?.WebApp as { isVersionAtLeast?: (version: string) => boolean; addToHomeScreen?: () => void } | undefined;
  const canAddHome = Boolean(homeApp?.addToHomeScreen && homeApp.isVersionAtLeast?.('8.0'));
  const faqs = [{ q: t('faq1'), a: t('faq1a') }, { q: t('faq2'), a: t('faq2a') }, { q: t('faq3'), a: t('faq3a') }];
  return <div className="overlay"><button className="overlay-backdrop" type="button" onClick={onClose} aria-label={t('close')} /><aside className="side-panel settings-panel"><div className="panel-header"><div><p className="eyebrow"><Settings size={14} /> {t('settings')}</p><h2>{t('settings')}</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label={t('close')}><X size={18} /></button></div><div className="settings-content"><section className="settings-section"><h3><Languages size={16} /> {t('language')}</h3><div className="card-host"><div className="language-options">{(['tj', 'ru', 'en'] as Language[]).map((item) => <button className={language === item ? 'active' : ''} type="button" key={item} onClick={() => setLanguage(item)}>{item === 'tj' ? 'Тоҷикӣ' : item === 'ru' ? 'Русский' : 'English'}{language === item && <Check size={15} />}</button>)}</div></div></section><section className="settings-section"><h3><WalletCards size={16} /> {t('currencyTitle')}</h3><div className="language-options">{CURRENCIES.map((item) => <button className={currency === item ? 'active' : ''} type="button" key={item} onClick={() => setCurrency(item)}>{item}{currency === item && <Check size={15} />}</button>)}</div></section><section className="settings-section"><h3><Sparkles size={16} /> {t('effects')}</h3><SettingToggle icon={<Wand2 size={18} />} label={t('anim')} hint={t('animHint')} value={animEnabled} onChange={() => setAnimEnabled(!animEnabled)} /><SettingToggle icon={<Music2 size={18} />} label={t('music')} hint={HAS_LICENSED_AUDIO ? t('musicHint') : t('musicReady')} value={musicEnabled} onChange={() => setMusicEnabled(!musicEnabled)} /></section><section className="settings-section"><h3><Smartphone size={16} /> {wallet.device}</h3><SettingToggle icon={<EyeOff size={18} />} label={wallet.hideBalance} hint={wallet.hideBalanceHint} value={hideBalance} onChange={() => setHideBalance(!hideBalance)} />{canAddHome && <button className="setting-toggle" type="button" onClick={() => homeApp?.addToHomeScreen?.()}><span className="setting-icon"><SquarePlus size={18} /></span><span className="setting-text"><strong>{wallet.homeScreen}</strong><small>{wallet.homeScreenHint}</small></span></button>}<button className="setting-toggle" type="button" onClick={() => { if (clearStep === 1) onClearIds(); setClearStep(clearStep === 0 ? 1 : 2); }}><span className="setting-icon"><Trash2 size={18} /></span><span className="setting-text"><strong>{wallet.clearIds}</strong><small>{clearStep === 0 ? wallet.clearIdsHint : clearStep === 1 ? wallet.clearConfirm : wallet.cleared}</small></span></button></section><section className="settings-section"><h3><CircleHelp size={16} /> {t('faq')}</h3>{faqs.map((faq, index) => <div className={`faq-row ${openFaq === index ? 'open' : ''}`} key={faq.q}><button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)}><span>{faq.q}</span><ChevronDown size={16} /></button>{openFaq === index && <p>{faq.a}</p>}</div>)}</section><section className="settings-links"><button className="settings-support" type="button" onClick={onSupport}><Headphones size={16} /> {t('support')}</button><a href={REVIEWS_LINK} target="_blank" rel="noreferrer"><MessageCircle size={16} /> {t('reviews')}</a><a href={RULES_LINK} target="_blank" rel="noreferrer"><ShieldCheck size={16} /> {t('productDetails')}</a></section></div></aside></div>;
}

type SettingToggleProps = { icon: ReactNode; label: string; hint: string; value: boolean; onChange: () => void };
function SettingToggle({ icon, label, hint, value, onChange }: SettingToggleProps) {
  return <button className="setting-toggle" type="button" onClick={onChange}><span className="setting-icon">{icon}</span><span className="setting-text"><strong>{label}</strong><small>{hint}</small></span><span className={`switch ${value ? 'on' : ''}`}><span /></span></button>;
}

export default App;

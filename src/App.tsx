import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import Snow from './Snow';
import SupportPanel, { useUnreadSupport } from './Support';
import UserBadge from './UserBadge';
import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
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
  Copy,
  Crown,
  Gem,
  Headphones,
  ImagePlus,
  Info,
  Languages,
  LayoutGrid,
  MessageCircle,
  Music2,
  Package,
  PanelTop,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  Upload,
  UserRound,
  WalletCards,
  X,
} from 'lucide-react';
import AdminPanel from './AdminPanel';
import { assetUrl } from './assets';
import {
  ASTJ_API,
  DEFAULT_PRODUCTS,
  STORE_CATEGORIES,
  addRecent,
  applySelection,
  fetchCatalog,
  formatPercent,
  isRecord,
  isValidUid,
  isValidUsername,
  lineTotal,
  maxQuantity,
  money,
  normalizeUsername,
  orderTotal,
  priceDisplay,
  readRecents,
  resolveImage,
  saveRecents,
} from './catalog';
import type { CatalogPayload, HeroImages, Language, Product, StoreId } from './catalog';
import { extraTranslations } from './translations.extra';

type PaymentMethod = 'alif' | 'dc' | 'other';
type Screen = 'catalog' | 'uid' | 'payment' | 'screenshot' | 'confirmation';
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
};

type TelegramWebApp = {
  initData?: string;
  ready: () => void;
  expand: () => void;
  openLink?: (url: string) => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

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
    effects: 'Эффект',
    language: 'Забон',
    snow: 'Барфи ороишӣ',
    snowHint: 'Аниматсияи сабук дар замина',
    music: 'Мусиқӣ',
    musicHint: 'Мусиқии идона барои барномаи шумо',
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
    paymentHint: 'Пардохтро анҷом диҳед ва баъд скриншоти чекро фиристед.',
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
    orderSentHint: 'Маълумоти шумо ба пуштибонӣ фиристода шуд.',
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
    effects: 'Эффект',
    language: 'Язык',
    snow: 'Снежный эффект',
    snowHint: 'Лёгкая анимация на фоне',
    music: 'Музыка',
    musicHint: 'Праздничная музыка для приложения',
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
    paymentHint: 'Оплатите заказ, затем отправьте скриншот чека.',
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
    orderSentHint: 'Информация передана в поддержку.',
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
    effects: 'Effects',
    language: 'Language',
    snow: 'Snow effect',
    snowHint: 'A subtle background animation',
    music: 'Music',
    musicHint: 'Festive music for the app',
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
    paymentHint: 'Complete the payment, then send a screenshot of the receipt.',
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
    orderSentHint: 'Your information was sent to support.',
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

function nextOrderId(_date: Date, _store: StoreId): string {
  const randomCode = Math.floor(100000 + Math.random() * 900000);
  return `#ASTJ-${randomCode}`;
}

function readOrders(): StoredOrder[] {
  try {
    const parsed: unknown = JSON.parse(getStored('almaz_orders', '[]'));
    return Array.isArray(parsed) ? parsed as StoredOrder[] : [];
  } catch {
    return [];
  }
}

function createImageData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('file-read-failed'));
    reader.onload = () => {
      const source = String(reader.result ?? '');
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 1280 / image.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('canvas-unavailable'));
          return;
        }
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      image.onerror = () => reject(new Error('image-decode-failed'));
      image.src = source;
    };
    reader.readAsDataURL(file);
  });
}

function CategoryIcon({ category, size }: { category: string; size: number }) {
  if (category === 'diamonds') return <Gem size={size} />;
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
  // Two stores share one shell. Category, selection and recipient are kept per store
  // so nothing chosen in one store leaks into the other.
  const [draftOrderId, setDraftOrderId] = useState<string | null>(null);
  const [store, setStore] = useState<StoreId>('freefire');
  const [catalog, setCatalog] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [heroImages, setHeroImages] = useState<HeroImages>({ freefire: null, telegram: null });
  const [categoryByStore, setCategoryByStore] = useState<Record<StoreId, string>>({ freefire: 'diamonds', telegram: 'stars' });
  const [selectionByStore, setSelectionByStore] = useState<Record<StoreId, Record<string, number>>>({ freefire: {}, telegram: {} });
  const [recipientByStore, setRecipientByStore] = useState<Record<StoreId, string>>({ freefire: '', telegram: '' });
  const [recents, setRecents] = useState<Record<StoreId, string[]>>(() => ({ freefire: readRecents('freefire'), telegram: readRecents('telegram') }));
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [screen, setScreen] = useState<Screen>('catalog');
  const [uidError, setUidError] = useState('');
  const [uidChecking, setUidChecking] = useState(false);
  const [uidNickname, setUidNickname] = useState('');
  const [uidCheckError, setUidCheckError] = useState('');
  const [uidVerifiedFor, setUidVerifiedFor] = useState('');
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [orders, setOrders] = useState<StoredOrder[]>(readOrders);
  const [snowEnabled, setSnowEnabled] = useState(() => getStored('almaz_snow', '1') !== '0');
  const [musicEnabled, setMusicEnabled] = useState(() => getStored('almaz_music', '1') !== '0');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking');
  const [lastOrder, setLastOrder] = useState<StoredOrder | null>(null);
  const [payableTotal, setPayableTotal] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const t = (key: string): string => translations[language][key] ?? key;
  const tgApp = getTelegramApp();
  const initData = tgApp?.initData?.trim() ?? '';
  // Тугмаи «Дастгирӣ»-и бот аппро бо startapp=support мекушояд
  const [supportOpen, setSupportOpen] = useState(() => {
    const unsafe = (tgApp as { initDataUnsafe?: { start_param?: string } } | undefined)?.initDataUnsafe;
    return (unsafe?.start_param || new URLSearchParams(window.location.search).get('tgWebAppStartParam')) === 'support';
  });
  const supportUnread = useUnreadSupport(ASTJ_API, initData, supportOpen);
  const openSupport = () => { setOrdersOpen(false); setSettingsOpen(false); setSupportOpen(true); };
  const isTelegram = store === 'telegram';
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
    setCatalog(payload.products);
    setHeroImages(payload.hero);
  };

  useEffect(() => {
    if (screen !== 'uid' || store !== 'freefire') return;
    const normalized = uid.trim();
    if (!/^\d{5,12}$/.test(normalized)) {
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
            body: JSON.stringify({ uid: normalized }),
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
  }, [screen, store, uid]);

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
    setStored('almaz_snow', snowEnabled ? '1' : '0');
  }, [snowEnabled]);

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

  const selectedItems = useMemo(() => storeProducts
    .filter((product) => (selection[product.key] ?? 0) > 0)
    .map((product) => ({ product, quantity: selection[product.key] ?? 1 })), [storeProducts, selection]);

  const total = useMemo(() => orderTotal(selectedItems), [selectedItems]);
  const hasSelection = selectedItems.length > 0;
  const currentCategoryProducts = storeProducts.filter((product) => product.category === category);
  const effectiveTotal = payableTotal ?? total;
const totalLabel = `${money(effectiveTotal)} ${t('currency')}`;

  const showToast = (message: string): void => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  };

  const setSelectionForProduct = (key: string, nextQuantity: number): void => {
    setSelectionByStore((current) => ({ ...current, [store]: applySelection(storeProducts, current[store], key, nextQuantity) }));
  };

  const switchStore = (): void => {
    setStore((current) => (current === 'freefire' ? 'telegram' : 'freefire'));
    setDraftOrderId(null);
    setPayableTotal(null);
    setPayment(null);
    setScreenshot(null);
    setError('');
    setUidError('');
    setUidChecking(false);
    setUidCheckError('');
    setUidVerifiedFor('');
    setOrdersOpen(false);
    setScreen('catalog');
  };

    const continueFromCatalog = (): void => {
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
      if (!/^\d{5,12}$/.test(normalized)) {
        setUidError(t('uidInvalid'));
        return;
      }
      if (uidChecking || !uidNickname || uidVerifiedFor !== normalized) {
        setUidError('Аввал интизор шавед, то никнейми аккаунт тасдиқ шавад.');
        return;
      }
    }

    setUidError('');
    setError('');
    try {
      const qRes = await fetch(`${ASTJ_API}/api/quote-price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: total }),
      });
      const qData = await qRes.json().catch(() => null);
      if (qData?.ok && typeof qData.price === 'number') {
        setPayableTotal(qData.price);
      } else {
        setPayableTotal(total);
      }
    } catch {
      setPayableTotal(total);
    }
    setScreen('payment');
  };

  const openPaymentLink = (url: string): void => {
    const app = getTelegramApp();
    if (app?.openLink) {
      app.openLink(url);
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  
  const choosePayment = (method: PaymentMethod): void => {
  setPayment(method);
  setError('');

  // Сабти пешакии фармоиш дар D1, то вақте пул мерасад, Worker онро дарҳол шиносад
  const orderId = draftOrderId || nextOrderId(new Date(), store);
  if (!draftOrderId) setDraftOrderId(orderId);

  const recipient = isTelegram ? normalizeUsername(uid) : uid.trim();
  if (initData && authStatus === 'ready') {
    void fetch(`${ASTJ_API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData,
        order: {
          id: orderId,
          uid: isTelegram ? `@${recipient}` : recipient,
          pkg: selectedItems.map(({ product }) => product.key).join(','),
          pkgName: selectedItems.map(({ product, quantity }) => `${product.name[language]} × ${quantity}`).join(', '),
          price: totalLabel,
          service_type: store,
          recipient_type: isTelegram ? 'username' : 'uid',
          ...(isTelegram ? { recipient_username: recipient } : {}),
          items: selectedItems.map(({ product, quantity }) => ({ key: product.key, qty: quantity })),
          lang: language,
        },
        screenshot: '',
      }),
    }).catch(() => {});
  }

  if (method === 'alif') {
      openPaymentLink(`https://alifmobi.page.link/providers?id=124&amount=${money(effectiveTotal)}&account=800076063`);
    } else if (method === 'dc') {
      openPaymentLink(`http://pay.dc.tj/?a=9762000239098071&s=${money(effectiveTotal)}&c=&f1=133`);
    } else {
      setBankOpen(true);
    }
  };                                                   

  const copyNumber = async (): Promise<void> => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText('800076063');
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const input = document.createElement('textarea');
      input.value = '800076063';
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      input.remove();
    }
    showToast(copied ? t('copied') : t('copy'));
  };

  const continueFromPayment = (): void => {
    if (!payment) {
      setError(t('paymentRequired'));
      return;
    }
    setError('');
    setScreen('screenshot');
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageProcessing(true);
    setError('');
    try {
      setScreenshot(await createImageData(file));
    } catch {
      setError(t('uploadRequired'));
    } finally {
      setImageProcessing(false);
    }
  };

  const submitOrder = async (): Promise<void> => {
    if (submitting) return;
    if (!screenshot) {
      setError(t('uploadRequired'));
      return;
    }
    if (!initData || authStatus !== 'ready') {
      setError(authStatus === 'failed' ? t('authFailed') : t('authRequired'));
      return;
    }
    const date = new Date();
    const recipient = isTelegram ? normalizeUsername(uid) : uid.trim();
    const order: StoredOrder = {
  id: draftOrderId || nextOrderId(date, store),
    
      // Telegram orders keep "@username" in the legacy uid field so older parts of the backend keep working.
      uid: isTelegram ? `@${recipient}` : recipient,
      pkg: selectedItems.map(({ product }) => product.key).join(','),
      pkgName: selectedItems.map(({ product, quantity }) => `${product.name[language]} × ${quantity}`).join(', '),
      price: totalLabel,
      status: 'pending',
      date: date.toISOString(),
      store,
    };
    const payload = {
      ...order,
      service_type: store,
      recipient_type: isTelegram ? 'username' : 'uid',
      ...(isTelegram ? { recipient_username: recipient } : {}),
      // The server prices these items itself from its own catalog.
      items: selectedItems.map(({ product, quantity }) => ({ key: product.key, qty: quantity })),
      lang: language,
    };
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch(`${ASTJ_API}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, order: payload, screenshot }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !isRecord(result) || result['success'] !== true) {
        if (isRecord(result) && result['code'] === 'price_mismatch') {
          const fresh = await fetchCatalog();
          if (fresh) applyCatalog(fresh);
          setError(t('priceChanged'));
        } else {
          setError(t('serverError'));
        }
        return;
      }
      const nextOrders = [order, ...orders];
      setOrders(nextOrders);
      setStored('almaz_orders', JSON.stringify(nextOrders));
      // Recipients are remembered only after the server accepted the order.
      const nextRecents = addRecent(recents[store], recipient);
      setRecents((current) => ({ ...current, [store]: nextRecents }));
      saveRecents(store, nextRecents);
      setLastOrder(order);
      setScreen('confirmation');
    } catch {
      setError(t('connectionError'));
    } finally {
      setSubmitting(false);
    }
  };

  const resetOrder = (): void => {
    setSelectionByStore((current) => ({ ...current, [store]: {} }));
    setUid('');
    setDraftOrderId(null);
    setPayableTotal(null);
    setPayment(null);
    setScreenshot(null);
    setError('');
    setUidError('');
    setScreen('catalog');
  };

  const stepBack = (): void => {
    if (screen === 'uid') setScreen('catalog');
    if (screen === 'payment') setScreen('uid');
    if (screen === 'screenshot') setScreen('payment');
  };

  const heroImage = heroImages[store];
  const brandSub = t(isTelegram ? 'tgBrandSub' : 'brandSub');

  const navIndex = supportOpen ? 2 : settingsOpen ? 3 : ordersOpen ? 1 : screen === 'catalog' ? 0 : -1;

  return (
    <div className={`app-shell store-${store}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      {snowEnabled && <Snow />}
      <audio ref={audioRef} src={assetUrl('jingle-bells.mp3')} preload="auto" loop aria-hidden="true" />
      <header className="site-header">
        <UserBadge onClick={() => { setOrdersOpen(false); setSettingsOpen(false); setSupportOpen(false); setScreen('catalog'); }} />
        <div className="header-actions">
          <span className={`auth-status ${authStatus}`}><span className="status-dot" />{authStatus === 'ready' ? t('connected') : t('openInTelegram')}</span>
          <select className="language-select" value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={t('language')}>
            <option value="tj">TJ</option><option value="ru">RU</option><option value="en">EN</option>
          </select>
          <button className="icon-button" type="button" onClick={() => setSettingsOpen(true)} aria-label={t('settings')}><Settings size={19} /></button>
        </div>
      </header>

      <main className="main-content">
        {screen === 'catalog' && <>
          <section className="hero-section" key={`hero-${store}`}>
            <div className="hero-copy">
              <p className="eyebrow"><Sparkles size={14} /> {t(isTelegram ? 'tgHeroEyebrow' : 'heroEyebrow')}</p>
              <h1>{t(isTelegram ? 'tgHeroTitle' : 'heroTitle')}</h1>
              <p className="hero-subtitle">{t(isTelegram ? 'tgHeroSub' : 'heroSub')}</p>
              <p className="hero-caption">{t(isTelegram ? 'tgHeroCaption' : 'heroCaption')}</p>
              <div className="hero-actions">
                <div className="hero-buttons">
                  <button className="primary-button store-switch" type="button" onClick={switchStore} title={t('switchStore')}>{t(isTelegram ? 'storeFreefire' : 'storeTelegram')} <ArrowLeftRight size={17} /></button>
                  {isAdmin && <button className="primary-button admin-button" type="button" onClick={() => setAdminOpen(true)}><LayoutGrid size={17} /> {t('adminPanel')}</button>}
                </div>
                <span className="secure-note"><ShieldCheck size={15} /> {authStatus === 'ready' ? t('connected') : t('openInTelegram')}</span>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true"><div className="hero-ring" />
              {heroImage
                ? <img className="hero-custom" src={resolveImage(heroImage)} alt="" />
                : isTelegram
                  ? <div className="hero-placeholder"><Send size={72} strokeWidth={1.8} /><span className="hero-placeholder-star"><Star size={26} /></span></div>
                  : <img src={assetUrl('ff-icon.png')} alt="" />}
            <span className="hero-chip">{isTelegram ? <Send size={14} /> : <Gem size={14} />} ASTJ</span></div>
          </section>

          <section className="catalog-section" aria-labelledby="catalog-title" key={`catalog-${store}`}>
            <div className="section-heading"><div><p className="eyebrow muted"><PanelTop size={14} /> {t('productDetails')}</p><h2 id="catalog-title">{t(category)}</h2></div><span className="selection-count">{selectedItems.length} {t('selected').toLowerCase()}</span></div>
            <div className={`category-tabs cols-${categories.length}`} role="tablist" aria-label={t('productDetails')}>
              {categories.map((item) => <button key={item} className={`category-tab ${category === item ? 'active' : ''}`} type="button" role="tab" aria-selected={category === item} onClick={() => setCategory(item)}><span className="category-icon"><CategoryIcon category={item} size={18} /></span><span>{t(item)}</span></button>)}
            </div>
            {category === 'levelUp' && <div className="level-note"><Info size={16} /><span>{t('levelNote')}</span></div>}
            {category === 'premium' && <div className="level-note premium-note"><Info size={16} /><span>{t('premiumNote')}</span></div>}
            <div className="product-grid">{currentCategoryProducts.map((product) => <ProductCard key={product.key} product={product} language={language} t={t} quantity={selection[product.key] ?? 0} onSelect={setSelectionForProduct} />)}</div>
          </section>
          <section className="trust-strip"><div><ShieldCheck size={20} /><span><strong>{t('connected')}</strong><small>{brandSub}</small></span></div><div><WalletCards size={20} /><span><strong>{t('payAlif')}</strong><small>{t('payDC')}</small></span></div><div role="button" tabIndex={0} onClick={openSupport}><Headphones size={20} /><span><strong>{t('support')}</strong><small>{t('openSupport')}</small></span></div></section>
        </>}

        {screen !== 'catalog' && screen !== 'confirmation' && <OrderScreen screen={screen} store={store} recents={recents[store]} submitting={submitting} t={t} language={language} selectedItems={selectedItems} totalLabel={totalLabel} uid={uid} uidError={uidError} uidChecking={uidChecking} uidNickname={uidNickname} uidCheckError={uidCheckError} uidVerifiedFor={uidVerifiedFor} payment={payment} screenshot={screenshot} imageProcessing={imageProcessing} error={error} setUid={setUid} onBack={stepBack} onUidContinue={continueFromUid} onPaymentSelect={choosePayment} onPaymentContinue={continueFromPayment} onFile={handleFile} onRemoveScreenshot={() => { setScreenshot(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} onSubmit={submitOrder} fileInputRef={fileInputRef} />}

        {screen === 'confirmation' && lastOrder && <ConfirmationScreen order={lastOrder} t={t} onDone={resetOrder} />}
      </main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        <span className="nav-pill" aria-hidden="true" style={{ transform: `translateX(calc(${Math.max(navIndex, 0)} * (100% + 4px)))`, opacity: navIndex < 0 ? 0 : 1 }} />
        <button type="button" className={navIndex === 0 ? 'active' : ''} onClick={() => { if (ordersOpen || settingsOpen || supportOpen) { setOrdersOpen(false); setSettingsOpen(false); setSupportOpen(false); } else { setScreen('catalog'); } }}>{isTelegram ? <Send size={19} /> : <Gem size={19} />}<span>{isTelegram ? t('storeTelegram') : t('diamonds')}</span></button>
        <button type="button" className={navIndex === 1 ? 'active' : ''} onClick={() => { setSettingsOpen(false); setSupportOpen(false); setOrdersOpen(true); }}><Package size={19} /><span>{t('orders')}</span></button>
        <button type="button" className={navIndex === 2 ? 'active' : ''} onClick={openSupport}><MessageCircle size={19} />{supportUnread && <i className="nav-dot" />}<span>{t('support')}</span></button>
        <button type="button" className={navIndex === 3 ? 'active' : ''} onClick={() => { setOrdersOpen(false); setSupportOpen(false); setSettingsOpen(true); }}><Settings size={19} /><span>{t('settings')}</span></button>
      </nav>

      {hasSelection && screen === 'catalog' && <div className="checkout-dock"><div><small>{t('orderSummary')}</small><strong>{selectedItems.length} · {totalLabel}</strong></div><button className="primary-button compact" type="button" onClick={continueFromCatalog}>{t('continue')} <ArrowRight size={16} /></button></div>}

      {ordersOpen && <OrdersPanel orders={orders} initData={initData} t={t} onClose={() => setOrdersOpen(false)} />}
      {supportOpen && <SupportPanel api={ASTJ_API} initData={initData} language={language} onClose={() => setSupportOpen(false)} />}
      {settingsOpen && <SettingsPanel onSupport={openSupport} language={language} t={t} snowEnabled={snowEnabled} musicEnabled={musicEnabled} openFaq={openFaq} setLanguage={setLanguage} setSnowEnabled={setSnowEnabled} setMusicEnabled={setMusicEnabled} setOpenFaq={setOpenFaq} onClose={() => setSettingsOpen(false)} />}
      {bankOpen && <BankModal t={t} totalLabel={totalLabel} onCopy={copyNumber} onClose={() => setBankOpen(false)} />}
      {adminOpen && isAdmin && <AdminPanel t={t} language={language} initData={initData} catalog={catalog} heroImages={heroImages} onCatalog={applyCatalog} onClose={() => setAdminOpen(false)} />}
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
      <div className="product-info"><h3>{product.name[language]}</h3><p>{product.description[language]}</p>{display.original !== null && <span className="price-compare">{money(display.original)} {t('currency')}</span>}<strong className={display.original !== null ? 'price-sale' : ''}>{money(display.price)} <small>{t('currency')}</small></strong></div>
      <span className={`select-mark ${selected ? 'checked' : ''}`}>{selected ? <Check size={15} /> : <PlusIcon />}</span>
    </button>
    {selected && limit > 1 && <div className="quantity-control" aria-label={`${product.name[language]} ${t('quantity')}`}><button type="button" onClick={() => onSelect(product.key, quantity - 1)} aria-label="Decrease quantity">−</button><span>{quantity}</span><button type="button" disabled={quantity >= limit} onClick={() => onSelect(product.key, quantity + 1)} aria-label="Increase quantity">+</button></div>}
  </article>;
}

function PlusIcon() {
  return <span className="plus-icon">+</span>;
}

type OrderScreenProps = {
  screen: Exclude<Screen, 'catalog' | 'confirmation'>;
  store: StoreId;
  recents: string[];
  submitting: boolean;
  t: (key: string) => string;
  language: Language;
  selectedItems: { product: Product; quantity: number }[];
  totalLabel: string;
  uid: string;
  uidError: string;
  uidChecking: boolean;
  uidNickname: string;
  uidCheckError: string;
  uidVerifiedFor: string;
  payment: PaymentMethod | null;
  screenshot: string | null;
  imageProcessing: boolean;
  error: string;
  setUid: (value: string) => void;
  onBack: () => void;
  onUidContinue: () => void | Promise<void>;
  onPaymentSelect: (method: PaymentMethod) => void;
  onPaymentContinue: () => void;
  onFile: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onRemoveScreenshot: () => void;
  onSubmit: () => Promise<void>;
  fileInputRef: { current: HTMLInputElement | null };
};

function OrderScreen({ screen, store, recents, submitting, t, language, selectedItems, totalLabel, uid, uidError, uidChecking, uidNickname, uidCheckError, uidVerifiedFor, payment, screenshot, imageProcessing, error, setUid, onBack, onUidContinue, onPaymentSelect, onPaymentContinue, onFile, onRemoveScreenshot, onSubmit, fileInputRef }: OrderScreenProps) {
  const step = screen === 'uid' ? 1 : screen === 'payment' ? 2 : 3;
  const isTelegram = store === 'telegram';
  return <section className="order-screen"><div className="order-header"><button className="back-button" type="button" onClick={onBack}><ArrowLeft size={18} /> {t('back')}</button><span className="step-count">0{step} / 03</span></div><div className="order-layout"><div className="order-copy"><p className="eyebrow"><Sparkles size={14} /> {t('orderSummary')}</p><h1>{screen === 'uid' ? t(isTelegram ? 'tgUserTitle' : 'uidTitle') : screen === 'payment' ? t('paymentTitle') : t('screenshotTitle')}</h1><p>{screen === 'uid' ? t(isTelegram ? 'tgUserHint' : 'uidHint') : screen === 'payment' ? t('paymentHint') : t('screenshotHint')}</p><div className="order-summary-card"><div className="summary-label"><Clipboard size={15} /> {t('orderSummary')}</div>{selectedItems.map(({ product, quantity }) => <div className="summary-line" key={product.key}><span>{product.name[language]} × {quantity}</span><strong>{money(lineTotal(product, quantity))} {t('currency')}</strong></div>)}<div className="summary-total"><span>{t('total')}</span><strong>{totalLabel}</strong></div></div></div><div className="order-card">
    {screen === 'uid' && <div className="form-stack"><label className="field-label" htmlFor="player-uid">{isTelegram ? t('tgUserLabel') : 'UID'}</label><div className={`input-wrap ${uidError ? 'has-error' : ''}`}>{isTelegram ? <AtSign size={18} /> : <UserRound size={18} />}{isTelegram ? <input id="player-uid" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={60} value={uid} onChange={(event) => setUid(event.target.value.replace(/\s/g, ''))} placeholder={t('tgUserPlaceholder')} autoFocus /> : <input id="player-uid" inputMode="numeric" maxLength={12} value={uid} onChange={(event) => setUid(event.target.value.replace(/\D/g, ''))} placeholder={t('uidPlaceholder')} autoFocus />}</div>{uidError && <p className="field-error"><CircleAlert size={14} /> {uidError}</p>}{!isTelegram && uid.length > 0 && <div className="uid-check-box" style={{ border: `1px solid ${uidNickname ? 'rgba(34,197,94,.60)' : 'rgba(234,179,8,.65)'}`, background: uidNickname ? 'rgba(34,197,94,.10)' : 'rgba(234,179,8,.10)', color: uidNickname ? '#16a34a' : '#ca8a04', borderRadius: 12, padding: '11px 13px', fontSize: 13, lineHeight: 1.5 }} role="status" aria-live="polite">{uidChecking ? 'Санҷиши аккаунт...' : uidNickname ? <><Check size={16} /> Никнейм: <strong>{uidNickname}</strong></> : uidCheckError ? uidCheckError : /^\d{5,12}$/.test(uid) ? 'Санҷиши аккаунт...' : 'UID бояд аз 5 то 12 рақам бошад.'}</div>}{recents.length > 0 && <div className="recent-recipients"><span>{t('recentRecipients')}</span><div>{recents.map((item) => <button type="button" key={item} className={uid === item ? 'active' : ''} onClick={() => setUid(item)}>{isTelegram ? `@${item}` : item}</button>)}</div></div>}<button className="primary-button full" type="button" disabled={isTelegram ? false : uidChecking || !uidNickname || uidVerifiedFor !== uid.trim()} onClick={onUidContinue}>{uidChecking ? 'Санҷиши UID…' : t('continue')} <ArrowRight size={17} /></button></div>}
    {screen === 'payment' && <div className="form-stack"><PaymentOption method="alif" selected={payment === 'alif'} icon={<img src={assetUrl('products/payment-alif.webp')} alt="" />} label={t('payAlif')} onClick={() => onPaymentSelect('alif')} /><PaymentOption method="dc" selected={payment === 'dc'} icon={<img src={assetUrl('products/payment-dc.webp')} alt="" />} label={t('payDC')} onClick={() => onPaymentSelect('dc')} /><PaymentOption method="other" selected={payment === 'other'} icon={<Banknote size={22} />} label={t('payOther')} onClick={() => onPaymentSelect('other')} /><div className="payment-reminder"><Info size={16} /><span>{t('exactAmount')} <strong>{totalLabel}</strong></span></div>{error && <p className="field-error"><CircleAlert size={14} /> {error}</p>}<button className="primary-button full" type="button" onClick={onPaymentContinue}>{t('continue')} <ArrowRight size={17} /></button></div>}
    {screen === 'screenshot' && <div className="form-stack"><input ref={fileInputRef} className="hidden-file" type="file" accept="image/*" onChange={(event) => void onFile(event)} />{screenshot ? <div className="image-preview"><img src={screenshot} alt="Payment receipt preview" /><button type="button" onClick={onRemoveScreenshot} aria-label={t('removeScreenshot')}><Trash2 size={16} /></button></div> : <button className="upload-zone" type="button" onClick={() => fileInputRef.current?.click()}><span><ImagePlus size={26} /></span><strong>{t('chooseScreenshot')}</strong><small>PNG, JPG</small></button>}{imageProcessing && <p className="processing"><RotateCcw size={14} /> {t('screenshotHint')}</p>}{error && <p className="field-error"><CircleAlert size={14} /> {error}</p>}<button className="primary-button full" type="button" disabled={imageProcessing || submitting} onClick={() => void onSubmit()}>{submitting ? t('sending') : t('submitOrder')} <Upload size={17} /></button></div>}
  </div></div></section>;
}

type PaymentOptionProps = { method: PaymentMethod; selected: boolean; icon: ReactNode; label: string; onClick: () => void };
function PaymentOption({ method, selected, icon, label, onClick }: PaymentOptionProps) {
  return <button className={`payment-option payment-${method} ${selected ? 'selected' : ''}`} type="button" onClick={onClick}><span className="payment-icon">{icon}</span><span>{label}</span><span className="payment-check">{selected ? <Check size={16} /> : <ChevronRight size={17} />}</span></button>;
}

type ConfirmationProps = { order: StoredOrder; t: (key: string) => string; onDone: () => void };
function ConfirmationScreen({ order, t, onDone }: ConfirmationProps) {
  return <section className="confirmation"><div className="confirmation-mark"><Check size={38} /></div><p className="eyebrow"><BadgeCheck size={14} /> {t('orderSent')}</p><h1>{t('orderSent')}</h1><p>{t('orderSentHint')}</p><div className="confirmation-card"><div><span>{t('orderId')}</span><strong>{order.id}</strong></div><div><span>{t(order.store === 'telegram' ? 'tgRecipient' : 'playerId')}</span><strong>{order.uid}</strong></div><div><span>{t('total')}</span><strong>{order.price}</strong></div></div><button className="primary-button" type="button" onClick={onDone}>{t('done')} <ArrowRight size={17} /></button></section>;
}

type OrdersPanelProps = { orders: StoredOrder[]; initData: string; t: (key: string) => string; onClose: () => void };
function OrdersPanel({ orders, initData, t, onClose }: OrdersPanelProps) {
  const [liveOrders, setLiveOrders] = useState<StoredOrder[]>(orders);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!initData) return;
    setLoading(true);
    fetch(`${ASTJ_API}/my-orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.orders)) {
          setLiveOrders(
            data.orders.map((o: Record<string, unknown>) => ({
              id: String(o.order_id || ''),
              uid: String(o.uid || ''),
              pkg: '',
              pkgName: String(o.package_name || ''),
              price: `${o.price} ${t('currency')}`,
              status: String(o.status || 'pending'),
              date: String(o.created_at || ''),
              store: o.service_type === 'telegram' ? 'telegram' : 'freefire',
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [initData]);

  const getStatusMeta = (status: string) => {
    if (status === 'completed') return { symbol: '✓', label: 'Иҷро шуд', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.12)', border: 'rgba(34, 197, 94, 0.35)' };
    if (status === 'rejected') return { symbol: '✕', label: 'Рад шуд', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.35)' };
    if (status === 'processing') return { symbol: '◈', label: 'Дар ҳоли иҷро', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.35)' };
    return { symbol: '◌', label: t('pending'), color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.35)' };
  };

  return (
    <div className="overlay">
      <button className="overlay-backdrop" type="button" onClick={onClose} aria-label={t('close')} />
      <aside className="side-panel">
        <div className="panel-header">
          <div><p className="eyebrow"><Package size={14} /> {t('orders')}</p><h2>{t('orders')}</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t('close')}><X size={18} /></button>
        </div>
        {loading && liveOrders.length === 0 ? (
          <div className="empty-state"><RotateCcw size={28} /><p>Боргузорӣ...</p></div>
        ) : liveOrders.length === 0 ? (
          <div className="empty-state"><Package size={34} /><p>{t('noOrders')}</p></div>
        ) : (
          <div className="orders-list">
            {liveOrders.map((order) => {
              const st = getStatusMeta(order.status);
              return (
                <article className="order-history-card" key={`${order.id}-${order.date}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong>{order.id}</strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, color: st.color, background: st.bg, border: `1px solid ${st.border}` }}>
                      <span>{st.symbol}</span><span>{st.label}</span>
                    </span>
                  </div>
                  <p>{order.pkgName}</p>
                  <footer><span>{order.uid}</span><strong>{order.price}</strong></footer>
                  {order.date && <small style={{ display: 'block', marginTop: 6, opacity: 0.65, fontSize: 11 }}>{new Date(order.date).toLocaleString()}</small>}
                </article>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
                         }
              
type SettingsPanelProps = { language: Language; t: (key: string) => string; snowEnabled: boolean; musicEnabled: boolean; openFaq: number | null; setLanguage: (language: Language) => void; setSnowEnabled: (enabled: boolean) => void; setMusicEnabled: (enabled: boolean) => void; setOpenFaq: (index: number | null) => void; onClose: () => void; onSupport: () => void };
function SettingsPanel({ onSupport, language, t, snowEnabled, musicEnabled, openFaq, setLanguage, setSnowEnabled, setMusicEnabled, setOpenFaq, onClose }: SettingsPanelProps) {
  const faqs = [{ q: t('faq1'), a: t('faq1a') }, { q: t('faq2'), a: t('faq2a') }, { q: t('faq3'), a: t('faq3a') }];
  return <div className="overlay"><button className="overlay-backdrop" type="button" onClick={onClose} aria-label={t('close')} /><aside className="side-panel settings-panel"><div className="panel-header"><div><p className="eyebrow"><Settings size={14} /> {t('settings')}</p><h2>{t('settings')}</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label={t('close')}><X size={18} /></button></div><div className="settings-content"><section className="settings-section"><h3><Languages size={16} /> {t('language')}</h3><div className="language-options">{(['tj', 'ru', 'en'] as Language[]).map((item) => <button className={language === item ? 'active' : ''} type="button" key={item} onClick={() => setLanguage(item)}>{item === 'tj' ? 'Тоҷикӣ' : item === 'ru' ? 'Русский' : 'English'}{language === item && <Check size={15} />}</button>)}</div></section><section className="settings-section"><h3><Sparkles size={16} /> {t('effects')}</h3><SettingToggle icon={<Snowflake size={18} />} label={t('snow')} hint={t('snowHint')} value={snowEnabled} onChange={() => setSnowEnabled(!snowEnabled)} /><SettingToggle icon={<Music2 size={18} />} label={t('music')} hint={HAS_LICENSED_AUDIO ? t('musicHint') : t('musicReady')} value={musicEnabled} onChange={() => setMusicEnabled(!musicEnabled)} /></section><section className="settings-section"><h3><CircleHelp size={16} /> {t('faq')}</h3>{faqs.map((faq, index) => <div className={`faq-row ${openFaq === index ? 'open' : ''}`} key={faq.q}><button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)}><span>{faq.q}</span><ChevronDown size={16} /></button>{openFaq === index && <p>{faq.a}</p>}</div>)}</section><section className="settings-links"><button className="settings-support" type="button" onClick={onSupport}><Headphones size={16} /> {t('support')}</button><a href={REVIEWS_LINK} target="_blank" rel="noreferrer"><MessageCircle size={16} /> {t('reviews')}</a><a href={RULES_LINK} target="_blank" rel="noreferrer"><ShieldCheck size={16} /> {t('productDetails')}</a></section></div></aside></div>;
}

type SettingToggleProps = { icon: ReactNode; label: string; hint: string; value: boolean; onChange: () => void };
function SettingToggle({ icon, label, hint, value, onChange }: SettingToggleProps) {
  return <button className="setting-toggle" type="button" onClick={onChange}><span className="setting-icon">{icon}</span><span className="setting-text"><strong>{label}</strong><small>{hint}</small></span><span className={`switch ${value ? 'on' : ''}`}><span /></span></button>;
}

type BankModalProps = { t: (key: string) => string; totalLabel: string; onCopy: () => Promise<void>; onClose: () => void };
function BankModal({ t, totalLabel, onCopy, onClose }: BankModalProps) {
  return <div className="modal-wrap"><button className="overlay-backdrop" type="button" onClick={onClose} aria-label={t('close')} /><div className="bank-modal"><div className="panel-header"><div><p className="eyebrow"><Banknote size={14} /> {t('paymentTitle')}</p><h2>{t('bankTitle')}</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label={t('close')}><X size={18} /></button></div><ol><li>{t('bankStep1')}</li><li>{t('bankStep2')}</li><li>{t('bankStep3')} <strong>{totalLabel}</strong></li></ol><div className="copy-number"><span>800076063</span><button type="button" onClick={() => void onCopy()}><Copy size={15} /> {t('copy')}</button></div><button className="primary-button full" type="button" onClick={onClose}>{t('bankDone')} <Check size={17} /></button></div></div>;
}

export default App;

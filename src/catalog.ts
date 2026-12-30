// Shared store logic: catalog types, prices, selection rules, recipients and API calls.
import { assetUrl } from './assets';
import { DEFAULT_PRODUCTS } from './defaultProducts';

export type Language = 'tj' | 'ru' | 'en';
export type StoreId = 'freefire' | 'pubg' | 'bloodstrike' | 'oxide' | 'wuwa' | 'telegram';
/** Sub-sections of the PUBG "Spe-Packs" tab; stored in the product's `behavior` field. */
export const PACK_GROUPS = ['g_elite', 'g_prime', 'g_plus', 'g_weekly', 'g_extra'] as const;
export type PackGroup = (typeof PACK_GROUPS)[number];
export type Behavior = 'standard' | 'level' | 'level_all' | PackGroup;
export type Localized = Record<Language, string>;

export type Product = {
  key: string;
  store: StoreId;
  category: string;
  price: number;
  /** Comparison price shown struck through (e.g. the cost of two 3-month plans). */
  compareAt: number | null;
  discountPercent: number;
  discountEnabled: boolean;
  /** "products/x.webp" for bundled images, "/img/<id>" for images uploaded by the admin. */
  image: string;
  /** 0 = no limit, 1 = can be selected only once. */
  maxQty: number;
  behavior: Behavior;
  bulkMinQty: number;
  bulkPrice: number | null;
  sort: number;
  name: Localized;
  description: Localized;
};

export type CartLine = { product: Product; quantity: number };
export type HeroImages = Record<StoreId, string | null>;
export type CatalogPayload = { products: Product[]; hero: HeroImages; starRate?: number };

export const STORES: StoreId[] = ['freefire', 'pubg', 'bloodstrike', 'oxide', 'wuwa', 'telegram'];
export const STORE_LABELS: Record<StoreId, string> = { freefire: 'Free Fire', pubg: 'PUBG Mobile', bloodstrike: 'Blood Strike', oxide: 'Oxide', wuwa: 'Wuthering Waves', telegram: 'Telegram' };

export function toStoreId(value: unknown): StoreId {
  return value === 'telegram' || value === 'pubg' || value === 'bloodstrike' || value === 'oxide' || value === 'wuwa' ? value : 'freefire';
}

export function packGroupOf(product: Product): PackGroup {
  return PACK_GROUPS.find((group) => group === product.behavior) ?? 'g_extra';
}
export const STORE_CATEGORIES: Record<StoreId, string[]> = {
  freefire: ['diamonds', 'memberships', 'levelUp'],
  pubg: ['uc', 'packs', 'wow'],
  bloodstrike: ['golds', 'passes'],
  oxide: ['coins', 'bp', 'special'],
  wuwa: ['lunite', 'subscription'],
  telegram: ['stars', 'premium'],
};
export const RECENT_KEYS: Record<StoreId, string> = {
  freefire: 'almaz_recent_ff_uids',
  pubg: 'almaz_recent_pubg_uids',
  bloodstrike: 'almaz_recent_bloodstrike_uids',
  oxide: 'almaz_recent_oxide_uids',
  wuwa: 'almaz_recent_wuwa_uids',
  telegram: 'almaz_recent_tg_usernames',
};
export const MAX_RECENTS = 3;

const apiOverride: unknown = import.meta.env['VITE_ASTJ_API'];
export const ASTJ_API = typeof apiOverride === 'string' && apiOverride.trim()
  ? apiOverride.trim().replace(/\/$/, '')
  : 'https://astj-backend.safarovbehruz699.workers.dev';

export { DEFAULT_PRODUCTS };

// ---------- prices ----------

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function money(value: number): string {
  return round2(value).toFixed(2);
}

export function hasDiscount(product: Product): boolean {
  return product.discountEnabled && product.discountPercent > 0 && product.discountPercent < 100;
}

export function effectivePrice(product: Product): number {
  return hasDiscount(product) ? round2(product.price * (1 - product.discountPercent / 100)) : product.price;
}

export function unitPrice(product: Product, quantity: number): number {
  if (!hasDiscount(product) && product.bulkMinQty > 0 && product.bulkPrice !== null && quantity >= product.bulkMinQty) {
    return product.bulkPrice;
  }
  return effectivePrice(product);
}

export function lineTotal(product: Product, quantity: number): number {
  return round2(unitPrice(product, quantity) * quantity);
}

export function orderTotal(lines: CartLine[]): number {
  return round2(lines.reduce((sum, line) => sum + lineTotal(line.product, line.quantity), 0));
}

/** What a product card shows: the price to pay, and the struck-through price with its saving. */
export function priceDisplay(product: Product, quantity = 1): { price: number; original: number | null; percent: number | null } {
  const price = unitPrice(product, quantity);
  let original: number | null = null;
  if (product.compareAt !== null && product.compareAt > price) original = product.compareAt;
  else if (hasDiscount(product) && product.price > price) original = product.price;
  const percent = original === null ? null : round2((1 - price / original) * 100);
  return { price, original, percent };
}

export function formatPercent(value: number): string {
  return String(round2(value));
}

// ---------- selection rules ----------

export function maxQuantity(product: Product): number {
  if (product.behavior === 'level' || product.behavior === 'level_all') return 1;
  return product.maxQty > 0 ? product.maxQty : 99;
}

/** Returns the selection after setting `key` to `nextQuantity`, applying quantity limits and level-pass rules. */
export function applySelection(products: Product[], current: Record<string, number>, key: string, nextQuantity: number): Record<string, number> {
  const next = { ...current };
  const product = products.find((item) => item.key === key);
  if (!product) return next;
  if (nextQuantity <= 0) {
    delete next[key];
    return next;
  }
  if (product.behavior === 'level_all') {
    products.filter((item) => item.behavior === 'level').forEach((item) => delete next[item.key]);
  } else if (product.behavior === 'level') {
    products.filter((item) => item.behavior === 'level_all').forEach((item) => delete next[item.key]);
  }
  next[key] = Math.min(Math.floor(nextQuantity), maxQuantity(product));
  return next;
}

// ---------- recipients ----------

export function isValidUid(value: string): boolean {
  return /^[0-9A-F]{5,18}$/.test(value);
}

/** Accepts "name", "@name" or a t.me link and returns the bare lower-case username. */
export function normalizeUsername(input: string): string {
  return input
    .trim()
    .replace(/^(https?:\/\/)?(t\.me|telegram\.me)\//i, '')
    .replace(/^@+/, '')
    .toLowerCase();
}

/** Telegram rule: 5–32 characters, letters, digits and underscores, starting with a letter. */
export function isValidUsername(username: string): boolean {
  return /^[a-z][a-z0-9_]{3,30}[a-z0-9]$/.test(username) && !username.includes('__');
}

export function addRecent(list: string[], value: string): string[] {
  return [value, ...list.filter((item) => item !== value)].slice(0, MAX_RECENTS);
}

export function readRecents(store: StoreId): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEYS[store]) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENTS) : [];
  } catch {
    return [];
  }
}

export function saveRecents(store: StoreId, list: string[]): void {
  try {
    window.localStorage.setItem(RECENT_KEYS[store], JSON.stringify(list.slice(0, MAX_RECENTS)));
  } catch {
    // Storage can be unavailable; the order itself is already placed.
  }
}

// ---------- images ----------

export function resolveImage(image: string): string {
  if (image.startsWith('/img/')) return `${ASTJ_API}${image}`;
  if (/^(https?:|data:)/.test(image)) return image;
  return assetUrl(image);
}

// ---------- server catalog ----------

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseLocalized(value: unknown): Localized {
  const source = isRecord(value) ? value : {};
  const read = (lang: Language): string => (typeof source[lang] === 'string' ? source[lang] : '');
  return { tj: read('tj'), ru: read('ru'), en: read('en') };
}

function parseProduct(value: unknown): Product | null {
  if (!isRecord(value)) return null;
  const key = value['key'];
  const store = value['store'];
  const category = value['category'];
  const price = Number(value['price']);
  if (typeof key !== 'string' || !key || (store !== 'freefire' && store !== 'pubg' && store !== 'bloodstrike' && store !== 'oxide' && store !== 'wuwa' && store !== 'telegram')) return null;
  if (typeof category !== 'string' || !Number.isFinite(price) || price <= 0) return null;
  const behavior = value['behavior'];
  const compareAt = value['compareAt'];
  const bulkPrice = value['bulkPrice'];
  const name = parseLocalized(value['name']);
  if (!name.tj && !name.ru && !name.en) return null;
  return {
    key,
    store,
    category,
    price,
    compareAt: typeof compareAt === 'number' && compareAt > 0 ? compareAt : null,
    discountPercent: Number(value['discountPercent']) || 0,
    discountEnabled: value['discountEnabled'] === true,
    image: typeof value['image'] === 'string' ? value['image'] : '',
    maxQty: Math.max(0, Math.floor(Number(value['maxQty']) || 0)),
    behavior: behavior === 'level' || behavior === 'level_all' ? behavior : PACK_GROUPS.find((group) => group === behavior) ?? 'standard',
    bulkMinQty: Math.max(0, Math.floor(Number(value['bulkMinQty']) || 0)),
    bulkPrice: typeof bulkPrice === 'number' && bulkPrice > 0 ? bulkPrice : null,
    sort: Number(value['sort']) || 0,
    name,
    description: parseLocalized(value['description']),
  };
}

export function parseCatalog(value: unknown): CatalogPayload | null {
  if (!isRecord(value) || value['success'] !== true || !Array.isArray(value['products'])) return null;
  const products = value['products'].map(parseProduct).filter((item): item is Product => item !== null);
  if (products.length === 0) return null;
  const hero = isRecord(value['hero']) ? value['hero'] : {};
  const read = (store: StoreId): string | null => (typeof hero[store] === 'string' && hero[store] ? hero[store] : null);
  const rate = isRecord(value['stars']) ? Number(value['stars']['rate']) : NaN;
  return { products, hero: { freefire: read('freefire'), pubg: read('pubg'), bloodstrike: read('bloodstrike'), oxide: read('oxide'), wuwa: read('wuwa'), telegram: read('telegram') }, starRate: rate > 0 ? rate : undefined };
}

/** Loads the live catalog; returns null when the server has none, so the built-in catalog stays in use. */
export async function fetchCatalog(): Promise<CatalogPayload | null> {
  try {
    const response = await fetch(`${ASTJ_API}/catalog`);
    if (!response.ok) return null;
    return parseCatalog(await response.json());
  } catch {
    return null;
  }
}

export type AdminResult = { ok: true; catalog: CatalogPayload } | { ok: false; error: string; code: string };

/** Calls an admin endpoint. The server re-verifies the Telegram identity on every call. */
export async function adminRequest(action: string, initData: string, payload: Record<string, unknown>): Promise<AdminResult> {
  try {
    const response = await fetch(`${ASTJ_API}/admin/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData, ...payload }),
    });
    const result: unknown = await response.json().catch(() => null);
    const catalog = response.ok ? parseCatalog(result) : null;
    if (catalog) return { ok: true, catalog };
    const record = isRecord(result) ? result : {};
    return {
      ok: false,
      error: typeof record['error'] === 'string' ? record['error'] : `HTTP ${response.status}`,
      code: typeof record['code'] === 'string' ? record['code'] : String(response.status),
    };
  } catch {
    return { ok: false, error: 'network', code: 'network' };
  }
}

// Дарозии ID: ҳадди ақал 5. Oxide ҳарфҳои A–F низ дорад.
export function maxIdLength(store: StoreId): number {
  return store === 'freefire' ? 12 : store === 'wuwa' ? 13 : 18;
}
export function isPlayerId(store: StoreId, value: string): boolean {
  const chars = store === 'oxide' ? '[0-9A-F]' : '\\d';
  return new RegExp(`^${chars}{5,${maxIdLength(store)}}$`).test(value);
}
export function cleanPlayerId(store: StoreId, value: string): string {
  return store === 'oxide' ? value.toUpperCase().replace(/[^0-9A-F]/g, '') : value.replace(/\D/g, '');
}

export const WUWA_SERVERS = ['America', 'Europe', 'Asia', 'SEA', 'HMT'];

// Мағозаҳое, ки дар онҳо ник ихтиёрӣ аст. Холӣ = ник барои ҳама ҳатмӣ.
const OPTIONAL_NICKNAME: StoreId[] = [];
export function nicknameOptional(store: StoreId): boolean {
  return OPTIONAL_NICKNAME.includes(store);
}

// ---------- асъор: танҳо барои намоиш; пардохт ҳамеша бо сомонӣ ----------

export type Currency = 'TJS' | 'RUB' | 'USD';
export const CURRENCIES: Currency[] = ['TJS', 'RUB', 'USD'];
const TJS_PER_UNIT: Record<Currency, number> = { TJS: 1, RUB: 0.1138, USD: 9.47 };
let shown: Currency = 'TJS';
export function setShownCurrency(value: Currency): void { shown = value; }
export function showPrice(tjs: number, digits = 2): string {
  return `${(tjs / TJS_PER_UNIT[shown]).toFixed(digits)} ${shown}`;
}
export function isConverted(): boolean { return shown !== 'TJS'; }

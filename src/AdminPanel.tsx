import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  CircleAlert,
  ImagePlus,
  Pencil,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { assetUrl } from './assets';
import {
  PACK_GROUPS,
  STORES,
  STORE_CATEGORIES,
  STORE_LABELS,
  adminRequest,
  formatPercent,
  money,
  priceDisplay,
  resolveImage,
  round2,
  toStoreId,
} from './catalog';
import type { AdminResult, Behavior, CatalogPayload, HeroImages, Language, Localized, Product, StoreId } from './catalog';

const LANGS: Language[] = ['tj', 'ru', 'en'];
const MAX_UPLOAD_BYTES = 800 * 1024;

import AdminBalances from './AdminBalances';
import { WALLET_TEXT } from './wallet';
type Tab = 'products' | 'create' | 'hero' | 'balance';
type SelectionMode = 'multi' | 'single' | 'limited';
type Notice = { kind: 'ok' | 'error'; text: string };
type Draft = {
  key: string | null;
  store: StoreId;
  category: string;
  name: Localized;
  description: Localized;
  price: string;
  compareAt: string;
  discountPercent: string;
  discountEnabled: boolean;
  image: string;
  imageData: string | null;
  mode: SelectionMode;
  maxQty: string;
  behavior: Behavior;
};

type AdminPanelProps = {
  t: (key: string) => string;
  language: Language;
  initData: string;
  catalog: Product[];
  heroImages: HeroImages;
  onCatalog: (payload: CatalogPayload) => void;
  onClose: () => void;
};

function firstCategory(store: StoreId): string {
  return STORE_CATEGORIES[store][0] ?? '';
}

function emptyDraft(store: StoreId, category: string): Draft {
  return {
    key: null,
    store,
    category,
    name: { tj: '', ru: '', en: '' },
    description: { tj: '', ru: '', en: '' },
    price: '',
    compareAt: '',
    discountPercent: '',
    discountEnabled: false,
    image: '',
    imageData: null,
    mode: 'multi',
    maxQty: '',
    behavior: 'standard',
  };
}

function draftFrom(product: Product): Draft {
  return {
    key: product.key,
    store: product.store,
    category: product.category,
    name: { ...product.name },
    description: { ...product.description },
    price: String(product.price),
    compareAt: product.compareAt === null ? '' : String(product.compareAt),
    discountPercent: product.discountPercent > 0 ? String(product.discountPercent) : '',
    discountEnabled: product.discountEnabled,
    image: product.image,
    imageData: null,
    mode: product.maxQty === 1 ? 'single' : product.maxQty > 1 ? 'limited' : 'multi',
    maxQty: product.maxQty > 1 ? String(product.maxQty) : '',
    behavior: product.behavior,
  };
}

function parseNumber(text: string): number {
  const cleaned = text.trim().replace(',', '.');
  return cleaned === '' || !/^\d+(\.\d+)?$/.test(cleaned) ? Number.NaN : Number(cleaned);
}

/** Checks the form; returns a translation key for the first problem, or the payload to send. */
function buildProductPayload(draft: Draft): { error: string } | { product: Record<string, unknown> } {
  if (!draft.name.tj.trim() && !draft.name.ru.trim() && !draft.name.en.trim()) return { error: 'adminErrName' };
  const price = parseNumber(draft.price);
  if (!Number.isFinite(price) || price <= 0 || price > 100000) return { error: 'adminErrPrice' };
  let compareAt: number | null = null;
  if (draft.compareAt.trim()) {
    compareAt = parseNumber(draft.compareAt);
    if (!Number.isFinite(compareAt) || compareAt <= price) return { error: 'adminErrCompare' };
  }
  let discountPercent = 0;
  if (draft.discountPercent.trim()) {
    discountPercent = parseNumber(draft.discountPercent);
    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 95) return { error: 'adminErrDiscount' };
  }
  if (draft.discountEnabled && discountPercent < 1) return { error: 'adminErrDiscount' };
  let maxQty = 0;
  if (draft.mode === 'single') maxQty = 1;
  if (draft.mode === 'limited') {
    maxQty = parseNumber(draft.maxQty);
    if (!Number.isInteger(maxQty) || maxQty < 2 || maxQty > 999) return { error: 'adminErrQty' };
  }
  if (!draft.image && !draft.imageData) return { error: 'adminErrImage' };
  return {
    product: {
      ...(draft.key ? { key: draft.key } : {}),
      store: draft.store,
      category: draft.category,
      name: draft.name,
      description: draft.description,
      price: round2(price),
      compareAt,
      discountPercent: round2(discountPercent),
      discountEnabled: draft.discountEnabled,
      maxQty,
      behavior: draft.store === 'freefire' ? (draft.behavior === 'level' || draft.behavior === 'level_all' ? draft.behavior : 'standard')
        : draft.store === 'pubg' && draft.category === 'packs' ? PACK_GROUPS.find((group) => group === draft.behavior) ?? 'g_extra'
        : 'standard',
    },
  };
}

/** Shrinks and re-encodes an upload (WebP keeps transparency) so it stays under the server limit. */
function processImage(file: File, maxSide: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('file-read-failed'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('image-decode-failed'));
      image.onload = () => {
        let side = maxSide;
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext('2d');
          if (!context) {
            reject(new Error('canvas-unavailable'));
            return;
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          let data = canvas.toDataURL('image/webp', 0.9);
          if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/png');
          if (data.length * 0.75 <= MAX_UPLOAD_BYTES) {
            resolve(data);
            return;
          }
          side = Math.round(side * 0.7);
        }
        reject(new Error('image-too-large'));
      };
      image.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

function AdminPanel({ t, language, initData, catalog, heroImages, onCatalog, onClose }: AdminPanelProps) {
  const [tab, setTab] = useState<Tab>('products');
  const [store, setStore] = useState<StoreId>('freefire');
  const [category, setCategory] = useState<string>(firstCategory('freefire'));
  const [editDraft, setEditDraft] = useState<Draft | null>(null);
  const [createDraft, setCreateDraft] = useState<Draft>(() => emptyDraft('freefire', firstCategory('freefire')));
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const rows = catalog.filter((item) => item.store === store && item.category === category).sort((a, b) => a.sort - b.sort);

  const errorText = (result: Extract<AdminResult, { ok: false }>): string => {
    if (result.code === 'migrations_required') return t('adminErrMigrations');
    if (result.code === '401' || result.code === '403') return t('adminErrForbidden');
    if (result.code === 'network') return t('adminErrNetwork');
    return `${t('adminErrServer')}: ${result.error}`;
  };

  const run = async (action: string, payload: Record<string, unknown>, successKey: string): Promise<boolean> => {
    setBusy(true);
    setNotice(null);
    const result = await adminRequest(action, initData, payload);
    setBusy(false);
    if (result.ok) {
      onCatalog(result.catalog);
      setNotice({ kind: 'ok', text: t(successKey) });
      return true;
    }
    setNotice({ kind: 'error', text: errorText(result) });
    return false;
  };

  const move = (index: number, target: number): void => {
    const keys = rows.map((item) => item.key);
    const moved = keys.splice(index, 1);
    keys.splice(target, 0, ...moved);
    void run('reorder', { store, category, keys }, 'adminSaved');
  };

  const saveDraft = async (draft: Draft): Promise<boolean> => {
    const built = buildProductPayload(draft);
    if ('error' in built) {
      setNotice({ kind: 'error', text: t(built.error) });
      return false;
    }
    return run('product-save', { product: built.product, image: draft.imageData }, 'adminSaved');
  };

  const saveEdit = async (): Promise<void> => {
    if (!editDraft) return;
    if (await saveDraft(editDraft)) {
      setStore(editDraft.store);
      setCategory(editDraft.category);
      setEditDraft(null);
    }
  };

  const saveCreate = async (): Promise<void> => {
    if (await saveDraft(createDraft)) {
      setStore(createDraft.store);
      setCategory(createDraft.category);
      setCreateDraft(emptyDraft(createDraft.store, createDraft.category));
      setTab('products');
    }
  };

  const removeProduct = async (key: string): Promise<void> => {
    setConfirmKey(null);
    await run('product-delete', { key }, 'adminDeleted');
  };

  const uploadHero = async (target: StoreId, event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const image = await processImage(file, 1200);
      await run('hero', { store: target, image }, 'adminSaved');
    } catch {
      setNotice({ kind: 'error', text: t('adminErrImageFile') });
    }
  };

  const openTab = (next: Tab): void => {
    setTab(next);
    setNotice(null);
    setConfirmKey(null);
    setEditDraft(null);
  };

  return (
    <div className="overlay admin-overlay">
      <button className="overlay-backdrop" type="button" onClick={onClose} aria-label={t('close')} />
      <aside className="side-panel admin-panel" role="dialog" aria-label={t('adminPanel')}>
        <div className="panel-header">
          <div><p className="eyebrow"><ShieldCheck size={14} /> ASTJ</p><h2>{t('adminPanel')}</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t('close')}><X size={18} /></button>
        </div>
        <div className="admin-tabs" role="tablist">
          {(['products', 'create', 'hero', 'balance'] as Tab[]).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? 'active' : ''} onClick={() => openTab(item)}>
              {item === 'balance' ? WALLET_TEXT[language].adminTab : t(item === 'products' ? 'adminProducts' : item === 'create' ? 'adminCreate' : 'adminHero')}
            </button>
          ))}
        </div>
        {notice && <p className={`admin-notice ${notice.kind}`} role="status">{notice.kind === 'ok' ? <Check size={15} /> : <CircleAlert size={15} />} {notice.text}</p>}

        {tab === 'balance' && <AdminBalances initData={initData} language={language} />}

        {tab === 'products' && !editDraft && <>
          <div className="admin-filters">
            <label className="admin-field"><span>{t('adminStore')}</span>
              <select value={store} onChange={(event) => { const next = toStoreId(event.target.value); setStore(next); setCategory(firstCategory(next)); setConfirmKey(null); }}>
                {STORES.map((item) => <option key={item} value={item}>{STORE_LABELS[item]}</option>)}
              </select>
            </label>
            <label className="admin-field"><span>{t('adminCategory')}</span>
              <select value={category} onChange={(event) => { setCategory(event.target.value); setConfirmKey(null); }}>
                {STORE_CATEGORIES[store].map((item) => <option key={item} value={item}>{t(item)}</option>)}
              </select>
            </label>
          </div>
          {rows.length === 0 ? <p className="admin-empty">{t('adminEmpty')}</p> : <div className="admin-list">
            {rows.map((product, index) => {
              const display = priceDisplay(product);
              const name = product.name[language];
              return <article className="admin-row" key={product.key}>
                <img src={resolveImage(product.image)} alt="" />
                <div className="admin-row-info">
                  <strong>{name}</strong>
                  <span>{display.original !== null && <s>{money(display.original)}</s>} <b>{money(display.price)} {t('currency')}</b>{display.percent !== null && <em>−{formatPercent(display.percent)}%</em>}</span>
                </div>
                <div className="admin-row-actions">
                  <button type="button" disabled={busy || index === 0} onClick={() => move(index, 0)} aria-label={`${t('adminMoveTop')}: ${name}`}><ChevronsUp size={15} /></button>
                  <button type="button" disabled={busy || index === 0} onClick={() => move(index, index - 1)} aria-label={`${t('adminMoveUp')}: ${name}`}><ChevronUp size={15} /></button>
                  <button type="button" disabled={busy || index === rows.length - 1} onClick={() => move(index, index + 1)} aria-label={`${t('adminMoveDown')}: ${name}`}><ChevronDown size={15} /></button>
                  <button type="button" disabled={busy || index === rows.length - 1} onClick={() => move(index, rows.length - 1)} aria-label={`${t('adminMoveBottom')}: ${name}`}><ChevronsDown size={15} /></button>
                  <button type="button" disabled={busy} onClick={() => { setNotice(null); setConfirmKey(null); setEditDraft(draftFrom(product)); }} aria-label={`${t('adminEdit')}: ${name}`}><Pencil size={15} /></button>
                  <button type="button" className="danger" disabled={busy} onClick={() => setConfirmKey(product.key)} aria-label={`${t('adminDelete')}: ${name}`}><Trash2 size={15} /></button>
                </div>
                {confirmKey === product.key && <div className="admin-confirm">
                  <span>{t('adminDeleteConfirm')}</span>
                  <button type="button" className="danger" disabled={busy} onClick={() => void removeProduct(product.key)}>{t('adminYesDelete')}</button>
                  <button type="button" onClick={() => setConfirmKey(null)}>{t('adminCancel')}</button>
                </div>}
              </article>;
            })}
          </div>}
        </>}

        {tab === 'products' && editDraft && <ProductForm t={t} draft={editDraft} busy={busy} onChange={setEditDraft} onSave={() => void saveEdit()} onCancel={() => { setEditDraft(null); setNotice(null); }} onImageError={() => setNotice({ kind: 'error', text: t('adminErrImageFile') })} />}

        {tab === 'create' && <ProductForm t={t} draft={createDraft} busy={busy} onChange={setCreateDraft} onSave={() => void saveCreate()} onCancel={() => { setCreateDraft(emptyDraft(store, category)); openTab('products'); }} onImageError={() => setNotice({ kind: 'error', text: t('adminErrImageFile') })} />}

        {tab === 'hero' && <div className="admin-hero-grid">
          {STORES.map((item) => {
            const current = heroImages[item];
            return <section className="admin-hero-card" key={item}>
              <h3>{t(item === 'freefire' ? 'adminHeroFreefire' : item === 'pubg' ? 'adminHeroPubg' : item === 'bloodstrike' ? 'adminHeroBloodStrike' : item === 'oxide' ? 'adminHeroOxide' : item === 'wuwa' ? 'adminHeroWuwa' : 'adminHeroTelegram')}</h3>
              <div className="admin-hero-preview">
                {current ? <img src={resolveImage(current)} alt="" /> : item !== 'telegram' ? <img src={assetUrl(item === 'oxide' ? 'stores/oxide.webp' : item === 'wuwa' ? 'stores/wuwa.webp' : item === 'pubg' ? 'stores/pubg.webp' : item === 'bloodstrike' ? 'stores/bloodstrike.webp' : 'ff-icon.png')} alt="" /> : <span className="hero-placeholder small"><Send size={38} /></span>}
              </div>
              {!current && <p>{t('adminHeroDefault')}</p>}
              <div className="admin-actions">
                <label className={`primary-button compact ${busy ? 'is-disabled' : ''}`}><ImagePlus size={16} /> <span>{t('adminUpload')}</span>
                  <input className="hidden-file" type="file" accept="image/*" disabled={busy} onChange={(event) => void uploadHero(item, event)} />
                </label>
                {current && <button className="ghost-button" type="button" disabled={busy} onClick={() => void run('hero', { store: item, image: null }, 'adminSaved')}><RotateCcw size={15} /> {t('adminReset')}</button>}
              </div>
            </section>;
          })}
        </div>}
      </aside>
    </div>
  );
}

type ProductFormProps = {
  t: (key: string) => string;
  draft: Draft;
  busy: boolean;
  onChange: (draft: Draft) => void;
  onSave: () => void;
  onCancel: () => void;
  onImageError: () => void;
};

function ProductForm({ t, draft, busy, onChange, onSave, onCancel, onImageError }: ProductFormProps) {
  const price = parseNumber(draft.price);
  const percent = parseNumber(draft.discountPercent);
  const showNewPrice = draft.discountEnabled && Number.isFinite(price) && price > 0 && Number.isFinite(percent) && percent >= 1 && percent <= 95;
  const preview = draft.imageData ?? (draft.image ? resolveImage(draft.image) : '');

  const pickImage = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      onChange({ ...draft, imageData: await processImage(file, 800) });
    } catch {
      onImageError();
    }
  };

  return <form className="admin-form" onSubmit={(event) => { event.preventDefault(); onSave(); }}>
    <div className="admin-filters">
      <label className="admin-field"><span>{t('adminStore')}</span>
        <select value={draft.store} onChange={(event) => { const next = toStoreId(event.target.value); onChange({ ...draft, store: next, category: firstCategory(next), behavior: 'standard' }); }}>
          {STORES.map((item) => <option key={item} value={item}>{STORE_LABELS[item]}</option>)}
        </select>
      </label>
      <label className="admin-field"><span>{t('adminCategory')}</span>
        <select value={draft.category} onChange={(event) => onChange({ ...draft, category: event.target.value })}>
          {STORE_CATEGORIES[draft.store].map((item) => <option key={item} value={item}>{t(item)}</option>)}
        </select>
      </label>
    </div>
    {LANGS.map((lang) => <div className="admin-filters" key={lang}>
      <label className="admin-field"><span>{t('adminName')} ({lang.toUpperCase()})</span>
        <input type="text" maxLength={80} value={draft.name[lang]} onChange={(event) => onChange({ ...draft, name: { ...draft.name, [lang]: event.target.value } })} />
      </label>
      <label className="admin-field"><span>{t('adminDescription')} ({lang.toUpperCase()})</span>
        <input type="text" maxLength={120} value={draft.description[lang]} onChange={(event) => onChange({ ...draft, description: { ...draft.description, [lang]: event.target.value } })} />
      </label>
    </div>)}
    <div className="admin-filters">
      <label className="admin-field"><span>{t('adminPrice')}</span>
        <input type="text" inputMode="decimal" value={draft.price} onChange={(event) => onChange({ ...draft, price: event.target.value })} />
      </label>
      <label className="admin-field"><span>{t('adminCompare')}</span>
        <input type="text" inputMode="decimal" value={draft.compareAt} onChange={(event) => onChange({ ...draft, compareAt: event.target.value })} />
      </label>
    </div>
    <fieldset className="admin-group">
      <legend>{t('adminDiscount')}</legend>
      <div className="admin-filters">
        <label className="admin-field"><span>{t('adminDiscountPercent')}</span>
          <input type="text" inputMode="decimal" value={draft.discountPercent} onChange={(event) => onChange({ ...draft, discountPercent: event.target.value })} />
        </label>
        <button className="admin-toggle" type="button" role="switch" aria-checked={draft.discountEnabled} onClick={() => onChange({ ...draft, discountEnabled: !draft.discountEnabled })}>
          <span className={`switch ${draft.discountEnabled ? 'on' : ''}`}><span /></span><span>{t('adminDiscountOn')}</span>
        </button>
      </div>
      {showNewPrice && <p className="admin-price-preview">{t('adminNewPrice')}: <s>{money(price)}</s> <b>{money(round2(price * (1 - percent / 100)))} {t('currency')}</b> <em>−{formatPercent(percent)}%</em></p>}
    </fieldset>
    <fieldset className="admin-group">
      <legend>{t('adminBehavior')}</legend>
      <div className="admin-filters">
        <label className="admin-field"><span>{t('adminBehavior')}</span>
          <select value={draft.mode} onChange={(event) => onChange({ ...draft, mode: event.target.value === 'single' ? 'single' : event.target.value === 'limited' ? 'limited' : 'multi' })}>
            <option value="multi">{t('adminBehaviorMulti')}</option>
            <option value="single">{t('adminBehaviorSingle')}</option>
            <option value="limited">{t('adminBehaviorLimited')}</option>
          </select>
        </label>
        {draft.mode === 'limited' && <label className="admin-field"><span>{t('adminMaxQty')}</span>
          <input type="text" inputMode="numeric" value={draft.maxQty} onChange={(event) => onChange({ ...draft, maxQty: event.target.value.replace(/\D/g, '') })} />
        </label>}
        {draft.store === 'freefire' && <label className="admin-field"><span>{t('adminLevelRule')}</span>
          <select value={draft.behavior} onChange={(event) => onChange({ ...draft, behavior: event.target.value === 'level' ? 'level' : event.target.value === 'level_all' ? 'level_all' : 'standard' })}>
            <option value="standard">{t('adminLevelNone')}</option>
            <option value="level">{t('adminLevelOne')}</option>
            <option value="level_all">{t('adminLevelAll')}</option>
          </select>
        </label>}
      </div>
    </fieldset>
    {draft.store === 'pubg' && draft.category === 'packs' && <label className="admin-field"><span>{t('adminPackGroup')}</span>
      <select value={PACK_GROUPS.find((group) => group === draft.behavior) ?? 'g_extra'} onChange={(event) => onChange({ ...draft, behavior: PACK_GROUPS.find((group) => group === event.target.value) ?? 'g_extra' })}>
        {PACK_GROUPS.map((group) => <option key={group} value={group}>{t(group)}</option>)}
      </select>
    </label>}
    <fieldset className="admin-group">
      <legend>{t('adminImage')}</legend>
      <div className="admin-image-row">
        <div className="admin-image-preview">{preview ? <img src={preview} alt="" /> : <ImagePlus size={24} />}</div>
        <label className="ghost-button"><ImagePlus size={15} /> <span>{t('adminChooseImage')}</span>
          <input className="hidden-file" type="file" accept="image/*" onChange={(event) => void pickImage(event)} />
        </label>
      </div>
    </fieldset>
    <div className="admin-actions">
      <button className="primary-button" type="submit" disabled={busy}><Save size={16} /> {busy ? t('adminSaving') : t('adminSave')}</button>
      <button className="ghost-button" type="button" disabled={busy} onClick={onCancel}>{t('adminCancel')}</button>
    </div>
  </form>;
}

export default AdminPanel;

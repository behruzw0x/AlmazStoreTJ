import { showPrice } from './catalog';
import SnowCap from './SnowCap';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock3, Copy, Download, Package, RefreshCw, WifiOff, X } from 'lucide-react';
import { formatDateTime } from './time';
import './orders.css';

type Lang = 'tj' | 'ru' | 'en';
export type OrderView = { id: string; uid: string; pkgName: string; price: string; status: string; date: string; store?: string; nickname?: string; payment?: string };
export type OrderStats = { spent: number; total: number; completed: number; rejected: number };

const TEXT = {
  tj: { spent: 'Харид шудааст', totalOrders: 'Фармоишҳо', accepted: 'Қабул шуд', rejected: 'Рад шуд', orders: 'Фармоишҳо', empty: 'Фармоишҳои шумо дар ин ҷо пайдо мешаванд', receipt: 'Чеки фармоиш', nick: 'Ник дар FF', userName: 'Номи корбар', uid: 'UID', recipient: 'Қабулкунанда', pack: 'Баста', time: 'Вақт', pay: 'Пардохт', total: 'Ҳамагӣ', other: 'Бонки дигар',
    title: { pending: 'Фармоиш фиристода шуд', processing: 'Фармоиш иҷро мешавад', completed: 'Фармоиш иҷро шуд', rejected: 'Фармоиш рад шуд' },
    hint: { pending: 'Пардохт санҷида мешавад, одатан 1-5 дақиқа', processing: 'Каме сабр кунед', completed: 'Бомуваффақият иҷро шуд', rejected: 'Барои сабабаш ба пуштибонӣ нависед' },
    status: { pending: 'Дар интизорӣ', processing: 'Дар ҳоли иҷро', completed: 'Иҷро шуд', rejected: 'Рад шуд' },
    steps: ['Фиристода шуд', 'Санҷиши пардохт', 'Иҷро'], stamp: 'ИҶРО ШУД', again: 'Фармоиши нав', save: 'Захираи чек', problem: 'Мушкил дорам', saved: 'Чек ба чати бот фиристода шуд', fail: 'Фиристода нашуд', copied: 'Нусха шуд', more: 'Муфассал', updating: 'Навсозӣ…', unknown: 'Номаълум', offline: 'Пайвастшавӣ нест. Аз нав кӯшиш мешавад…' },
  ru: { spent: 'Покупок на сумму', totalOrders: 'Заказы', accepted: 'Принято', rejected: 'Отклонено', orders: 'Заказы', empty: 'Здесь появятся ваши заказы', receipt: 'Чек заказа', nick: 'Ник в FF', userName: 'Имя пользователя', uid: 'UID', recipient: 'Получатель', pack: 'Пакет', time: 'Время', pay: 'Оплата', total: 'Итого', other: 'Другой банк',
    title: { pending: 'Заказ отправлен', processing: 'Заказ выполняется', completed: 'Заказ выполнен', rejected: 'Заказ отклонён' },
    hint: { pending: 'Проверяем оплату, обычно 1-5 минут', processing: 'Немного подождите', completed: 'Успешно выполнен', rejected: 'Напишите в поддержку, чтобы узнать причину' },
    status: { pending: 'Ожидает', processing: 'Выполняется', completed: 'Выполнен', rejected: 'Отклонён' },
    steps: ['Отправлен', 'Проверка оплаты', 'Выполнение'], stamp: 'ВЫПОЛНЕН', again: 'Новый заказ', save: 'Сохранить чек', problem: 'Есть проблема', saved: 'Чек отправлен в чат бота', fail: 'Не отправлено', copied: 'Скопировано', more: 'Подробнее', updating: 'Обновление…', unknown: 'Неизвестно', offline: 'Нет соединения. Пробуем снова…' },
  en: { spent: 'Total purchased', totalOrders: 'Orders', accepted: 'Completed', rejected: 'Rejected', orders: 'Orders', empty: 'Your orders will appear here', receipt: 'Order receipt', nick: 'FF nickname', userName: 'User name', uid: 'UID', recipient: 'Recipient', pack: 'Package', time: 'Time', pay: 'Payment', total: 'Total', other: 'Other bank',
    title: { pending: 'Order submitted', processing: 'Order in progress', completed: 'Order completed', rejected: 'Order rejected' },
    hint: { pending: 'Checking your payment, usually 1-5 minutes', processing: 'Please wait a moment', completed: 'Successfully completed', rejected: 'Contact support to learn why' },
    status: { pending: 'Pending', processing: 'Processing', completed: 'Completed', rejected: 'Rejected' },
    steps: ['Submitted', 'Payment check', 'Delivery'], stamp: 'COMPLETED', again: 'New order', save: 'Save receipt', problem: 'I have a problem', saved: 'Receipt sent to the bot chat', fail: 'Not sent', copied: 'Copied', more: 'Details', updating: 'Updating…', unknown: 'Unknown', offline: 'No connection. Retrying…' },
};
type Tx = (typeof TEXT)['tj'];
type Status = keyof Tx['title'];
const statusOf = (value: string): Status => (value === 'completed' || value === 'rejected' || value === 'processing' ? value : 'pending');

function rowsOf(order: OrderView, tx: Tx): [string, string][] {
  const telegram = order.store === 'telegram';
  const nickLabel = order.store === 'pubg' ? tx.nick.replace('FF', 'PUBG') : tx.nick;
  const rows: [string, string][] = [];
  if (!telegram && order.nickname) rows.push([nickLabel, order.nickname]);
  rows.push([telegram ? tx.recipient : tx.uid, order.uid]);
  if (telegram) rows.push([tx.userName, order.nickname || order.uid]);
  rows.push([tx.pack, order.pkgName], [tx.time, formatDateTime(order.date)]);
  if (order.payment) rows.push([tx.pay, order.payment === 'alif' ? 'Alif Mobi' : order.payment === 'dc' ? 'Dushanbe City' : tx.other]);
  return rows;
}

// Фармоишҳое, ки ҳолаташонро дар ин кушодани апп сервер тасдиқ кардааст
const confirmed = new Set<string>();
const isOpen = (value: string) => ['pending', 'processing'].includes(statusOf(value));

// Чекро дар шаблони бренд мекашем, то бот онро ба чати муштарӣ фиристад
declare global {
  interface Window { drawReceiptCard: (canvas: HTMLCanvasElement, data: Record<string, string>) => Promise<HTMLCanvasElement> }
}

async function drawReceipt(order: OrderView): Promise<string> {
  const canvas = await window.drawReceiptCard(document.createElement('canvas'), {
    id: order.id, pkg: order.pkgName, price: order.price, recipient: order.uid,
    name: order.nickname || (order.store === 'telegram' ? order.uid : ''), date: formatDateTime(order.date),
  });
  return canvas.toDataURL('image/png');
}

type Props = { snow: boolean; api: string; initData: string; language: Lang; orders: OrderView[]; focusId: string | null; onClose: () => void; onNewOrder: () => void; onProblem: (orderId: string) => void; onSync: (orders: OrderView[]) => void; stats?: OrderStats; onStats?: (stats: OrderStats) => void };

export default function OrdersPanel({ snow, api, initData, language, orders, focusId, onClose, onNewOrder, onProblem, onSync, stats, onStats }: Props) {
  const tx = TEXT[language] ?? TEXT.tj;
  const [sync, setSync] = useState<'loading' | 'ok' | 'offline'>(initData ? 'loading' : 'ok');
  const syncRef = useRef(onSync);
  syncRef.current = onSync;
  const [selectedId, setSelectedId] = useState<string | null>(focusId);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setSelectedId(focusId), [focusId]);

  const list = orders;
  const selected = list.find((o) => o.id === selectedId);
  // Ҳолати нотамоме, ки сервер ҳанӯз тасдиқ накардааст, ҳамчун ҳақиқат нишон дода намешавад
  const stale = (order: OrderView) => Boolean(initData) && sync !== 'ok' && isOpen(order.status) && !confirmed.has(order.id);
  const retry = sync === 'offline' || list.some((o) => isOpen(o.status));
  const delay = sync === 'offline' || (selected && isOpen(selected.status)) ? 5000 : 15000;
  const busy = useRef(false);

  const load = useRef<() => Promise<void>>(async () => undefined);
  load.current = async () => {
    if (!initData || busy.current) return;
    busy.current = true;
    const abort = new AbortController();
    const limit = window.setTimeout(() => abort.abort(), 20000);
    try {
      const res = await fetch(`${api}/my-orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData }), signal: abort.signal });
      const data = await res.json();
      if (!data?.success || !Array.isArray(data.orders)) throw new Error('bad-response');
      if (data.stats && onStats) onStats({ spent: Number(data.stats.spent || 0), total: Number(data.stats.total || 0), completed: Number(data.stats.completed || 0), rejected: Number(data.stats.rejected || 0) });
      const fresh: OrderView[] = data.orders.map((o: Record<string, unknown>) => ({
        id: String(o.order_id || ''), uid: String(o.uid || ''), pkgName: String(o.package_name || ''), price: `${o.price} TJS`,
        status: String(o.status || 'pending'), date: String(o.created_at || ''), store: ['telegram', 'pubg', 'bloodstrike', 'oxide', 'wuwa'].includes(String(o.service_type)) ? String(o.service_type) : 'freefire',
        nickname: String(o.nickname || ''), payment: String(o.payment || ''),
      }));
      fresh.forEach((o) => confirmed.add(o.id));
      syncRef.current(fresh);
      setSync('ok');
    } catch {
      setSync('offline');
    } finally {
      window.clearTimeout(limit);
      busy.current = false;
    }
  };

  useEffect(() => {
    const now = () => void load.current();
    now();
    window.addEventListener('online', now);
    return () => window.removeEventListener('online', now);
  }, [api, initData]);

  useEffect(() => {
    if (!retry) return;
    const timer = window.setInterval(() => void load.current(), delay);
    return () => window.clearInterval(timer);
  }, [retry, delay]);

  const flash = (message: string) => { setNote(message); window.setTimeout(() => setNote(''), 2500); };
  const copy = (id: string) => { void navigator.clipboard?.writeText(id).then(() => flash(tx.copied)).catch(() => undefined); };

  const save = async (order: OrderView) => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`${api}/receipt/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData, orderId: order.id, image: await drawReceipt(order) }) });
      const data = await res.json();
      flash(data?.success ? tx.saved : tx.fail);
    } catch {
      flash(tx.fail);
    } finally {
      setSaving(false);
    }
  };

  const status = selected ? statusOf(selected.status) : 'pending';
  const stage = status === 'completed' ? 3 : status === 'processing' ? 2 : 1;

  return (
    <div className="overlay">
      <button className="overlay-backdrop" type="button" onClick={onClose} aria-label={tx.orders} />
      <aside className="side-panel orders-panel">
        <div className="panel-header">
          {selected
            ? <button className="receipt-back" type="button" onClick={() => setSelectedId(null)}><ChevronLeft size={20} /> {tx.orders}</button>
            : <div><p className="eyebrow"><Package size={14} /> {tx.orders}</p><h2>{tx.orders}</h2></div>}
          <button className="icon-button" type="button" onClick={onClose} aria-label={tx.orders}><X size={18} /></button>
        </div>

        <div className="snow-host"><section className="order-stats" aria-label="Order statistics">
          <div className="order-stat-main"><span>{tx.spent}</span><strong>{showPrice(stats?.spent ?? orders.reduce((sum, item) => sum + (statusOf(item.status) === 'completed' ? (Number.parseFloat(item.price.replace(/[^0-9.]/g, '')) || 0) : 0), 0))}</strong></div>
          <div className="order-stat-grid">
            <span><small>{tx.totalOrders}</small><b>{stats?.total ?? orders.length}</b></span>
            <span><small>{tx.accepted}</small><b>{stats?.completed ?? orders.filter((item) => statusOf(item.status) === 'completed').length}</b></span>
            <span><small>{tx.rejected}</small><b>{stats?.rejected ?? orders.filter((item) => statusOf(item.status) === 'rejected').length}</b></span>
          </div>
        </section>{snow && <SnowCap depth={13} radius={17} />}</div>

        {sync === 'offline' && <p className="sync-line"><WifiOff size={13} /> {tx.offline}</p>}

        {!selected ? (
          list.length === 0 ? <div className="empty-state"><Package size={34} /><p>{tx.empty}</p></div> : (
            <div className="orders-list">
              {list.map((order) => (
                <button className="order-history-card receipt-item" type="button" key={order.id} onClick={() => setSelectedId(order.id)}>
                  <span>
                    <strong>{order.id}</strong>
                    {stale(order) ? (
                      <em className="item-status unknown">
                        {sync === 'loading' ? <RefreshCw className="spin" size={12} /> : <WifiOff size={12} />}
                        {sync === 'loading' ? tx.updating : tx.unknown}
                      </em>
                    ) : (
                      <em className={`item-status ${statusOf(order.status)}`}>
                        {statusOf(order.status) === 'completed' ? <Check size={13} /> : statusOf(order.status) === 'rejected' ? <X size={13} /> : <Clock3 size={13} />}
                        {tx.status[statusOf(order.status)]}
                      </em>
                    )}
                  </span>
                  <span className="item-product"><p>{order.pkgName}</p><b>{showPrice(Number.parseFloat(order.price) || 0)}</b></span>
                  <span><small>{formatDateTime(order.date)}</small><span className="item-more">{tx.more}<ChevronRight size={15} /></span></span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className={`receipt ${status}`}>
            <div className="receipt-badge" key={status}>{status === 'completed' ? <Check size={32} /> : status === 'rejected' ? <X size={32} /> : <Clock3 size={32} />}</div>
            <h3>{tx.title[status]}</h3>
            <p className="receipt-hint">{stale(selected) ? (sync === 'loading' ? tx.updating : tx.offline) : tx.hint[status]}</p>
            {status !== 'rejected' && <ol>{tx.steps.map((step, i) => <li key={step} className={i < stage ? 'done' : i === stage ? 'now' : ''}>{step}</li>)}</ol>}
            <div className="ticket">
              <div className="ticket-head">
                <span className="ticket-logo">AS</span>
                <div><small>{tx.receipt}</small><strong>{selected.id}</strong></div>
                <button type="button" onClick={() => copy(selected.id)} aria-label={tx.copied}><Copy size={17} /></button>
              </div>
              <div className="ticket-cut" />
              {rowsOf(selected, tx).map(([label, value]) => <div className="ticket-row" key={label}><span>{label}</span><b>{value}</b></div>)}
              <div className="ticket-cut" />
              <div className="ticket-total"><span>{tx.total}</span><b>{showPrice(Number.parseFloat(selected.price) || 0)}</b></div>
              {status === 'completed' && <div className="ticket-stamp">{tx.stamp}<small>AlmazStoreTJ</small></div>}
            </div>
            {note && <p className="receipt-note">{note}</p>}
            <button className="receipt-main" type="button" onClick={onNewOrder}>{tx.again}</button>
            <div className="receipt-actions">
              {status === 'completed' && !stale(selected) && <button type="button" onClick={() => void save(selected)} disabled={saving || !initData}><Download size={15} /> {tx.save}</button>}
              <button type="button" onClick={() => onProblem(selected.id)}>{tx.problem}</button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

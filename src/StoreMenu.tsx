import { ArrowRight } from 'lucide-react';
import { assetUrl } from './assets';
import { STORES, STORE_LABELS } from './catalog';
import type { StoreId } from './catalog';

type Props = { t: (key: string) => string; onSelect: (store: StoreId) => void };

const SUBTITLE: Record<StoreId, string> = { freefire: 'storeFreefireSub', pubg: 'storePubgSub', telegram: 'storeTelegramSub' };

export default function StoreMenu({ t, onSelect }: Props) {
  return (
    <section className="store-menu" aria-label={t('chooseStore')}>
      <p className="eyebrow">{t('chooseStore')}</p>
      {STORES.map((store, index) => (
        <button key={store} type="button" className={`store-tile tile-${store}`}
          style={{ animationDelay: `${index * 90}ms` }} onClick={() => onSelect(store)}>
          <span className="store-tile-text">
            <strong>{STORE_LABELS[store]}</strong>
            <small>{t(SUBTITLE[store])}</small>
            <i><ArrowRight size={17} /></i>
          </span>
          <span className="store-tile-art"><img src={assetUrl(`stores/${store}.webp`)} alt="" /></span>
        </button>
      ))}
    </section>
  );
}

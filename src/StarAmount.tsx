import './star.css';
import {round2, type Language, type Product, showPrice, isConverted} from './catalog';

export const STAR_KEY = 'stars_custom';
export const STAR_MIN = 50;
export const STAR_MAX = 10000;
export const STAR_RATE = 0.158;

const TEXT = {
  tj: { title: 'Миқдори дилхоҳ', range: 'аз 50 то 10 000', placeholder: 'Масалан: 300', error: 'Аз 50 то 10 000 ситора нависед' },
  ru: { title: 'Своё количество', range: 'от 50 до 10 000', placeholder: 'Например: 300', error: 'Введите от 50 до 10 000 звёзд' },
  en: { title: 'Custom amount', range: '50 to 10,000', placeholder: 'e.g. 300', error: 'Enter 50 to 10,000 stars' },
};

export const starError = (language: Language): string => TEXT[language].error;
export const isStarAmount = (value: number): boolean => Number.isInteger(value) && value >= STAR_MIN && value <= STAR_MAX;
/** Шумораи ситора дар як бастаи тайёр: tgs500 → 500 */
export const starsInPack = (product: Product): number => Number(/^tgs(\d+)$/.exec(product.key)?.[1] ?? parseInt(product.name.en, 10)) || 0;

/** Миқдори дилхоҳ ҳамчун як сатри сабад (нарх = миқдор × курс) */
export function customStarsProduct(amount: number, rate: number): Product {
  const name = `${amount} Stars`;
  return {
    key: STAR_KEY, store: 'telegram', category: 'stars', price: round2(amount * rate), compareAt: null,
    discountPercent: 0, discountEnabled: false, image: '', maxQty: 1, behavior: 'standard', bulkMinQty: 0, bulkPrice: null, sort: 0,
    name: { tj: name, ru: name, en: name }, description: { tj: '', ru: '', en: '' },
  };
}

type Props = { language: Language; value: string; total: number; rate: number; currency: string; onChange: (value: string) => void };

export default function StarAmount({ language, value, total, rate, currency, onChange }: Props) {
  const tx = TEXT[language];
  const amount = Number(value);
  // Ҳангоми навиштан хато нишон намедиҳем, агар рақам ҳанӯз метавонад дуруст шавад
  const invalid = value !== '' && (amount > STAR_MAX || (amount < STAR_MIN && value.length >= 2));
  return <div className={`star-custom ${invalid ? 'has-error' : ''}`}>
    <label className="star-custom-head" htmlFor="star-amount">{tx.title}<span>{tx.range}</span></label>
    <div className={`input-wrap ${invalid ? 'has-error' : ''}`}>
      <span className="star-custom-icon" aria-hidden="true">★</span>
      <input id="star-amount" inputMode="numeric" enterKeyHint="done" autoComplete="off" value={value} placeholder={tx.placeholder}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 5))}
        onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
      <span className="star-custom-unit">Stars</span>
    </div>
    {invalid && <p className="field-error">{tx.error}</p>}
    <div className="star-custom-total"><small>1 ⭐ = {showPrice(rate, isConverted() ? 4 : 3)}</small><strong>{showPrice(total)}</strong></div>
  </div>;
}

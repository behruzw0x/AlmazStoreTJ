// Тамоми апп вақтро бо соати Душанбе (UTC+5) нишон медиҳад.
function parse(value: string): Date {
  // Вақти база (D1) UTC аст, вале бе "Z" меояд.
  return new Date(/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(value) ? `${value.replace(' ', 'T')}Z` : value);
}

function parts(value: string) {
  const date = parse(value);
  if (Number.isNaN(date.getTime())) return null;
  const iso = new Date(date.getTime() + 5 * 3600 * 1000).toISOString();
  return { day: `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`, time: iso.slice(11, 16) };
}

export const formatDateTime = (value: string): string => { const p = parts(value); return p ? `${p.day} · ${p.time}` : ''; };
export const formatClock = (value: string): string => parts(value)?.time ?? '';

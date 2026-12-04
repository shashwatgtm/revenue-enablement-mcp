// Round 7 (4 Dec 2026): public holidays, so a weekend close date never shifts onto Christmas Day, New Year's Day or another
// main holiday and then gets called "the working day". Fixed-date and rule-based holidays only (no moving festival that
// depends on a lunar calendar), for the countries a seller is most likely to name. Anything else gets 25 December and
// 1 January, which are public holidays almost everywhere.
const DAY = 86400000;
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const key = (d: Date) => d.toISOString().slice(0, 10);
// Western Easter Sunday (Meeus / Jones / Butcher)
function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, mo, da);
}
// the nth weekday (0 = Sunday) of a month; n = -1 is the last one
function nthDow(y: number, m: number, dow: number, n: number): Date {
  if (n > 0) { const first = utc(y, m, 1); const add = (dow - first.getUTCDay() + 7) % 7; return utc(y, m, 1 + add + (n - 1) * 7); }
  const last = utc(y, m + 1, 0); const back = (last.getUTCDay() - dow + 7) % 7; return utc(y, m, last.getUTCDate() - back);
}
const plus = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
type H = [Date, string];
// a fixed date that falls on a weekend is observed on the next weekday (UK style) or Friday/Monday (US style)
function observedUk(d: Date, name: string, taken: Set<string>): H {
  let x = d; while (x.getUTCDay() === 0 || x.getUTCDay() === 6 || taken.has(key(x))) x = plus(x, 1);
  taken.add(key(x)); return [x, d.getUTCDay() === 0 || d.getUTCDay() === 6 ? `${name} (observed)` : name];
}
function observedUs(d: Date, name: string): H { const w = d.getUTCDay(); return [w === 6 ? plus(d, -1) : w === 0 ? plus(d, 1) : d, w === 6 || w === 0 ? `${name} (observed)` : name]; }

export function holidaysFor(y: number, cc = ''): H[] {
  const E = easter(y), gf = plus(E, -2), em = plus(E, 1);
  const out: H[] = [];
  const C = cc.toUpperCase();
  const fixed = (m: number, d: number, name: string) => out.push([utc(y, m, d), name]);
  if (C === 'GB') {
    const taken = new Set<string>();
    out.push(observedUk(utc(y, 1, 1), "New Year's Day", taken), [gf, 'Good Friday'], [em, 'Easter Monday'], [nthDow(y, 5, 1, 1), 'Early May bank holiday'], [nthDow(y, 5, 1, -1), 'Spring bank holiday'], [nthDow(y, 8, 1, -1), 'Summer bank holiday']);
    out.push(observedUk(utc(y, 12, 25), 'Christmas Day', taken), observedUk(utc(y, 12, 26), 'Boxing Day', taken));
    return out;
  }
  if (C === 'US') {
    out.push(observedUs(utc(y, 1, 1), "New Year's Day"), [nthDow(y, 1, 1, 3), 'Martin Luther King Jr. Day'], [nthDow(y, 2, 1, 3), "Presidents' Day"], [nthDow(y, 5, 1, -1), 'Memorial Day'], observedUs(utc(y, 6, 19), 'Juneteenth'), observedUs(utc(y, 7, 4), 'Independence Day'), [nthDow(y, 9, 1, 1), 'Labor Day'], [nthDow(y, 11, 4, 4), 'Thanksgiving'], observedUs(utc(y, 12, 25), 'Christmas Day'));
    return out;
  }
  fixed(1, 1, "New Year's Day"); fixed(12, 25, 'Christmas Day');
  switch (C) {
    case 'CA': fixed(7, 1, 'Canada Day'); out.push([gf, 'Good Friday'], [plus(utc(y, 5, 24), -((utc(y, 5, 24).getUTCDay() + 6) % 7)), 'Victoria Day'], [nthDow(y, 9, 1, 1), 'Labour Day'], [nthDow(y, 10, 1, 2), 'Thanksgiving']); fixed(12, 26, 'Boxing Day'); break;
    case 'AU': fixed(1, 26, 'Australia Day'); fixed(4, 25, 'Anzac Day'); out.push([gf, 'Good Friday'], [em, 'Easter Monday']); fixed(12, 26, 'Boxing Day'); break;
    case 'NZ': fixed(2, 6, 'Waitangi Day'); fixed(4, 25, 'Anzac Day'); out.push([gf, 'Good Friday'], [em, 'Easter Monday']); fixed(12, 26, 'Boxing Day'); break;
    case 'IN': fixed(1, 26, 'Republic Day'); fixed(8, 15, 'Independence Day'); fixed(10, 2, 'Gandhi Jayanti'); break;
    case 'SG': fixed(5, 1, 'Labour Day'); fixed(8, 9, 'National Day'); out.push([gf, 'Good Friday']); break;
    case 'AE': fixed(12, 2, 'National Day'); fixed(12, 3, 'National Day'); break;
    case 'DE': fixed(5, 1, 'Labour Day'); fixed(10, 3, 'German Unity Day'); out.push([gf, 'Good Friday'], [em, 'Easter Monday']); fixed(12, 26, 'Second Day of Christmas'); break;
    case 'FR': fixed(5, 1, 'Labour Day'); fixed(5, 8, 'Victory Day'); fixed(7, 14, 'Bastille Day'); fixed(8, 15, 'Assumption'); fixed(11, 1, "All Saints' Day"); fixed(11, 11, 'Armistice Day'); out.push([em, 'Easter Monday']); break;
    case 'NL': fixed(4, 27, "King's Day"); out.push([em, 'Easter Monday']); fixed(12, 26, 'Second Day of Christmas'); break;
    case 'IE': fixed(3, 17, "St Patrick's Day"); out.push([em, 'Easter Monday']); fixed(12, 26, "St Stephen's Day"); break;
    case 'ES': case 'IT': case 'CH': case 'SE': case 'DK': case 'NO': case 'FI': case 'BE': case 'AT': case 'PL': out.push([gf, 'Good Friday'], [em, 'Easter Monday']); fixed(12, 26, 'Boxing Day or Second Day of Christmas'); break;
    case 'JP': fixed(1, 2, 'New Year holiday'); fixed(1, 3, 'New Year holiday'); fixed(12, 31, 'New Year holiday'); break;
    case 'ZA': fixed(12, 16, 'Day of Reconciliation'); fixed(12, 26, 'Day of Goodwill'); fixed(4, 27, 'Freedom Day'); break;
    default: break;
  }
  return out;
}
const cacheH = new Map<string, Map<string, string>>();
/** The name of the public holiday on this date (UTC day) in this country, or '' when it is an ordinary day. */
export function holidayName(d: Date, cc = ''): string {
  const y = d.getUTCFullYear(), k = `${y}|${cc.toUpperCase()}`;
  let m = cacheH.get(k);
  if (!m) { m = new Map(); for (const yy of [y]) for (const [dt, nm] of holidaysFor(yy, cc)) if (!m.has(key(dt))) m.set(key(dt), nm); cacheH.set(k, m); }
  return m.get(key(d)) || '';
}
/** A working day: not a Saturday, not a Sunday, not a public holiday in the country (25 December and 1 January everywhere). */
export function isWorkday(d: Date, cc = ''): boolean { const w = d.getUTCDay(); return w !== 0 && w !== 6 && !holidayName(d, cc); }
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Why a date is not a working day: "a Saturday", "Christmas Day, a public holiday", or '' when it is one. */
export function whyNotWorkday(d: Date, cc = ''): string {
  const h = holidayName(d, cc); if (h) return `${h}, a public holiday`;
  return d.getUTCDay() === 6 ? 'a Saturday' : d.getUTCDay() === 0 ? 'a Sunday' : '';
}
export function prevWorkday(d: Date, cc = ''): Date { let x = new Date(d.getTime()); for (let i = 0; i < 14 && !isWorkday(x, cc); i++) x = plus(x, -1); return x; }
export function nextWorkdayOnOrAfter(d: Date, cc = ''): Date { let x = new Date(d.getTime()); for (let i = 0; i < 14 && !isWorkday(x, cc); i++) x = plus(x, 1); return x; }

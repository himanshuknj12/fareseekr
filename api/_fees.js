// Hotels whose own text says they charge a mandatory fee, while the supplier's cheapest rate listed little or none.
// Value = lowest believable fee per room per night. Offers listing less are hidden. Scanned December 23, 2026 across the 12 city pages.
const F = {};
for (const id of `lp2f2be lp1df47 lp375b2 lp42ab9 lp4b248 lp3aae6 lp33d02 lp20ad8 lp74fb8 lp308ab lp76357 lp65571c01 lp352be lpe1931 lp42d48 lp1aaab lp5ee5c lp27fd2 lp25006 lp20876 lp1f93b lp20555 lp25778 lp21fec lp1f9d8 lp25130 lp74544 lp3b56d lp2a4b2 lp214163 lp201e2 lp38bd2 lp1d14d lp309f2`.split(' ')) F[id] = 8;
F.lp1df47 = 45;  // Rio Las Vegas: publishes $52 a night plus tax
F.lp399d2 = 28;  // South Point Las Vegas: published as $33 a night
export const MIN_FEE = F;
const REAL = 8, FLOOR = 25; // a fee of $8+ a night is a hotel fee rather than a small city tax; under $25 a night in total is not believable
// A room name such as "40USD RSRT CHG" admits a fee. If the rate does not list it, the total is wrong, so hide the offer.
const UNPAID = /(?<!\bno )\b(resort|rsrt|destination|dest)\b[ -]*(fee|chg|charge)\b|\d+ ?usd rsrt/i;
export function honest(id, offers, nights, rooms) {
  const per = n => n / (nights * rooms), fee = o => per(o.later);
  let ok = offers.filter(o => !o.taxUnknown && per(o.total) >= FLOOR);
  ok = ok.filter(o => !UNPAID.test(o.room || '') || fee(o) >= REAL);
  if (F[id]) ok = ok.filter(o => fee(o) >= F[id]);
  // When one rate lists the hotel fee and another at the same hotel does not, trust only the ones that list it.
  return ok.some(o => fee(o) >= REAL) ? ok.filter(o => fee(o) >= REAL) : ok;
}

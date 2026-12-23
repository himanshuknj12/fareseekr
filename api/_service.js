// FareSeekr's own fee per hotel booking, used in every price and on the service fee page.
export const FEE = { rate: 0.10, min: 15, max: 99 };
export const serviceFee = total => Math.min(FEE.max, Math.max(FEE.min, Math.floor(total * FEE.rate + 1e-9))); // whole dollars, rounded down

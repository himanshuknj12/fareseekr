// FareSeekr's own fee per hotel booking: [hotel total below, fee]. Used in every price and on the service fee page.
export const TIERS = [[100, 35], [200, 50], [350, 75], [500, 100], [1000, 175], [1500, 250], [2500, 350]];
export const serviceFee = total => (TIERS.find(([under]) => total < under) || TIERS.at(-1))[1]; // $2,500 and over: highest published fee

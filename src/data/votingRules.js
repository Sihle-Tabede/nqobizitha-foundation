/*
 * Proposed rules for paid voting in the Umuntu Ubongwa Esaphila Awards.
 *
 * TO CONFIRM: the foundation has not approved any of these yet. The 2026 awards charged R2 a
 * vote, so the price starts there; every other number is a suggestion. Change a value here and
 * the rules page, the practice vote, the example results and the admin preview all follow.
 */
export const votingRules = Object.freeze({
  approved: false,
  // Rand for one vote. The same for everyone, and fixed once voting opens.
  pricePerVote: 2,
  // Votes in one payment. Every payment has a bank fee, so very small payments lose most of it.
  minimumVotes: 5,
  // A ceiling on one payment limits the damage a stolen card can do.
  maximumVotes: 500,
  bundles: Object.freeze([5, 10, 25, 50]),
  // A payment that isn't finished in this time is dropped, and nobody is charged.
  paymentMinutes: 30,
  // The live count is hidden for this long before voting closes, until the awards night.
  hiddenHours: 48,
  closingTime: '18:00',
  // Time to raise a question about the count after the full results go up, and to answer it.
  queryDays: 7,
  replyWorkingDays: 5,
  // How long a voter's phone number or email address is kept after the results are final.
  contactDeleteDays: 90,
})

export const paymentMethods = Object.freeze([
  Object.freeze({
    id: 'card',
    label: 'Card',
    description: 'A debit or credit card, on the payment provider’s secure page.',
  }),
  Object.freeze({
    id: 'eft',
    label: 'Instant EFT',
    description: 'Straight from your bank’s app or website.',
  }),
  Object.freeze({
    id: 'scan',
    label: 'Scan to pay',
    description: 'Scan a code with a payment app on your phone.',
  }),
])

export function getPaymentMethod(id) {
  return paymentMethods.find(method => method.id === id) ?? null
}

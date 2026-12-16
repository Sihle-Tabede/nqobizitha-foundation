# Paid voting for the Umuntu Ubongwa Esaphila Awards

How voting should work, why, and what a real voting system has to do before it goes live. This website only has a practice version: nobody can vote or pay here yet.

Decided on 15 December 2026: **voting stays paid** (it helps fund the awards), but a vote counts only once a payment provider confirms the money. **Anyone can vote.** The earlier plan, where only approved uPhongolo voters got one free vote per category, is no longer used.

Every number below is a proposal. The foundation still has to approve them (see "To confirm" at the end).

## What the 2026 complaint taught us

After the 2026 awards, a nominee raised concerns that votes in their category had been rigged. The founder answered in a public Facebook post. That post, and the screenshots in it, show these weak points in the voting system used in 2026:

| What happened in 2026 | What this design does instead |
| --- | --- |
| Votes were paid by bank transfer, and voters sent proof-of-payment slips that someone checked by hand. | People pay on the voting page through a registered payment provider (card, instant EFT, scan-to-pay). Nobody checks slips. |
| Some votes were recorded, then cancelled during checking, because there was no proof of payment and the voters didn't answer emails. | A vote is counted only when the provider confirms the payment, usually within seconds. Unpaid attempts never enter the count, so nothing is cancelled later. The one exception, a payment the bank reverses afterwards, is shown in the public list with its reason. Every payment gets a reference code at once, and anyone can type it into the vote checker to see "Counted" or "Not counted", and why. |
| The live count was hidden two days before voting closed, and votes kept coming in while it was hidden. | When the count is hidden, and for how long, is in the rules before voting opens and is the same for everyone. Votes made while it is hidden are marked in the public list. |
| The voting data sat with the technical partner, so the founder had to ask them for it. | The foundation owns the system and every record. Its own dashboard shows the live count and checks it against the money received. |
| The public answer was a social media post, with screenshots that showed voters' email addresses and phone numbers. The post was to be deleted. | A permanent results page with the count, every vote (by reference code only, never contact details) and the list's fingerprint. |
| The complaint was argued out on social media. | A published way to question the count: a set number of days, someone not involved looks into it, and the outcome is published. |

The dates also disagree: this website says 2026 voting closed on 15 November, and the post says 18 November. The website keeps 15 November until the foundation confirms which is right. Under these rules, a closing time can't move once voting opens, except with a public notice and a reason.

## The rules

The values live in `src/data/votingRules.js`. Change one there, and the rules page, the practice vote, the example results and the admin preview all follow.

| Rule | Proposed value | Why |
| --- | --- | --- |
| Price of one vote | R2 | What the 2026 awards charged. |
| Votes in one payment | 5 to 500 (R10 to R1,000) | Every payment carries a bank fee, so very small ones lose most of it. The ceiling limits what a stolen card can do. |
| Time to finish a payment | 30 minutes | After that, the payment is dropped and nobody is charged. |
| Live count hidden | Last 48 hours before closing, until the awards night | Builds up to the night. Set before voting opens. |
| Closing time | 18:00 (South African time) on the closing day | Fixed once voting opens. Payments confirmed after it are refunded automatically. |
| Questions about the count | Within 7 days of the full results going up; answered within 5 working days | Someone who didn't run the vote looks into each one. |
| Voters' phone numbers and email addresses | Optional, used only for receipts and questions, deleted 90 days after the results are final | POPIA: collect the least, keep it the shortest time. |

The full rules, in plain words, are on the rules page (`/awards/rules`).

## How a vote moves

| Status | Meaning | Counted? |
| --- | --- | --- |
| Waiting for payment | The voter chose a nominee and a number of votes, and is on the payment page. | No |
| Counted | The provider confirmed the payment before voting closed. | Yes |
| Not counted: payment failed | The payment didn't go through. Nobody was charged. | No |
| Not counted: not paid in time | Not finished within 30 minutes. Nobody was charged. | No |
| Not counted: paid after voting closed | The provider confirmed it after the closing time. Refunded automatically. | No |
| Removed: reversed by the bank | It was counted, then the bank reversed the payment (for example a disputed card payment). | No longer |

There is no status for "counted but waiting for proof" and no button for staff to mark a payment as paid.

## Reference codes

- Real codes look like `VOTE-XXXX-XXXX`. Practice codes on this website start with `TRY-`, so nobody can mistake one for a real vote.
- The characters come from Crockford's base 32 (no I, L, O or U), so a code read out over the phone isn't misheard. When a code is typed in, O counts as 0, and I or L as 1.
- Seven characters are random, from the browser's or server's secure random generator (about 34 billion possible codes). The eighth is a check character (Luhn mod 32), so the checker can say "there's a mistake in that code" instead of "we can't find it".
- Checking a code shows the status, the nominee, the number of votes and when it came in. It never shows a name, phone number or email address. On the real server, limit how often one device can check codes, so nobody can try codes until one works.

## The public list and its fingerprint

After the awards night, the results page shows the count for every nominee and the full list of payments, which anyone can download as a CSV file with these columns:

`reference, voting_day, time_sast, nominee, votes, amount_rand, status, counted_votes, while_count_hidden`

(The real list will use dates and times. The example uses voting days, so nobody mistakes it for a real awards.)

- There are no names, phone numbers, email addresses or bank details in it.
- `counted_votes` is 0 for anything that didn't count, so adding up that column for a nominee gives their total.
- A cell that starts like a spreadsheet formula (`=`, `+`, `-`, `@`) is written as plain text.
- **Fingerprint:** the moment voting closes, before anyone knows who won, the SHA-256 fingerprint of the list is published on the website and on Facebook. When the full list goes up after the awards night, anyone can check that it gives the same fingerprint: `certutil -hashfile votes.csv SHA256` on Windows, `shasum -a 256 votes.csv` on a Mac, `sha256sum votes.csv` on Linux. If even one vote changed, the fingerprint would be different.
- If something has to change after the close (a reversed payment, say), the change is listed with its reason, and the new fingerprint is published beside the original. Nothing is replaced quietly.

## Who does what

| Role | Can | Can't |
| --- | --- | --- |
| Voting administrator | Set the rules and dates, then lock them before voting opens. | Change locked rules without a written reason, which goes in the change log and on the rules page. Touch votes. |
| Payments reconciler | See the provider's reports and the count, and raise a problem. | Change a vote or a payment's status. |
| Independent reviewer (not involved in running the vote) | Check every counted vote against the provider's records before the awards night, and answer questions about the count. | Run the vote. |
| Second approver | Approve a refund for a nominee who withdraws, with the administrator. | Approve their own request. |
| Auditor | Read everything, including the change log. | Change anything. |

Nobody, including the founder, staff and the technical partner, can add, change or remove a vote by hand.

## What the real system must do

The browser can't be trusted with any of this. All of it happens on the server.

**Payments**

- Use a PCI DSS-compliant South African provider's hosted checkout. The website never sees card or bank details.
- The server works out the amount from the locked price and the number of votes. It never accepts an amount, a nominee or a category straight from the browser without checking it.
- Count a vote only from the provider's signed payment notification (webhook). Check the signature, the merchant, the amount and the reference. Then, where the provider supports it, ask the provider directly to confirm the payment.
- One payment can only ever become one vote record (idempotency), however many times the notification arrives.
- Drop payments still unfinished after 30 minutes. Refund anything confirmed after the closing time. Handle reversed payments by marking the votes "Removed", with the reason.
- Use the server's clock in South African time for the close. From 30 minutes before the close, the voting page warns that payments confirmed after it won't count.

**Records and checks**

- Store every rule change and staff action in an append-only log, where each entry includes a hash of the one before. Record who did it, when and why.
- Every day, and before the results go out, compare the provider's settlement report with the counted votes. If the money and the votes don't match, stop and fix it before publishing anything.
- Seal the list at the close: produce the CSV, publish its fingerprint, and keep that exact file.

**Abuse**

- Limit how many payments one device or network can start at once, how often codes can be checked, and how many votes fit in one payment (the 500 ceiling).
- Watch for card testing (many small failed payments) and turn on the provider's fraud tools.
- Show scam warnings on the voting page: we never ask anyone to pay into a personal account, send a slip or share a one-time PIN.

**People's information (POPIA)**

- A phone number or email address is optional, used only for the receipt and questions, hidden from most staff, and deleted 90 days after the results are final.
- Never publish contact details, including in screenshots used to answer a complaint. Answer with reference codes and the public list.
- Name the Information Officer, and have a plan for reporting a data breach to the Information Regulator.

**Everyone can use it**

- Works on a low-cost Android phone on a slow connection: small pages, no heavy images, nothing that needs an app.
- Meets WCAG 2.2 AA, like the rest of the site. Plain words, in English and isiZulu, with isiZulu written by a person, not a machine.
- WhatsApp first when sharing.

## Before it goes live

- [ ] The foundation approves every rule, and the rules page is published before voting opens.
- [ ] A payment provider is chosen, the merchant account is verified, and the money goes to the foundation's own account.
- [ ] Payment notifications, refunds, reversed payments and the closing time are tested in the provider's test mode.
- [ ] The daily check of money against votes works, and an alert goes off when they don't match.
- [ ] The append-only change log works and can't be edited.
- [ ] The vote checker and the public list show no personal details.
- [ ] Fingerprint publication at the close is rehearsed, and the CSV gives the same fingerprint on Windows, Mac and Linux.
- [ ] An independent reviewer is named, with the time to check the count before the awards night.
- [ ] The questions process (who answers, by when, where the outcome goes) is written down.
- [ ] A security test (including payment notification forgery and replay) and an accessibility check are done.

## What is in this repository now

Everything here is a practice version. It shows people how voting will work, and gives whoever builds the real system something to match.

| Page or file | What it does |
| --- | --- |
| `/awards/vote` (`src/pages/VotingPreview.jsx`) | Practice vote: choose a nominee, choose how many votes, a practice payment (or a failed one), then a receipt with a `TRY-` code. No money moves. |
| `/awards/check-vote` (`src/pages/CheckVote.jsx`) | The vote checker. Finds practice votes made in this browser tab, and the votes in the example results. Spots typing mistakes, and explains codes from the 2026 voting website. |
| `/awards/results` (`src/pages/VotingResults.jsx`) | Example results: the count, every payment, the money check, votes made while the count was hidden, the timeline, the CSV download and the fingerprint check. All made up, and labelled so. |
| `/awards/rules` (`src/pages/VotingRules.jsx`) | The proposed rules in plain words. The old address `/awards/eligibility` forwards here. |
| Admin, Voting (`src/admin/AdminElections.jsx`) | Rules and dates that can be locked, a change log where unlocking needs a reason, an example live count with the money check, and what nobody can do. |
| `src/lib/voting.js` | Reference codes, the vote count, statuses, the CSV and the fingerprint. |
| `src/data/votingRules.js`, `src/data/exampleVotes.js` | The proposed rules, and the made-up example vote. It is worked out from a fixed seed, so its fingerprint never changes. |
| `src/lib/practiceVotes.js` | Keeps practice votes in `sessionStorage` (`nqobizitha.practice-votes.v1`): at most 20, no personal details, gone when the tab closes. |
| `src/components/VoteTotals.jsx`, `src/components/VoteRecord.jsx` | The count with flat bars, and one payment's receipt. |
| `src/test/voting.test.js`, `votingPages.test.jsx`, `adminVoting.test.jsx` | Tests for codes, counting, the CSV, the fingerprint, each page, and locking and unlocking in the admin. |

The admin preview keeps its rules in `localStorage` (`nqobizitha.voting-setup.v1`) and its change log in `nqobizitha.voting-log.v1`. Dates saved by the earlier version of the screen (`nqobizitha-election-schedule-draft-v1`) are brought across once.

`src/pages/VoterEligibility.jsx`, the old uPhongolo voter check that no route used any more, was removed on 16 December 2026. `/awards/eligibility` still forwards to the voting rules.

## To confirm

- Every value in `src/data/votingRules.js`, especially the price, the hidden period and the closing time.
- The payment provider.
- Who the independent reviewer is.
- What the voting money pays for. The rules promise to publish it after the awards.
- Whether 2026 voting closed on 15 or 18 November.
- isiZulu versions of the rules and the voting pages, written by a person.

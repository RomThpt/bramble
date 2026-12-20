# Asking for support

Every 90 days, the vault list asks once for a donation: a card like What's new, with a short
reason, a **Donate** button that opens bramble.sh/donate, and the corner X to dismiss it. Modelled
on Signal's donation prompts; the schedule and the copy are Bramble's own.

Code: `packages/core/src/app/support-ask.ts` (the schedule), `app/hooks/useSupportAsk.ts`,
`app/components/SupportCard.tsx`, and Settings → About → Support
(`Settings/components/SupportSection.tsx`): a **Donate** row to the same page.

## When it shows

- **Every 90 days at most**, counted from when it was last shown, whether it was dismissed or
  answered with Donate. The clock starts on a device's first vault list on a build that asks, so a
  new install is first asked 90 days in.
- **Shown counts as asked.** A popup closed with the card still up is not asked again on the
  next open.
- **Was every two weeks** (2026-11-23 to 2026-12-20), with 90 days only after Donate. An install
  asked under that schedule keeps its last shown time, so its next ask is 90 days after it.
- **Only on an open with no other card.** It is one of the vault list's cards
  (docs/whats-new.md): after the update notice, What's new and the mailbox's paid time, ahead of
  the review ask and the default manager offer, so a card someone leaves open can't keep it away
  for good. Answering it leaves the spot empty until the next open, and iOS's own review prompt
  waits while it is up.

## Where

The extension, the desktop app and Android. **Not iOS:** App Review has rejected for-profit apps
for an external tip link under guideline 3.1.1, even on an About page, and in-app purchase is the
only route it accepts. `SUPPORT_URL` in `support-ask.ts` is the capability, as `STORE_REVIEW_URL`
is for the review ask: a target without a URL never asks, and has no Support section in Settings.

Until 2026-12-20 that section also listed Ko-fi and the crypto wallets with QR codes (on iOS
too), and had a switch that turned the card off. The wallets are on bramble.sh/donate alone now,
and there is no switch: the X dismisses the card until its next 90 days.

## Privacy

The schedule is a few timestamps in `pref.supportAsk`, device-scoped and never synced: it
describes this install, and a phone's answer should not quiet a browser. iOS stores none. Nothing
is fetched to show the card. **Donate** opens bramble.sh/donate in the browser: Bramble's own page,
which lists Ko-fi, Monero, Bitcoin and bank transfer and loads nothing from a third party, so Ko-fi
sees a visit only from someone who chose it there.

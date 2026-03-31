# Final Production QA Report

Date run: 2026-03-30 18:00 -04:00  
Live domain checked: [peptipedia.xyz](https://peptipedia.xyz)

## Scope

This pass closes the public production QA / responsive audit for the main public site routes.

Checked routes:

- `/`
- `/home`
- `/peptides`
- `/vendors`
- `/research`
- `/calculator`
- `/assistant`
- `/categories`
- `/topics`
- `/compare`

## Status Checks

All checked public routes returned `200` on the live site during the final pass.

## Screenshot Matrix

Fresh live screenshots were captured for the main public routes after hydration settled.

Mobile capture set:

- [prod-final-qa-edge-mobile-settled](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-edge-mobile-settled)

Desktop capture set:

- [prod-final-qa-chrome-desktop-settled](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-chrome-desktop-settled)

Representative spot-checks reviewed manually:

- [home mobile](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-edge-mobile-settled\home.png)
- [categories mobile](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-edge-mobile-settled\categories.png)
- [assistant mobile](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-edge-mobile-settled\assistant.png)
- [home desktop](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-chrome-desktop-settled\home.png)
- [categories desktop](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-chrome-desktop-settled\categories.png)
- [vendors desktop](C:\Users\chris\Peptide-Wiki\qa-screens\prod-final-qa-chrome-desktop-settled\vendors.png)

## Findings

- The public home page renders cleanly on the live site in both mobile and desktop captures.
- The categories route renders cleanly on the live site in both mobile and desktop captures.
- The assistant route renders cleanly on the live site in the mobile capture.
- The vendors route renders cleanly on the live site in the desktop capture.
- The earlier “loading shell” screenshot issue was a headless timing problem, not a production rendering bug; rerunning with a settle delay produced clean captures.

## QA Result

Status: `Done`

The final production QA / responsive audit for the public route set can be treated as complete.

## Remaining Product Gaps

These are not production QA failures:

- ActivePharm normalization is still partial because the remaining captured shelf is mostly opaque slugs, blends, exosomes, and support items.
- Alpha Bio Med Labs still does not represent the full live shelf.
- Internal/operator routes still exist directly, even though they are removed from public-first navigation and marked `noindex,nofollow`.
- Looksmaxing work remains intentionally deferred until the non-appearance backlog is tighter.

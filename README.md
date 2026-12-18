# Cenowatt

Static Polish-language site on GitHub Pages (`https://euroconic.github.io/cenowatt/`, base path `/cenowatt/`): EU27 energy and fuel price snapshots, Polish electricity suppliers & PSE RCE data, household energy calculator, PME 2 FM subsidy guide, vehicle-choice guide, and PV + battery-storage quote form (`/wycena/`).

## Before going live — replace placeholders

Search the repository for `[[PLACEHOLDER:` and fill in the real values before launching ads or collecting leads:

- `[[PLACEHOLDER: DOMAIN]]` — custom domain (update `CNAME`, `sitemap.xml`, `robots.txt`, canonical/OG URLs, and `/cenowatt/` base paths if migrating to root `/`).
- `[[PLACEHOLDER: CONTROLLER_NAME]]`, `[[PLACEHOLDER: CONTROLLER_ADDRESS]]`, `[[PLACEHOLDER: CONTROLLER_NIP]]` — RODO data controller details (`wycena/index.html`, `prywatnosc/index.html`).
- `[[PLACEHOLDER: CONTACT_EMAIL]]` — contact & RODO rights e-mail (`wycena/index.html`, `wycena/lead.js`, `prywatnosc/index.html`).
- `[[PLACEHOLDER: APPS_SCRIPT_URL]]` — deployed Google Apps Script web-app URL (`wycena/lead.js`). Until replaced, the quote form stays in offline mode and refuses to submit.
- `[[PLACEHOLDER: NOTIFY_EMAIL]]` — lead notification e-mail configured in the Google Apps Script (`NOTIFY_EMAIL` in `Code.gs`).
- `[[PLACEHOLDER: GA4_ID]]`, `[[PLACEHOLDER: GOOGLE_ADS_SEND_TO]]`, `[[PLACEHOLDER: META_PIXEL_ID]]` — analytics & ad conversion IDs (`consent.js`). Until replaced, no third-party tracking scripts load even after cookie consent.

## Notes

- Public pages are indexable; only `/demo/` (archived synthetic prototype) and `404.html` carry `noindex`.
- Data snapshots are dated and are not live prices.

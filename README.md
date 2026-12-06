# NOBE NAEL OÜ koduleht

Static one-page site. Source is `src/`, deployable output is `dist/`.

## Commands

```
npm install        # once
npm run dev        # http://127.0.0.1:4421: Tailwind watch + local server, edit src/ and reload
npm run build      # writes dist/: compiled CSS inlined into index.html, fonts in dist/fonts
npm run preview    # http://127.0.0.1:4420: serves dist/
```

Deploy by uploading the contents of `dist/` (`index.html`, `.htaccess`, `favicon.ico`, `apple-touch-icon.png`,
`fonts/`, `img/`) to any static host.
`.htaccess` is a hidden file: turn on "show hidden files" in the FTP client or file manager, or it gets left behind.
On Apache (nobenael.ee) it sets the cache lifetimes (Expires / Cache-Control: fonts 1 year, images 30 days, the page
itself always revalidated) and gzip; other hosts ignore it. Because images are cached for 30 days, a swapped photo
with the same file name may stay old for returning visitors for up to a month: give it a new name to show it at once.

**Demo:** https://combatboy123.github.io/Nobe-Nael/ is rebuilt by `.github/workflows/pages.yml` on every push to `main`.
The demo build sets `SITE_NOINDEX=1`, which adds `<meta name="robots" content="noindex, nofollow">` so search engines
skip it. The quote form there is still the mock: it shows the confirmation but sends nothing.

## What the build guarantees

- No third-party requests: Tailwind is compiled (v3.4), Inter and Plus Jakarta Sans are self-hosted
  variable fonts (latin + latin-ext, so õ ä ö ü š ž render in the brand fonts). OFL licences ship in `dist/fonts/`.
- The build fails if `cdn.tailwindcss.com` or Google Fonts URLs reappear, or if a referenced font file is missing.
- HTML comments (the `[MISSING_ASSET]` / `[INTEGRATION_SLOT]` notes) are stripped from `dist/`, but stay in `src/index.html`.

## Before go-live

1. Replace the mock `submitQuote()` in `src/index.html` (search `INTEGRATION_SLOT: Form Backend`) with a real
   endpoint, and delete its `console.info` line: it prints the visitor's contact details.
2. Resolve the remaining `[MISSING_ASSET: …]` in `src/index.html`: whether the van is included in the loader
   hourly rates, social links, and ideally vector (SVG) versions of the logo and mascot.
3. Have the client confirm the copy flagged during the build (insurance wording, "Levinuim valik", "+ km").
4. Have the client confirm the privacy policy (the `#privacy-dialog` in `src/index.html`; direct link
   `https://www.nobenael.ee/#privaatsus`): the retention periods, and optionally name the hosting, e-mail and form
   providers in section 5. Section 4 says the Facebook reviews load on scroll and the page feed only on click (confirm the legal basis for the reviews): if that changes,
   or analytics or another third-party service is added, update the policy and its date.
5. The site is assumed to live at `https://www.nobenael.ee/` (og:image and JSON-LD use absolute URLs). Change them if not.

## Images

`src/img/` was generated from the client's asset pack (`Partnerid.pdf`): logo, mascot and slogan with transparent
backgrounds, the five partner logos cut from one screenshot, and WebP photos (4:3 gallery crops, full-size lightbox
versions, hero in three widths). The tab icon `src/favicon.ico` (16/32/48 px, rounded) and `src/apple-touch-icon.png`
(180 px, square: iOS rounds it) are the mascot from the same PDF on brand yellow `#FACC15`, with the figure filled
white; the 16 px size shows only his head and parcel, the whole runner is a smudge at that size. To swap a photo, keep the file names and sizes or update the `srcset`/`width`/`height`
attributes. The Facebook reviews load when the visitor scrolls within 400 px of them; their list and measured card
heights are in `FB_REVIEWS` in the page script. The Facebook page feed near the footer (`FB_PAGE_URL`) loads only
after the visitor clicks "Näita postitusi"; until then nothing is requested from Facebook.

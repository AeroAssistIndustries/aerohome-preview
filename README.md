# AeroHome website

Live at **https://aerohome.us/** (Cloudflare Pages, deployed from `main`).

| Path | What it is |
|---|---|
| `src/pages/` | One file per page: title, description, which styles and scripts it uses, then the content |
| `src/parts/` | The shell every page shares (header, menus, footer) and small pieces of artwork |
| `src/css/`, `src/js/` | Styles and scripts. Files starting with `_` are shared pieces, not loaded on their own |
| `assets/` | Pictures, fonts, 3D models, and the built styles and scripts |
| `*.html` in the root | Built pages. Change `src/`, not these |
| `tools/build.py` | Builds everything |
| `tools/make_art.py` | Draws the flags and seals |

## Build

```
npm install                          # once
python3 tools/build.py               # preview: search engines told not to index, and the form sends nothing
python3 tools/build.py --launch      # live
```

## The two offers

The site normally shows the free pilot waitlist. Give the build the Square links and every page switches to the
$499 founders pre-sale, including prices, terms and the FCC wording for conditional sales:

```
SQUARE_ESSENTIAL=... SQUARE_PLUS=... SQUARE_TOTAL=... python3 tools/build.py --launch
```

`python3 tools/build.py --founders` shows that version without links, for review only.

## Where things live

- Waitlist sign-ups go to `portal.aeroassist.us/api/aerohome/waitlist`, which accepts them only from AeroHome addresses.
- Pilot ZIP codes are in `src/js/_util.js`.
- Prices are in `src/pages/plans.html`, `src/pages/start.html` and `src/js/start.js`.
- The home in the alarm simulation is one picture (`assets/img/cut-*`); `src/js/_lot.js` knows its camera, so anything can be placed on it.

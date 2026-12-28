# ![Plex Completion Scanner](docs/banner.webp)

[![Latest release](https://img.shields.io/github/v/release/drandarov-io/plex-completion-scanner?label=release&color=18794e)](https://github.com/drandarov-io/plex-completion-scanner/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/drandarov-io/plex-completion-scanner/validate.yaml?branch=main&label=CI)](https://github.com/drandarov-io/plex-completion-scanner/actions/workflows/validate.yaml)
[![Docker builds](https://img.shields.io/github/actions/workflow/status/drandarov-io/plex-completion-scanner/build.yaml?branch=main&label=Docker&logo=docker&logoColor=white)](https://github.com/drandarov-io/plex-completion-scanner/actions/workflows/build.yaml)
[![Documentation](https://img.shields.io/badge/docs-user%20guide-e5a00d)](https://d7v.io/h/docs/plex-completion-scanner/)
[![Node.js 22.13 or newer](https://img.shields.io/badge/Node.js-22.13%2B-2463eb)](https://nodejs.org/en/download)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-app-0078d4)](home-assistant/README.md)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-7357b8)](LICENSE)

Compare a Plex TV library with aired episodes from TMDb or TheTVDB. The scanner reads Plex without changing library metadata or files. Run it locally, in Docker or on TrueNAS Scale, or as a Home Assistant app.

<p align="center">
  <a href="docs/image_1.png"><img src="docs/image_1.png" width="49%" alt="Berserk season two: Plex lists episodes 13–24 while TMDb lists 1–12"></a>
  <a href="docs/image_2.png"><img src="docs/image_2.png" width="49%" alt="Person of Interest: 17 missing episodes in season three, with titles and air dates"></a>
</p>

## Quick start

Install Node.js 22.13 or newer and npm. From a terminal:

```sh
git clone https://github.com/drandarov-io/plex-completion-scanner.git
cd plex-completion-scanner
npm ci
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). In Settings, save your Plex server URL, Plex token and a metadata provider key. Select **Scan Library**, then **Analyze All**. Keep the tab open while the batch runs. Stop interrupts the current request or retry delay. Start again to process remaining series.

For development, run `npm run dev` instead of building and starting. Vite and the API share the same port. Run `npm run lint`, `npm test` and `npm run build` to check changes.

## Reading results

| Result | Meaning |
| --- | --- |
| Complete | Plex matches every aired regular episode by season and episode number. |
| Incomplete | One or more aired regular episodes have no match. Critical is the subset below 50%. |
| Unknown | No comparison yet, no usable episode list or no aired regular episodes. Plex counts alone do not establish completion. |
| Review | Plex has regular episode numbers outside the provider list, or several Plex entries share a title and release year. |
| Missing Specials | Aired season-zero gaps, independent of regular completion. |

Future and undated episodes do not count. Details link to matched providers and show the last comparison. Use **Refresh from Plex** after correcting numbering or replacing files without changing the count.

Numbering conflicts are not confirmed gaps. For example, if Plex has S02E13 through E24 while TMDb lists S02E01 through E12, details show both ranges. The scanner does not assume an offset or report a completion percentage for that series.

Different release years remain separate. Copies with the same title and year are flagged and compared together, counting each episode number once. Entries without a year stay separate by Plex ID.

## Deployment

See [installation and configuration](docs/INSTALL.md), [Home Assistant app settings](home-assistant/DOCS.md) and [security](SECURITY.md). Standalone access defaults to loopback and has no application login. OpenAI is optional and disabled by default.

## Documentation

Read the [hosted documentation](https://d7v.io/h/docs/plex-completion-scanner/), open **Settings > User Guide** in the scanner or read the [user guide](docs/GUIDE.md). The [installation guide](docs/INSTALL.md), [Home Assistant guide](home-assistant/DOCS.md) and [security notes](SECURITY.md) also work as standalone Markdown.

After `npm ci`, run `npm run build:docs` to generate the four HTML pages in `build/docs/`. Publish that folder's contents together, including `assets/`, at the root of a static host or under a subpath. The site does not need a scanner server or access to Plex.

## Credits and license

> [!NOTE]
> [drandarov-io](https://github.com/drandarov-io) maintains this fork of [Series Complete for Plex](https://github.com/akustikrausch/series-complete-for-plex).
> Original project © 2025–2026 Andreas Wendorf. Distributed under [GPL-3.0](LICENSE).

This project is not affiliated with Plex, TMDb or TheTVDB. This product uses the TMDb API but is not endorsed or certified by TMDb.

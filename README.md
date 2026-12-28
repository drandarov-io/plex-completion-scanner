# Plex Completion Scanner

Compare a Plex TV library with aired episodes from TMDb or TheTVDB. The scanner reads Plex without changing library metadata or files. Run it locally, in Docker, or as a Home Assistant app.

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

See [installation and configuration](INSTALL.md), [Home Assistant app settings](series-complete-plex/DOCS.md) and [security](SECURITY.md). Standalone access defaults to loopback and has no application login. OpenAI is optional and disabled by default.

## Credits and license

Fork of [Series Complete for Plex](https://github.com/akustikrausch/series-complete-for-plex) by Andreas Wendorf. Distributed under [GPL-3.0](LICENSE).

This project is not affiliated with Plex, TMDb or TheTVDB. This product uses the TMDb API but is not endorsed or certified by TMDb.

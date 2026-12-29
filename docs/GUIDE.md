# User guide

Plex Completion Scanner checks the episodes in your Plex library against aired episodes listed by TMDb or TheTVDB. It never renames files or changes Plex metadata.

![Library showing a numbering conflict and an incomplete series](library.webp)

## Connect your library

![Plex and API key settings](connections.webp)

Open **Settings > Plex & API Keys**. In Home Assistant, enter managed values in the app configuration instead.

1. Enter the Plex server URL, including the port, and a [Plex token](https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/). From Docker, use an address the container can reach.
2. Enter a [TMDb v3 API key](https://www.themoviedb.org/settings/api) or a [TheTVDB v4 key](https://thetvdb.com/api-information). Include a subscriber PIN if your account requires one.
3. Select **Save changes**, then **Test saved APIs**.

Saved keys stay hidden. Leave a field blank to keep its value. If you change the Plex URL, enter the Plex token again.

On a first start without Plex settings, the library shows **Connect your Plex server** with an **Open Settings** button. Saving valid Plex settings loads the library right away, with no page reload.

OpenAI is optional and off by default. Enabling it can send show metadata to OpenAI and incur charges.

For local SQLite access without a Plex URL, see [installation and configuration](INSTALL.md#local-sqlite).

## Scan and analyze

**Scan Library** reads your current series from Plex. Run it again after adding or removing shows. **Reload from cache** restores the last saved view without scanning Plex.

Select **Analyze** on a card to check one show, or **Analyze All** to work through the library. The progress panel shows the current title and how many series have been processed.

Select **Stop Analysis** to interrupt a batch. **Analyze All** resumes with unchecked series and those marked for retry. When none remain, the scanner asks before reanalyzing everything.

## Find missing episodes

Select **Incomplete**, then open **Series details** using the information button next to **Analyze**. Under **Episode coverage**, expand a season's missing episodes to see episode numbers, titles and air dates. Provider links open the corresponding listing when available.

![Person of Interest showing six matched episodes out of 23 in season three](image_2.png)

| Filter | What it shows |
| --- | --- |
| Complete | All aired regular episodes match Plex. |
| Incomplete | At least one aired regular episode is missing. |
| Critical | The series is less than 50% complete. These shows also appear under Incomplete. |
| Unknown | No reliable comparison is available yet. Check the provider match or run Analyze. |
| Review | Numbering differs or there are possible duplicate entries in Plex. |
| Missing Specials | Season zero has a gap. Specials do not lower regular completion. |

Future episodes and episodes without an air date do not count. A show can be complete and still have missing specials.

## Review numbering

If Plex and the provider disagree, compare the two episode ranges before looking for files. For example, Plex lists season two of *Berserk* as episodes 13–24. TMDb lists episodes 1–12. Both lists contain 12 episodes, so the difference alone cannot establish that any are missing.

![Berserk showing the Plex-only and TMDb-only episode numbers](image_1.png)

Check the matched provider and release year. The scanner keeps different release years separate and flags multiple Plex entries for the same title and year. After correcting numbering in Plex, select **Refresh from Plex** in the details view, even if the episode count did not change.

## Search and sort

Enter a title in **Search series** and choose a filter. **Sort** orders all matching shows before splitting them into pages. Open **Options** next to Sort to group the results, select a secondary order or reverse the list.

In **Settings**, select **Accent color** to change the interface in this browser. **Reset to Plex** restores gold. The colors for completion, warnings and specials keep their meanings.

## Insights and exports

Open **Insights** using the chart icon to compare completion, release decades, genres and studios. The **Export** menu offers CSV, JSON, HTML and Markdown. Select the options for the format you need, then use its export button.

Use the PDF shortcut for a missing-episode report. Reports can include private library details. Review them before sharing.

## Keyboard shortcuts

Use Command instead of Ctrl on macOS.

| Shortcut | Action |
| --- | --- |
| `Ctrl+S` | Scan the library |
| `Ctrl+A` | Start or stop batch analysis |
| `Ctrl+F` | Focus the search box |
| `Ctrl+E` | Export a PDF report |
| `Ctrl+,` | Open settings |
| `Esc` | Close the current dialog |

## Troubleshooting

- **No series after scanning:** Check the Plex URL and token from the machine running the scanner. For a local database, check the path in **Settings > Database**.
- **Library message instead of series:** The screen names the cause. **Connect your Plex server** means no URL or token is saved. **Plex rejected your credentials** means the token is wrong or expired. **Can't reach your Plex server** means the address did not answer, timed out, or failed a certificate check. **Something went wrong** is an internal error, so check the scanner log. **Try again** repeats the load. If a library is already on screen, the same message appears briefly and the library stays.
- **Episode list unavailable:** Test the saved provider keys and check the release year. If the provider has no dated episodes for that show, the scanner cannot confirm completion.
- **Provider rate limit:** Allow the automatic retry to finish, or stop the batch and resume later.
- **Results look out of date:** Scan the library for additions or removals. To check a corrected episode number, open the affected show and select **Refresh from Plex**.

Keep standalone access on localhost unless you protect both HTTP and WebSocket traffic. See [security and data handling](../SECURITY.md).

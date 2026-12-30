# SciPlot 1.1.3 · User guide

[中文说明](DESKTOP.zh-CN.md)

## Installation and upgrades

Choose your OS and CPU on [GitHub Releases](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.3). Every package has a matching `.sha256` file. Download names retain Desktop for compatibility with older update checkers. The app is called SciPlot.

| Platform | Package | Installation |
| --- | --- | --- |
| Windows x64 | `SciPlot-Desktop-Setup-x64.exe` | Quit SciPlot and run the installer as your regular user. The Microsoft bootstrapper needs internet access if WebView2 is missing. |
| Mac with Apple silicon | `SciPlot-Desktop-mac-arm64.dmg` | Check About This Mac. Open the DMG and drag SciPlot to Applications. |
| Intel Mac | `SciPlot-Desktop-mac-x64.dmg` | Use the Intel DMG and follow the same steps. |
| Ubuntu / Debian | `SciPlot-Desktop-linux-x64.deb` or `-arm64.deb` | Run `sudo apt install ./SciPlot-Desktop-linux-x64.deb` in Downloads, substituting the correct filename. Launch SciPlot from the app menu. |
| Linux portable | `SciPlot-Desktop-linux-x64.tar.gz` or `-arm64.tar.gz` | Extract into a new folder and run `./SciPlot/SciPlot` as a regular user. |

Windows setup is unsigned. macOS requires version 14 or newer. Mac builds use an ad-hoc signature and have no Apple notarization. The OS may show a warning. Verify the source and checksum before opening. Use ⌘K to search, ⌘W to close a PDF tab, ⇧⌘W to close the window and ⌘Q to quit.

On Linux, `uname -m` returns `x86_64` for x64 or `aarch64` for ARM64. Builds target Ubuntu 22.04 and compatible glibc desktops. Portable archives still need WebKitGTK 4.1, GTK 3, OpenSSL 3, libxdo and a desktop file portal. Keep system libraries current and prefer the DEB where available. The PDF engine, OCR data and translation model ship with every package. You do not need to install Python, Node.js or a database.

## Choose a library

On startup, wait for “Loading library…” to disappear. If a read error appears, close the message, check that the library folder is accessible and choose **Retry**. An empty library shows the PDF import screen.

Choose an empty writable folder outside the application, your reference manager and the old gallery. To reopen a library, select the folder containing library.json in Settings. Switching libraries leaves the files in place.

SciPlot remembers Zotero and EndNote connections and the Crossref lookup setting separately for each library. New libraries start with no sources and online lookup off. All libraries share the theme, window size, position and maximized state on this computer. If you disconnect a monitor, an off-screen window reopens on the main display.

## Migrate a gallery

**Upgrading from the 1.0.x app** — Quit the previous version and back up the library folder and any linked PDFs. Use **Choose library** to open the existing directory containing `library.json` or a complete copy. Figures, favorites, tags, palettes and notes load without re-extracting PDFs. Reconnect Zotero and EndNote, then review language, theme, translation and update preferences in the separate app profile. Keep only one app open on a library at a time. To roll back, quit SciPlot and open the pre-upgrade backup with the previous app.

**Migrating from Web or CLI**

1. Use **Export records** in your original browser profile and gallery. Keep the JSON backup.
2. Choose **Settings → Migrate old library** in an empty Desktop library. Select the folder containing papers.csv and figures.csv, or the SciPlot/1 output folder containing catalog.json. Migrate before syncing.
3. Check **Results**. Existing images, crops, captions and available translations are copied, without extracting again. The app references the original PDFs. Papers without figures remain in All papers. Already imported papers are skipped.
4. Use **Settings → Import records** and select the backup. Check the matched records, favorites, notes and topics. Unmatched entries are stored in records/unmatched-*.json. Legacy and Desktop libraries remain independent. Select language, appearance and translation preferences separately.

## Add PDFs

Drop one or more PDFs or click **Import PDFs**. Leave **Copy PDFs into the library** checked to retain a local copy. Clear it to reference the existing files. Documents with identical contents share one set of images and keep their sources. Matching titles or DOIs alone do not merge documents.

- **Zotero** can use a selected storage folder. SciPlot reads collection membership from a disposable, read-only snapshot of the adjacent zotero.sqlite, even when Zotero is closed. If the snapshot is unavailable, PDF import still works and previous collections are retained. The alternative Local API mode requires a running Zotero instance with local application access enabled. It reads personal library collections and locally available PDFs, with basic metadata on first import.
- **EndNote** supports the managed .Data or .Data/PDF directory. On macOS you can also select a .enlp package with one managed .Data folder. Import externally linked files directly with copying turned off.
- Click **Sync** to import new PDFs and update collection membership for known attachments. SciPlot leaves external files in place. Your notes, annotations and metadata edits remain independent. Changes or deletions in the source never remove saved figures. To process a replacement PDF at the same path, import it directly.

Use Results to see additions, merged sources, skipped files and errors. Retry a failed import, resume an interrupted batch, or open the review list. Reports can contain private paths. Keep them local.

## Collections and order

Select a collection in the sidebar or below a title to see its papers, including nested collections. Use the arrow to collapse a branch, or Folders to hide the sidebar. Unfiled contains Zotero papers without an active collection. Other sources contains papers without a Zotero source. Counts include papers with figures.

A paper can belong to multiple collections. It appears once per view and uses a shared image cache. Click Sync after moving or renaming collections. Combine collections with search, topics, filters and favorites. Reset returns to All papers. Author and journal links open library-wide results and Back restores the previous collection.

By default, new imports appear at the end in paper number order. Use the sort button at the top of the sidebar to sort by paper number, publication year or title in either direction. When sorting by year, papers with no year always come last. Chinese titles are sorted by pinyin. The selected collection, order and sidebar preference persist for this library. Paper numbers stay stable and may have gaps.

For files with different hashes, SciPlot checks text, page alignment and figure numbers before grouping matching papers. Results shows previously grouped copies. Details lists all sources. The existing manifests and cached figures are retained, including for versions with an extra cover page.

## View, correct and organize

Search by paper title, caption, abstract, author, journal, note, topic, tag or reason for saving a paper. Click the byline or journal for a collection. Hidden papers stay collapsed and are excluded from normal searches. They remain accessible through Favorites.

**Save a whole paper** with **☆ Save paper** next to the title. Select **Add a reason** below the title, enter a detail such as “blue and orange maps with aligned line charts” and choose **Save reason**. Click an existing reason to edit it. Clear the text and save to remove the reason.

Open **Favorites → Papers** and search for “orange maps” to find all the figures in matching papers. Combine this with folder, chart type and tag filters. Each paper counts once, independently of saved figures or palettes. Click **★ Saved** to remove the paper from Favorites. Saving it again restores the reason. Paper favorites and reasons are included when you export personal records.

Click a figure to preview it. The paper title appears above the image. In the Chinese interface, enabling translation adds a smaller Chinese title below the original when available. Click the image to magnify or reset, scroll or press + and − to zoom, drag to pan, and press 0 to reset.

The right panel shows the caption and journal above the tag, palette and note tools. **Abstract** opens by default below the PDF link. If the paper has no saved abstract, SciPlot tries to extract one locally from the first two PDF pages and caches it for the session. Some scans or papers without a clear abstract heading may yield incomplete results. You can add or correct the abstract in **Paper details**. Your saved text takes priority.

Follow the page link into a PDF tab. Scroll continuously with the mouse wheel, trackpad or up and down arrows. Use the left and right arrows or enter a page number to jump. Each tab keeps its own reading position and zoom. Gallery returns to the same view. Ctrl+W closes the active paper tab. F11 toggles full screen.

Use **−**, **+** or Ctrl and the mouse wheel to zoom. Zoom out to see more pages side by side or choose **Two pages**. Click a page to select it. Double-click it or choose **Single page** to return to one column. Figure editing temporarily isolates the selected page.

- **Adjust crop** lets you move or resize a box, or draw it again. The original figure ID and records survive.
- **Save panel** creates an independent child with a link to its parent. Review the label and caption.
- **Details** lets you edit metadata, add missing figures, restore removed images, or relink an identical PDF. The last verified external file is required before releasing a managed copy. If all sources go offline, figures, notes and favorites remain available.
- Choose **Remove paper** at the top right of **Details** and confirm to close its tabs and permanently delete its figures and any unshared library copies of the PDF, including merged duplicates. External originals stay in place. A connected source may import the paper again on the next sync. Choose **Hide** to keep it for later.
- Automatic caption detection and author parsing are approximate. Inspect difficult layouts, legends and multi-panel figures against their original pages. Some errors may not be flagged.

## Software updates

Settings → Software updates shows your version, last successful check, and a switch for automatic checks. This works even before you select a library. SciPlot checks in the background at launch and periodically while open. Successful checks are cached for 24 hours. Network failures are retried later without interrupting your work. Check for updates works even when automatic checks are off or a version has been skipped.

Select View update in the top bar to read the changes. Remind me later postpones the notice for 24 hours. Skip this version applies only to this release. Download update opens the matching OS, CPU and package format in your system browser. Quit SciPlot before replacing the app or unpacking an update to a new folder. Your library and settings stay in place.

SciPlot checks the desktop manifest on GitHub Pages first. If it is unavailable or invalid, SciPlot checks [GitHub Releases](https://github.com/PASTA547/SciPlot/releases). Checks never upload your paths, PDFs, figures or records. SciPlot never automatically downloads or runs installers or forces a restart. Turn off automatic checks and online metadata for offline use.

## Built-in tools

Online metadata is off by default. When enabled, missing fields can be requested from Crossref using only the DOI. Explicit DOI links open in your system browser.

For missing or incomplete figures, open **Details → Rescan figures**. SciPlot checks the local PDF for captions above, below, beside or on an adjacent page. It adds missing figures and can expand incomplete automatic crops. The PDF link opens the page with the figure. Favorites, notes, manual edits and saved panels are preserved, and removed figures stay removed. Check the result against the source and use the manual tools if needed.

English and Simplified Chinese OCR is built in. It runs automatically for scanned pages with little text. Disable automatic OCR in Settings or retry from Details. Existing figures are retained.

Translation is off by default. In the Chinese interface, enable 中文翻译 to show cached translations and use the bundled offline model to fill missing English-to-Chinese paper titles, figure titles and captions. Subsequent imports use the same preference. Details can translate a single paper. English mode shows the originals.

## Backup, upgrade and uninstall

Quit and copy the entire library folder, including papers, records, jobs, originals, zotero.json and duplicates.json. Back up externally linked PDFs separately. An exported records file contains no PDFs or images. Close the app before upgrades. Uninstalling leaves the library in place. The internal configuration folder is `com.sciplot.preview` for compatibility with the Windows alpha. It lives under `%APPDATA%` on Windows, `~/Library/Application Support` on macOS or `$XDG_CONFIG_HOME` (normally `~/.config`) on Linux. After a move, select the library again and reconnect sources whose paths changed.

# PDF Review Notes

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-pdf-review-notes/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-pdf-review-notes/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-16624F)](https://ttomohisa.github.io/htmlapps-pdf-review-notes/)

[日本語版 README](README.ja.md)

Attach comments to text or figures in a PDF and jump back to each location without changing the original file.

[Open PDF Review Notes](https://ttomohisa.github.io/htmlapps-pdf-review-notes/) · [Download the latest release](https://github.com/ttomohisa/htmlapps-pdf-review-notes/releases/latest)

[![A PDF with comments on a passage and a table](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-pdf-review-notes/)

JPEG 2000 scans and Japanese text using horizontal or vertical UniJIS-UCS2 encoding render offline, including in HTML reports with the original PDF. Scans can be reviewed by area; they are not OCRed.

## Add a review

1. Select **Choose PDF**. On desktop you can also drop a PDF onto the page.
2. Select a passage by dragging along the line of text, even on a rotated page. For figures or scans, choose **Area review** and drag on the PDF with a finger or mouse. Choose **Exit area** to scroll normally again. On desktop, Shift-drag also works.
3. Pick **Change**, **Question**, **Check**, **Good**, or **Note**. Write your comment and select **Add**.
4. Select a comment in the list to return to its location. On phones, open **Reviews** at the bottom of the screen.

Filter by status or type and sort by page or by the order you added the comments. **Previous review** and **Next review** follow the same filters and order. Mark a review as resolved when you're done. If you delete a review by mistake, choose **Undo** right away.

Enter a page number to jump to that page. Use Fit width to read across a page or Fit page to see the whole sheet, including large drawings. Manual zoom ranges from 1% to 300%. On desktop, Ctrl-scroll to zoom around the pointer.

## Save and resume

Saving starts as soon as you add or change a review. Wait for **Autosaved** and the time before closing the tab. The browser may warn you if changes are still unsaved, but a force close can lose them. Reopen the same PDF in the same browser to resume.

To switch devices or back up after a save failure, choose **Back up all**. Edit the suggested filename if needed and select **Save JSON**. The app adds `.json` and includes every review, even when the list is filtered. Open the same PDF and choose **Load JSON** to restore the backup. Imports are limited to 50 MiB and 10,000 reviews.

Changing the zoom, page or filters never replaces saved comments. If another tab has changed the reviews, or the saved copy cannot be read, autosave pauses. Back up edits from this tab before reopening the PDF; reopening loads the device copy, not a merge. An invalid JSON backup leaves both the open reviews and the device copy unchanged.

**Delete save** removes the saved copy for the current PDF and pauses autosave until you close or replace that PDF. You can still export the reviews on screen. Clearing browser data also removes saved copies.

## Share reviews

Select **Export reviews** and check the count and filename. The default is **All reviews**. Choose **Filtered reviews** to export only the current matches as Markdown, CSV, or HTML.

- **Markdown** groups quotes and comments by page.
- **CSV** uses UTF-8 with a BOM. A leading apostrophe protects against spreadsheet formulas when the first non-whitespace character is `=`, `+`, `-`, or `@`.
- **HTML** produces a report you can open in a browser. By default it contains the original PDF (up to 64 MiB) and images cropped from area reviews. Recipients can save the embedded PDF. **Leave out the PDF and cropped images** excludes both. You can also turn them off separately. Quotes, comments, and the original filename stay in the report, so check them before sharing.

HTML report compression is off by default. The recipient needs a browser with `DecompressionStream` to open a compressed report.

## Browser support and limits

- Targets current Chrome, Edge, Firefox, and Safari. Autosave and compression depend on browser support and storage settings.
- Open one PDF at a time, up to 250 MiB. Files over 100 MiB trigger a warning. Password-protected PDFs and OCR are not supported.
- Use area reviews on pages without selectable text. Unusual fonts or character maps can affect rendering and selection. Viewer and crop canvases are capped at 10 million pixels.

## Offline use and privacy

The web version downloads the app on first load. The app does not upload PDFs or comments, contact an API, or send analytics (`connect-src 'none'`). To work offline, open the downloaded HTML in your browser. Use the regular HTML if your browser can't open the self-extracting file.

Open **?** in the header and expand **About this app** at the end of the guide for the app version, UTC build time, and licenses.

## Development and releases

On Windows, run `build-standalone.bat`. The initial build downloads the pinned PDF.js package and verifies its SHA-256. The builder turns `src/index.template.html` into `dist/index.html` and `dist/index.self-extract.html` and synchronizes the readable `pdf-review-notes.html`.

A merged PR with a higher `app.config.json` version starts the [publication workflow](https://github.com/ttomohisa/htmlapps-pdf-review-notes/blob/f74e18dcc1e1b0b349a672e90b4f9d405dcd954c/.github/workflows/deploy-pages.yml). It builds once, checks the merge commit and publishes the same readable and compact HTML on Pages and in the GitHub Release. The ZIP includes these HTML files, dependency manifests and license texts; verify the three downloads with `SHA256SUMS.txt`. Opening a PR, a direct push or a manual run does not publish. [Release checks and recovery](https://github.com/ttomohisa/htmlapps-pdf-review-notes/blob/f74e18dcc1e1b0b349a672e90b4f9d405dcd954c/docs/RELEASING.md).

[A0 drawing fitted on a 320 px phone (Japanese UI)](https://github.com/ttomohisa/htmlapps-pdf-review-notes/blob/f74e18dcc1e1b0b349a672e90b4f9d405dcd954c/assets/fit-page-320-ja.png)

[Product spec](APP_SPEC.md) · [Offline checks](VERIFY_OFFLINE.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

## License

© 2026 ttomohisa · [MIT License](LICENSE). Includes PDF.js (`pdfjs-dist` 6.5.438, Apache-2.0) with Japanese CMaps and the OpenJPEG decoder. See [Third-party notices](THIRD_PARTY_NOTICES.md).

## Version and licensing

In Help, open **About this app** for the source address and the full MIT, PDF.js, Adobe CMap and OpenJPEG license texts, even offline. **Copy version info** includes the app name, version, UTC build time, distribution format (`readable` or `self-extract`) and source revision when available. It excludes filenames and review content. If the browser blocks copying, you can copy the selected text manually.

## v1.1.1

Status messages stay clear of controls and allow clicks and taps through the message text.

## v1.1.2

Keep the PDF replacement button visible on landscape phones and tablets. The notification and its close button use the space between the title and the header controls.

After building, run `node scripts/verify-ux.cjs` with Playwright available to check these interactions in Japanese and English.

## v1.1.3

Review notes now have distinct names for assistive technology. Heading levels now follow the structure of the workspace for easier navigation. Press Tab to focus the PDF preview and scroll with the keyboard.

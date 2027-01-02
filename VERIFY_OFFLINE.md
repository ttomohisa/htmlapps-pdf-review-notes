# Offline / Local Processing Verification

PDF Review Notes is designed to keep the selected PDF and review comments on the device.

## Build

On Windows:

```bat
build-standalone.bat
```

The build must verify the `pdfjs-dist` tarball against `dependencies.lock.json`, embed the PDF.js main and worker modules, the OpenJPEG JavaScript fallback, and the three CMaps named in `dependencies.json`, and generate:

- `dist/index.html`
- `dist/index.self-extract.html`

## Runtime checks

1. Open `dist/index.html` with `file://`. Repeat these steps with `dist/index.self-extract.html`.
2. Open DevTools Network and clear the log.
3. Select a PDF.
4. Navigate pages and change zoom.
5. Select text and add two reviews on one page. Check their accessible names in both languages. Delete a review and choose Undo. The list, toast and live status should all reflect restoration.
6. Choose Area review, zoom and scroll to part of the page, then draw a box with a finger or mouse. Try drawing in the opposite direction and canceling an in-progress gesture. Choose Exit area and verify that normal touch scrolling returns. On desktop also verify Shift-drag.
7. Add a text review and an area review, then filter the list by type or status. Export filtered Markdown, CSV, and HTML: each should contain only the matching reviews. Choose all reviews and then include the original PDF in HTML; verify the report opens locally and jumps to saved locations.
8. Export HTML again with **Leave out the PDF and cropped images** checked. Verify text quotes and comments remain but there is no PDF preview, embedded PDF, or cropped image. Choose **Back up all**, change the name to `check.json` and select **Save JSON**. Verify the file is named `check.json` and contains every review regardless of filters.
9. With at least one review present, choose another PDF and confirm that a destructive-action prompt appears; cancel once and verify the current review remains.
10. Confirm no HTTP/HTTPS request is made after the HTML itself is already available locally.
11. Confirm CSP contains `connect-src 'none'`.
12. Confirm the original PDF file is not changed.
13. In Help, expand every license in **About this app**. Confirm the MIT, PDF.js, Adobe CMap and OpenJPEG originals each appear once. **Copy version info** should include `readable` or `self-extract` even after renaming the file. Deny clipboard access and compare the manual copy text.

## Japanese CMap regression

Use a test PDF that declares a non-embedded `HeiseiKakuGo-W5` CID font with `UniJIS-UCS2-H` encoding. Do not add a private/user document to the repository.

1. Open the PDF in `dist/index.html` with `file://`.
2. Confirm Japanese headings, table labels, and body text are visible rather than only Latin text/numbers/rules.
3. Confirm the Japanese text layer is selectable and can be used for a text review.
4. Export a standalone HTML report with the original PDF included.
5. Open the report locally and confirm the same Japanese text renders in its embedded PDF preview.
6. Keep DevTools Network open and confirm no CMap/font request leaves the document; `connect-src 'none'` remains effective.

## Text-anchor checks

1. Add a review to a multi-line text selection.
2. Switch to another page and back.
3. Change to 150% and then Fit width.
4. Confirm the anchored highlight returns to the same PDF passage.
5. Select the Review Notes item and confirm the page/location is brought into view.
6. Repeat with PDF pages that declare `/Rotate` values of 90, 180 and 270. Drag across the visible letters. The highlight should cover them in both the app and the exported HTML report. Check an area review on the same page too.

## Smartphone checks

At 320, 393 and 820 px, in Japanese and English:

- Choose PDF remains available without a desktop drop prompt, version badge, local-processing badge or footer,
- Help opens at the top each time; About this app shows the version, UTC time and complete licenses. Verify Escape, the close button, backdrop dismissal and scroll locking,
- switch from Reviews to 821 px and confirm both panes return with no clipped toolbar controls,

- no application-level horizontal scrollbar,
- PDF / Reviews bottom bar does not cover useful content,
- selection review-type bar sits above the bottom bar,
- review dialog remains usable with the software keyboard,
- long filenames/comments do not break layout.

## Notes

Review data is autosaved locally in IndexedDB by PDF SHA-256. Wait for the save time to appear before closing. An unsaved committed review can trigger a browser leave warning; this is not a guarantee against a force close. Session JSON, Markdown, CSV, and standalone HTML reports are generated locally; no export requires network access.

### JPEG 2000 and Japanese vertical text

Open `tests/fixtures/jpx-and-japanese.pdf` in the downloaded HTML with networking disabled. Page 1 is a red and blue JPEG 2000 image. Pages 2 and 3 show the same selectable Japanese text (`日本語の手順書`) horizontally and vertically. Add an area note, export an HTML report with the PDF, and open it in a fresh offline browser. Verify the same three pages and the OpenJPEG notices in its footer. The automated pixel/text check is `node scripts/pdf-decoder-regression.browser.cjs` (run after building, with Playwright installed).

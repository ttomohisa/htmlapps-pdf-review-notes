# APP_SPEC.md — PDF Review Notes

## v1.0.2 — Icon normalization

- Canonical background and matching artwork green: `#16624f`; background x/y radii exactly 25% of their respective dimensions.
- Preserve artwork, padding, app behavior, and synchronized header/favicon/download/loader representations.

## 1. Product identity

- **Name:** PDF Review Notes
- **Version:** 1.1.3
- **Release scope:** v1.1.3 — Local PDF review, accessible navigation, backups and filtered reports
- **Purpose:** Open a local PDF, review selectable text or rectangular regions, manage structured comments, and return to anchored locations without modifying or uploading the original PDF.
- **Primary users:** People reviewing specifications, reports, manuscripts, papers, proposals, manuals, and other PDF documents.
- **Release artifacts:** `dist/index.html` and `dist/index.self-extract.html`.

## 2. Product direction

PDF Review Notes is not a PDF editor. The original PDF remains unchanged while review records are kept separately.

The v1.0 product flow remains:

1. Open a PDF locally.
2. Select text or an area.
3. Add a Change / Question / Check / Good / Note review.
4. Manage Open / Resolved review items.
5. Resume the review locally.
6. Export Markdown, CSV, session JSON, or a standalone HTML review report.

## 3. Release scope — v1.1.3

The local review workflow supports desktop and mobile in Japanese and English, including direct `file://` use. Reviewers can navigate to saved locations, back up all reviews and choose exactly what to share.

It must:

- Open one `.pdf` through file picker or drag and drop.
- Keep the selected PDF and review text in the browser; no upload or runtime external request.
- Reject non-PDF input using type/extension and `%PDF-` signature checks.
- Reject files larger than 250 MiB and warn above 100 MiB.
- Render the current PDF page with embedded PDF.js.
- Render a selectable PDF.js Text Layer over the canvas.
- Provide previous/next page, page input, zoom, fit width, and fit page controls in a compact toolbar. Keep the same tab and visual order. On narrow layouts group page/zoom on one row and fit/area-review on the next, with 44 px touch targets for the toolbar buttons.
- An active area-review mode owns a single pointer that starts on the PDF; the browser handles normal touch scrolling outside that mode. An interrupted, tiny, or canceled rectangle never opens a review. An actual fitted-size change, page navigation, or hiding the viewer discards unfinished geometry. Revisiting a PDF tab without changing the fit dimensions must not cause a redraw. The same toggle exits the mode; the desktop Shift-drag shortcut remains.
- Let the user select text and choose one of five review types: Change / Question / Check / Good / Note.
- Require a comment before a review is added.
- Store each review in memory with page, exact quote, PDF-space rectangles, type, comment, timestamps, and `open` as the initial status.
- Re-render anchored highlights from PDF coordinates after page/zoom changes.
- Show a review list and navigate from a review item back to its page and anchored location.
- Provide Previous review / Next review controls beside the PDF viewer, using the current status/type filters and Page/Added order without wrapping.
- Let the user delete a review and offer Undo through the canonical template toast.
- Review state is identified by a SHA-256 hash of the PDF, autosaved to IndexedDB, and restored when the same PDF is reopened.
- Review session JSON can be exported/imported for backup and resume. The backup action is labeled as all reviews; list filters do not limit a full backup.
- Before saving a JSON backup, offer an editable name defaulting to `<PDF basename>.review-notes` and show the fixed `.json` suffix. Sanitize the name, avoid duplicate extensions and use the default if empty. Keep the edit separate from report filenames for the current PDF only. Canceling must leave the session unchanged and download nothing. The backup offered after a failed autosave uses the same dialog.
- Review results can be exported as Markdown, UTF-8 CSV, or standalone HTML after confirming counts and editing the output file name.
- Markdown, CSV, and HTML default to all reviews. In the export dialog, `Filtered reviews` selects only the comments matching the current status and type filters. Show both option counts and the selected set’s total, open, and resolved counts. Disable report exports if the selected set is empty. Keep report ordering by page and creation time.
- HTML reports embed the source PDF by default only up to 64 MiB. The bundled PDF.js viewer renders it and supports jumping to the saved location. The recipient can save the embedded PDF. Cropped area-review images are enabled by default where applicable; both attachments remain independently optional. A single exclusion control omits the original PDF and all crops from the report contents, not just its visible UI. Text quotes, comments, anchors, and the original filename are not redacted. Do not read the original PDF bytes or render crops to export them in this mode.
- Generated HTML reports carry the same favicon as the app.
- HTML reports are uncompressed by default. Optional gzip compression needs CompressionStream and DecompressionStream; fall back to regular HTML if compression is unavailable or fails.
- Generated HTML reports have no external runtime dependency and provide local Open / Resolved filters.
- HTML report generation captures one immutable set of source PDF, review contents and anchors, language, filename and export options before asynchronous work starts. It must not mix later edits or another PDF into that report.
- While HTML generation is pending, disable all report format buttons, scope, and export inputs. Close, Escape, backdrop dismissal, or opening another PDF cancels the pending export; late completions/failures cannot download or change newer UI. Release/cancel owned crop renders and file reads when possible. Localized progress/error feedback remains inside the dialog; failures permit retry.
- Keep the edited basename and options while the same PDF stays open. Opening a new source resets them. The review scope starts at all reviews each time the dialog opens. Strip known HTML/Markdown/CSV extensions before appending the selected format, sanitize unsafe filename characters, and use a fallback for empty names. This is memory-only, not new persistence.
- CSV uses seven columns, a UTF-8 BOM, CRLF records, and standard quote escaping. Prefix the original field with an apostrophe when its first non-whitespace character is one of =, +, -, or @.
- Invalidate stale async work when the source PDF changes.
- Cancel obsolete render/text-layer tasks during page/source changes.
- Keep the original PDF unchanged.
- Keep `connect-src 'none'` in CSP.
- Work from a built single HTML opened directly through `file://`.
- Provide Japanese and English UI without reload.

## 4. v1.0.0 non-goals

v1.0.0 intentionally does **not** implement:
- OCR.
- PDF annotation embedding or any PDF modification.
- AI review or summarization.
- Cloud sync or collaborative editing.

Those belong to later milestones.

## 5. Input and privacy

- Supported input: one `.pdf` file.
- Hard size limit: 250 MiB.
- Large-file warning threshold: 100 MiB.
- The original PDF is never modified.
- No server upload, login, analytics, telemetry, cloud storage, remote font, CDN, or runtime API request.
- PDF.js main/worker code, the JavaScript OpenJPEG decoder and the selected Japanese CMaps are embedded at build time.
- Review records are autosaved in IndexedDB keyed by the local PDF SHA-256 hash. Committed additions, edits, status changes, deletions, Undo, and JSON imports start persistence without waiting for the navigation preference debounce. Show a native leave/reload warning when the latest review revision is not saved, including storage failure. Do not warn for page, zoom, or filter changes alone. Retry pending writes when the page becomes hidden and retain the viewer for back/forward cache. Saving or the warning may not complete on force close or in browsers that suppress leave warnings.
- Clear saved deletes the current PDF's record and pauses autosave for that open document, including queued autosaves and page-close persistence. Visible reviews remain available for export; opening another PDF or reopening this PDF resumes normal autosave. Pending database writes must reject a stale source generation before creating a transaction.
- Read the saved session before enabling editing. A read failure pauses writes, notifies the user and leaves existing storage intact. In one IndexedDB read/write transaction, compare the saved notes to the open tab’s last known copy before writing preferences, replacing notes or clearing storage. A mismatch leaves the device copy untouched; this tab remains available for JSON backup before reopening. Navigation alone never supplies replacement notes. Legacy records need no migration.
- Validate the entire backup before asking to replace reviews: reject malformed entries, duplicate IDs and invalid rectangles as a unit; a valid empty review list is an intentional replacement and still requires confirmation when reviews exist. Preserve optional legacy metadata.
- Session JSON, Markdown, CSV, and standalone HTML reports are created locally and downloaded directly by the browser.

## 6. Embedded dependency

PDF.js is declared through the template dependency contract:

- Package: `pdfjs-dist`
- Version: `6.5.438`
- License: Apache-2.0
- Embedded assets: `build/pdf.min.mjs`, `build/pdf.worker.min.mjs`, `cmaps/UniJIS-UCS2-H.bcmap`, `cmaps/UniJIS-UCS2-V.bcmap`, `cmaps/Adobe-Japan1-UCS2.bcmap`, `wasm/openjpeg_nowasm_fallback.js`
- Update policy: manual

This milestone deliberately pins the same PDF.js baseline already used by Browser Kitty's existing PDF tooling. Updating PDF.js is a separate dependency-review task rather than part of the Text Review feature change.

The app and embedded-PDF reports bundle the JavaScript OpenJPEG decoder (no WASM or network required), plus the `UniJIS-UCS2-H`, `UniJIS-UCS2-V` and `Adobe-Japan1-UCS2` CMaps to support common Japanese PDFs whose Adobe-Japan1 fonts are not embedded (for example `HeiseiKakuGo-W5`). Other CMaps, standard-font assets, ICC profiles, and codec WASM are not bundled. PDFs depending on those resources may still have rendering limitations. Runtime fallback to a network resource is not permitted.

## 7. State model

Explicit phases:

- `empty`
- `loading`
- `ready`
- `error`

A new source increments `generation`. Every async continuation checks that generation before changing the UI. Viewer renders also track the current document/page request, including repeated renders of the same page: only the owned request may commit success, show an error, clear loading state, or perform deferred highlight scrolling.

Replacing the source or applying a replacement review session invalidates earlier Undo actions, including retained callbacks. A saved-session database read may apply its record only while its source generation, PDF, session key, and review workspace are still current; a late record cannot overwrite another PDF or a newer imported/restored session. Review navigation state is derived from the current review list, filters, order, and active review id rather than stored in the session schema.

The ready state also contains:

- current page / page count,
- zoom mode,
- current `PDFDocumentProxy`,
- current render task,
- current text-layer task,
- current viewport,
- in-memory review list,
- pending text selection,
- active review id,
- mobile destination (`pdf` / `reviews`).

## 8. Text anchor contract

A text review stores the selected text plus one or more rectangles in **PDF coordinate space**, not screen pixels.

Conceptual record:

```json
{
  "id": "review-...",
  "page": 3,
  "type": "check",
  "status": "open",
  "targetType": "text",
  "quote": "The system stores user data for 30 days.",
  "comment": "Confirm the basis for this retention period.",
  "anchor": {
    "rects": [[x1, y1, x2, y2]]
  },
  "createdAt": "...",
  "updatedAt": "..."
}
```

Selection rectangles are captured from `Range.getClientRects()`, converted with the current PDF.js `PageViewport.convertToPdfPoint()`, and converted back through `convertToViewportPoint()` (with transform fallback) when displaying highlights.

PDF.js positions text spans in unrotated page space. Apply the page's `/Rotate` to the entire text layer so the visible glyphs remain selectable at 0°, 90°, 180° and 270°. Convert the corners of each clipped selection through the displayed viewport just once. Area reviews use the same conversion. Saved PDF coordinates must place highlights over the same content in the app and embedded-PDF HTML reports.

This is required so the anchor survives:

- zoom changes,
- fit-width / fit-page changes,
- desktop/mobile layout differences,
- page re-rendering.

## 9. Review types

Internal IDs are language-neutral:

- `change`
- `question`
- `check`
- `good`
- `note`

Display labels switch between Japanese and English. User-entered comments are never translated.

## 10. Review deletion

Deleting a review asks for confirmation and offers Undo in the toast after deletion. Undo restores the review’s fields and original list position within the same source/session. The toast and live status announce restoration in the current language. Replacing the source or review session clears the obsolete toast action and prevents it from restoring an old review into the new workspace.

Bulk deletion is not part of v1.0.0.

## 11. Desktop layout

Show the app icon, name, language toggle and Help button in the header, with no version badge. Use a single short introduction above the file picker, not a second product title. Keep the click target and desktop drop path. Hide the introduction while reviewing a PDF.

The Help dialog opens at the top with device-specific guidance. End with collapsible About this app information: version, UTC build timestamp from the build manifest, MIT terms, and the full PDF.js, Adobe CMap and OpenJPEG notices. The wider-screen footer shows the version, MIT License and repository link.

Desktop ready state uses two panes:

- PDF viewer: flexible main area.
- Review Notes: approximately 350 px right pane.

The PDF remains the primary visual area. The review list is secondary and scrolls independently.

Selecting a review:

1. activates the review card,
2. changes to its page if necessary,
3. re-renders the page,
4. emphasizes the anchored highlight,
5. scrolls the highlight into view.

### Filtered review navigation

- Previous review / Next review controls stay next to the viewer, separate from previous/next PDF page controls, with localized labels and a current-position/matching-count marker.
- Use the same filtered list as Review Notes: status and type filters compose, then Page order or Added order applies. Navigation does not mutate filters, review data, timestamps, anchors, or source list order.
- Selecting a matching review follows the existing review-card page/highlight navigation and keeps the mobile PDF destination active.
- Do not wrap: Previous is disabled at the first match and Next at the last. When no matching review is active, show the matching count, disable Previous, and let Next select the first match. With no matches, disable both.
- Recompute the marker and controls after review edits, status changes, deletion/Undo, filters/order changes, session restore/import, and source replacement. If the active review no longer matches, do not silently advance; the next Next action starts at the first match.
- Manual page navigation clears the active review and synchronizes the card, highlight, and navigation state. Normalize the page input to the effective page even when clamping or invalid input leaves the page unchanged; an unchanged page does not need another render.
- Ignore page/review navigation while the add/edit review dialog is open so the captured text/area, comment, and edit draft remain intact.
- Add no global review-navigation shortcuts. Navigating filtered reviews does not override the explicit export scope.

## 12. Smartphone model

- Through 820 CSS px, omit the desktop footer, local-processing badge and drop prompt. Keep Choose PDF, privacy and size information, Help, and the functional bottom tabs with safe-area clearance. At 821 px or wider, show both panes again, even when resizing from the Reviews tab.

The two mobile destinations are:

- **PDF**
- **Reviews N**

Only one destination is shown at a time at widths up to and including 820 px.

Filtered review navigation remains beside the PDF viewer within the PDF destination.

The text-selection type chooser is fixed above the bottom destination bar so it does not compete with native selection handles or disappear below the viewport.

Dialogs become bottom sheets on narrow screens. Keyboard appearance must not make the Add/Cancel actions unreachable.

## 13. PDF renderer behavior

- Render one current page at a time.
- Avoid rendering every page to Canvas.
- Canvas uses a capped device-pixel ratio for visual sharpness without unbounded memory growth.
- Text Layer is re-created for the current page.
- Fit modes re-render after a debounced viewer resize.
- Source/page changes cancel obsolete canvas/text tasks when possible.
- Late success, failure, and cleanup from an obsolete source/page/render request cannot overwrite the current viewer, its loading state, or its error feedback. A failure owned by the current request still shows a localized error.
- Password-protected PDFs show a localized unsupported message in this milestone.

## 14. Accessibility

- Visible `:focus-visible` treatment.
- Icon-only controls have localized labels/tooltips.
- Status changes use `aria-live`.
- File picker remains available when drag/drop is unavailable.
- Review cards are keyboard activatable. Each has a localized name with the list position, page, type and comment so even identical reviews on one page can be distinguished.
- Text selection review toolbar has a toolbar role.
- `Esc` clears a text selection and closes native dialogs through their normal cancel behavior.
- Arrow left/right and PageUp/PageDown move between pages when focus is outside interactive controls and dialogs. Global viewer shortcuts ignore input, textarea, button, select, editable content, and other interactive targets, open dialogs, IME composition, and events already handled with `preventDefault()`.
- Desktop Help and shortcut hints explain **Shift + drag Area Review** and **Ctrl + wheel zoom** in both languages. Use the area button to toggle drawing mode. A single letter key must not change modes.
- Status filters synchronize their visual state with `aria-pressed`.
- Autosave UI describes the user-visible state without exposing internal SHA-256 identifiers.
- Motion respects `prefers-reduced-motion`.

## 15. Browser target

Current stable desktop/mobile Chromium, Firefox, and Safari that satisfy the minimum JavaScript/runtime expectations of the pinned PDF.js build and support the Browser Kitty standalone asset loader.

The app includes small compatibility shims used by Browser Kitty's PDF stack for very new built-in methods required by this PDF.js line.

## 16. Build and release acceptance

- Preserve all htmlapps-template placeholders and canonical app-icon behavior.
- `assets/favicon.svg` remains the source for favicon and app brand icon.
- `dependencies.json` and `dependencies.lock.json` validate.
- The generated HTML embeds PDF.js main/worker assets and the selected Japanese CMaps.
- `connect-src 'none'` remains present.
- No unresolved build placeholder remains.
- Readable and self-extract release files are generated. The default build synchronizes the checked-in `pdf-review-notes.html` download; custom output leaves it alone. Repository checks reject stale root downloads before synchronization, ignoring the build timestamp and proven differences in gzip encoding. Before comparing a deterministic gzip representation, verify canonical Base64, the fixed header (with the allowed OS-byte variation), one complete DEFLATE member, CRC/ISIZE, full decoded bytes/SHA-256, and both manifest/bundle length and identity metadata. Only validated gzip payloads and their stored-byte counts are normalized; other runtime, configuration, asset and metadata differences remain detectable. Self-extract restoration remains byte-exact.
- PDF.js/worker/JPX decoder/CMap loading must work through the embedded asset layer, never CDN.
- Drag over the rendered text on pages with each supported rotation. Verify selection, highlight placement after zoom/page navigation and the corresponding location in an exported HTML report.
- A PDF using non-embedded `HeiseiKakuGo-W5` with `UniJIS-UCS2-H` renders Japanese text in both the app and an embedded-PDF standalone HTML report.
- Deletion + Undo is verified.
- 360–390 px layouts have no application-level horizontal scrolling.
- Japanese and English UI fit.
- README, changelog, third-party notice, and offline verification describe the current release.
- Markdown and CSV exports are verified for text/area reviews, commas/quotes/newlines, Japanese text, and editable output filenames.
- Focused source tests with mocked PDF/DOM boundaries cover filtered review order and endpoints, count/selection updates, modal draft preservation, page-input normalization, source/session-scoped Undo, render request ownership, and shortcut exclusions. Preserve the existing persistence/export regressions, default all-review scope and explicit filtered scope, exact CSV contract, original PDF bytes, dependency versions, and privacy policy.

Source tests, mocked PDF boundaries, builds, artifact parity checks, and Draft PR CI do not establish real-PDF rendering, browser/native keyboard behavior, visual/mobile layout, or direct `file://` behavior. Report those checks separately and do not mark them verified unless actually exercised.

## 17. Planned milestones

- **v0.1.0:** PDF Viewer Foundation.
- **v0.2.0:** Text Review.
- **v0.3.0:** Review Workflow.
- **v0.4.0:** Area Review.
- **v0.5.0:** Persistence / Resume.
- **v0.6.0:** Markdown / CSV Export.
- **v0.7.0:** Standalone HTML Review Report.
- **v0.8.0:** UI / UX Finish.
- **v0.9.0:** Release Candidate / Regression.
- **v1.0.0:** Final documentation, screenshots, compatibility regression, and formal release.
- **v1.0.1:** Consistent bilingual header controls (historical release).

## v1.0.3 — Responsive layout audit

- Wrap narrow-screen PDF controls into separate rows so page navigation, area review, fit modes, and zoom stay reachable.
- Preserve existing input, editing/review, filename, export, privacy, and canonical icon behavior.
- Check native desktop and narrow/short CSS viewports in Japanese and English; report physical phone/Safari/on-screen keyboard coverage separately.

- Modal dialogs lock document scrolling without changing the current page position; internal dialog scrolling remains available.

## v1.0.5 stability requirements

- Display autosave failures and offer a JSON backup; future edits should retry persistence.
- Serialize asynchronous PDF source disposal to avoid stale source resets.
- Limit viewer and cropped area canvas backing buffers to 10 million pixels.
- Prevent source PDF embedding into HTML reports above 64 MiB while preserving review-only exports.
- Use uncompressed HTML reports by default, with an explicit optional compression control.
- Update `pdfjs-dist` 6.2.108 to 6.5.438 with verified npm integrity, embedded worker/CMaps and offline build (Issue #1).

## v1.0.5 final release checks

- On phone widths, row one groups page navigation and zoom; row two groups fit modes and area-review toggle, with accessible 44px-height targets. When no reviews exist, redundant review navigation is hidden on phone.
- Editor and report fit modes use the scroll pane’s content area, even below 25% for large sheets. Manual zoom ranges from 1% to 300%, steps from the actual fit scale and disables the outward control at each limit. The text-selection toolbar follows the selected text on desktop and stays above the mobile tabs after rotation.
- Treat reviews as unsaved until the latest IndexedDB transaction succeeds. Overlapping writes must be serialized, failed storage warned about, and stale writes must not clear errors for newer changes.
- Reject stale PDF opens and JSON imports after source changes; require an array of reviews, at most 10,000, in import JSON of at most 50 MiB; reject nonfinite/invalid annotation rectangles and clamp restored pages.
- CSV exports guard formula-like cells; HTML reports do not embed source PDFs above 64 MiB. PDF.js 6.5.438 and Japanese CMaps remain embedded with no runtime fetches.
- A push to main checks the configured version. Skip existing releases and refuse to move a tag belonging to another commit. Publish a new version only after verification, with both HTML builds, ZIP, and SHA-256 checksums.

## Offline application information

- Keep the app title, language switch and Help in the header. Use the desktop footer for the version, the app license and the configured GitHub link. At 820 CSS pixels or less hide the informational footer, preserving controls and operational notices.
- Finish Help with a collapsed **アプリ情報 / About this app** section. Show the same release version, a UTC build timestamp and the original license. Keep the source address readable offline. A repository link opens only at the user's request.
- Show the full MIT license from `LICENSE` once and each verified PDF.js, Adobe CMap and OpenJPEG original from `licenses/bundled/` once. Keep the component names, versions and purpose available offline.
- Copy only the public app name, version, build time, variant (`readable` or `self-extract`) and source revision when available. If clipboard access fails, offer the same text for manual copying. Never read the clipboard or include file paths or user input in this operation.
- Test both languages with a keyboard, a narrow viewport and a clean offline browser. Verify the last line of the license is reachable, Escape closes Help and keyboard focus returns to the trigger.
- Keep `src/app-info.json` aligned with `LICENSE`, the repository configuration and the actual distributed components. The builder reads these files locally through `scripts/expand-app-info.ps1`. Review the original attribution, license, notice, applicable source and distribution terms before changing a component or its recorded digest. Bundled text hashes use UTF-8 without BOM, trimmed and with LF line endings.

## v1.1.1 — Interaction requirements

Status messages stay clear of controls and allow clicks and taps through the message text.

## v1.1.2 — Interaction requirements

Keep the PDF replacement button visible on landscape phones and tablets. The notification and its close button use the space between the title and the header controls.

## v1.1.3 — Interaction requirements

Review notes now have distinct names for assistive technology. Heading levels now follow the structure of the workspace for easier navigation. Press Tab to focus the PDF preview and scroll with the keyboard.

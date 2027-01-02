# Changelog

## [1.1.4] - 2027-01-02

- Keep saved notes intact when another tab changes the same review, local storage cannot be read, or a JSON backup contains invalid entries.
- Render JPEG 2000 scans and vertical Japanese text offline in both the editor and standalone HTML reports.
- Fit large pages to the available width, keep zoom controls moving in the indicated direction and keep the text-selection toolbar within reach after rotating a phone.
- Build Pages and GitHub Release assets from one verified output. A Windows-to-Linux artifact check covers both HTML variants and the downloadable ZIP before publication.
- Update the preview-only Playwright and Wrangler tools. The embedded PDF.js runtime remains at 6.5.438.

- Align text selection with rotated PDF pages and keep highlights on the selected text after zooming and in exported HTML reports.
- Show each license once in Help. Include the distribution format in copied version details and the manual copy fallback.
- Distinguish reviews on the same page by their accessible names, announce restored reviews after Undo and localize the toast and confirmation close buttons.
- Let reviewers edit the filename before saving a full JSON backup.
- Remove the undocumented single-letter A shortcut. The area button and Shift-drag remain available.

## [1.1.3] - 2026-12-27

- Review notes now have distinct names for assistive technology. Heading levels now follow the structure of the workspace for easier navigation. Press Tab to focus the PDF preview and scroll with the keyboard.

## [1.1.2] - 2026-12-26

- Keep the PDF replacement button visible on landscape phones and tablets. The notification and its close button use the space between the title and the header controls.

## [1.1.1] - 2026-12-26

- Status messages stay clear of controls and allow clicks and taps through the message text.
- Place the version and app license in the desktop footer. Make version details, source and the license available offline in Help on phones and desktops.
- Add a version-only copy action with a manual fallback when clipboard access is denied.

## [1.1.0]

- Draw area reviews with a finger on mobile without the swipe turning into page scroll. The PDF toolbar uses compact page, zoom, and fit controls and a clear exit from area mode.
- Start saving committed review changes immediately and guard against leaving with unsaved reviews, without prompting for navigation preferences.
- Export only the filtered reviews to Markdown, CSV, or HTML when selected. Keep all reviews as the default and JSON as a full backup.
- Let reviewers omit both the original PDF and cropped images from an HTML report in one step. Quotes and comments stay in the report.

- Reserve the viewer scrollbar gutter when fitting pages and distinguish pending saves from completed saves.
- Simplify PDF selection and bilingual help. Move version, UTC build time and license details into About this app; retain a compact desktop footer.
- Keep the PDF and reviews usable when resizing across the mobile breakpoint. Wrap controls on narrow desktops, give the review list more room and restore the viewer when returning to desktop.
- Streamline the export dialog, including accessible option counts and format buttons reachable in short viewports.

### [1.0.5]
- Refine the mobile PDF toolbar with clearly grouped page, zoom, fit and area-review controls.
- Fix zoom-out unexpectedly magnifying a fit-width PDF, and prevent stale source/import actions from changing newer documents.
- Track unsaved session changes and warn before switching PDFs without a completed local save.
- Generate GitHub version tags and downloadable Releases automatically after merging to main.
- Show failed autosave status and provide JSON backup.
- Serialize PDF source transitions.
- Cap viewer and area-render canvases at 10 million pixels, HTML PDF embedding at 64 MiB.
- Make HTML report compression opt-in.
- Update PDF.js to 6.5.438 with verified lock (Issue #1).
- Synchronize bilingual docs and notices.


- Hide the informational app footer in the existing phone layout while preserving PDF/Reviews navigation and the wider-screen footer.

- Clarify Japanese and English help by removing internal layout, implementation, and audit commentary while preserving usage guidance and cautions.

## 1.0.4 - 2026-10-10

- Keep the background document stationary while any modal dialog is open; closing it restores normal scrolling.

## [1.0.3] - 2026-10-10

### Fixed
- Wrap narrow-screen PDF controls into separate rows so page navigation, area review, fit modes, and zoom stay reachable.
- Add focused responsive CSS regression checks.

## 1.0.2 - 2026-10-09

- Normalize icon brand color and exact 25% background corner radii without changing artwork.
- Rebuild matching header, favicon, download alias, and self-extract representations.

## [1.0.1] - 2026-10-06

- Standardize the header language button to EN / JA, with localized accessible names and tooltips. Preserve the existing localized Help and Fully local processing / 完全ローカル処理 badge.
- Synchronize v1.0.1 metadata and standalone downloads.

- Compare generated downloads across compressor/runtime versions using strict decoded-content parity: validate each gzip envelope, full asset bytes/hash and both metadata copies before normalizing only its encoding and stored size. Keep corruption, stale runtime/config/assets, and exact self-extract regression checks.

- Add localized Previous review / Next review controls beside the PDF viewer, following the existing status/type filters and Page/Added order. Show matching position/count, stop at the ends, and keep the controls in the mobile PDF destination. Report exports continue to include all reviews.
- Keep review selection and navigation controls in sync after review/filter/session changes and manual page navigation; normalize the page field even when the effective page is unchanged. Preserve add/edit drafts by ignoring navigation while the review dialog is open.
- Reject delayed saved-session reads after a PDF or review-workspace replacement, without changing the saved-session schema or ordinary restore behavior.
- Scope Delete/Undo to its source and review session, and protect viewer success, errors, loading cleanup, and deferred highlight scrolling from stale render requests.
- Keep global viewer shortcuts out of selects, other interactive controls, dialogs, IME composition, and already-handled events. Add focused source regressions with mocked PDF/DOM boundaries; these do not replace browser, real-PDF, native keyboard, or visual/mobile verification.

- Keep HTML reports consistent with the PDF, reviews, options, filename, and language captured at export start. Cancel pending work on close, Escape, backdrop dismissal, and source replacement; prevent duplicate exports and surface retryable localized errors.
- Preserve edited report filenames for the open PDF and normalize HTML, Markdown, and CSV extensions without changing CSV cell values.
- Add deferred export regressions and build-time root-download parity checks; synchronize the downloadable HTML from the default build.

- Keep saved-review deletion effective when queued autosave or page-close persistence runs. The visible reviews remain available for export while autosave is paused for the current open PDF.
- Reject pending writes from a previous source after its PDF is replaced, and describe deletion/autosave behavior in Japanese and English.

## [1.0.0] - 2026-09-14

### Release

- Promoted PDF Review Notes to its first formal release after the v0.9.0 regression cycle.
- Finalized desktop/mobile review navigation, scroll behavior, contextual shortcut help, local autosave/resume, and Markdown / CSV / standalone HTML report exports.
- Finalized Japanese/English documentation, release screenshots, favicon/app icon, privacy wording, and offline verification guidance.
- Bundled the Japanese PDF.js CMaps required by `UniJIS-UCS2-H` / `Adobe-Japan1-UCS2` so PDFs using non-embedded `HeiseiKakuGo-W5` fonts can render Japanese text without a network fallback.
- Applied the same embedded-CMap path to standalone HTML review reports that include the source PDF.

### Changed

- Updated release metadata and documentation from the release-candidate milestone to v1.0.0.
- Refreshed screenshot assets used by the README.

All notable changes to PDF Review Notes are documented here.

## [0.9.0] - 2026-09-14

- RC polish: simplified shortcut info icon and normalized shortcut key widths.

### Changed
- Restored the circle inside the shortcut info glyph while keeping the button chrome transparent.
- Moved keyboard shortcut hints into a compact info popover.
- Made review submit-state updates robust for IME/input events.
- Made the standalone HTML report review list independently scrollable.
- Moved keyboard/mouse shortcut hints beside their related viewer controls and aligned the wording.
- Fixed the Review Notes pane so the card list scrolls independently instead of being clipped.
- Moved fit/zoom controls into the main viewer toolbar between page navigation and Area Review.
- Removed the rectangle icon from the viewer shortcut hint.
- Made the whole review card clickable while keeping edit/status/delete actions independent.
- Kept review navigation inside the PDF viewport so the top viewer controls no longer get pushed out of view.
- Removed the ambiguous plus icon from the Ctrl + wheel zoom hint; the shortcut is now shown as plain text.
- Froze feature scope for release-candidate regression and documentation cleanup.
- Corrected milestone/version references across README, APP_SPEC, and offline-verification documents.
- Removed an accidental duplicated changelog section accumulated during the v0.8.0 iteration.

### Verified
- Static checks cover CSP/network policy, i18n keys, duplicate DOM IDs, template placeholders, review/export paths, PDF.js fake-worker path, and standalone-report generation hooks.
- Release-candidate review covers desktop/mobile layout contracts, Japanese/English UI, text/area reviews, local persistence, Markdown/CSV/HTML exports, and offline assumptions.

## [0.8.0] - 2026-09-14

### Changed
- Added always-visible viewer hints for Shift + drag Area Review and Ctrl + wheel zoom on desktop.
- Added a mobile-specific hint that points users to the Area Review button instead of showing keyboard-only guidance.
- Simplified autosave status text so internal PDF identifiers are no longer exposed in the normal UI.
- Improved filter accessibility by synchronizing `aria-pressed` with the active status filter.
- Updated Help copy and empty states to make text review and Area Review entry points clearer.

## [0.7.0] - 2026-09-14

### Changed
- Added Ctrl + wheel zoom over the PDF viewer in both the app and standalone HTML reports.
- Added Shift + drag as a temporary Area Review shortcut in the main app.

### Added

- Added standalone HTML review-report export with no external runtime dependency.
- Added optional embedded crops for Area Review selections. The original PDF is embedded by default and can be excluded for a lighter report.
- Added Open / Resolved filtering inside generated HTML reports.

### Changed
- Unified the main app and standalone report viewer controls into separate fit-mode and zoom groups.
- Constrained PDF viewing to a fixed viewport so enlarged pages scroll inside the viewer instead of expanding the app layout.
- Increased zoom-value control width in standalone reports to prevent percentage clipping.
- Refined HTML report viewer controls by separating view mode from zoom controls and preventing percentage clipping.
- Fixed the export dialog crash caused by a missing compression-control reference.
- Made HTML report self-compression automatic, with transparent fallback to normal HTML when compression APIs are unavailable or compression fails.
- Reworked embedded-PDF reports to use the same embedded PDF.js canvas renderer as PDF Review Notes instead of the browser-native PDF viewer.
- Review cards in HTML reports now jump to the corresponding PDF page and highlight the saved review anchor.
- Added the same app favicon to generated HTML reports and their self-extracting wrapper.
- Added gzip self-compression for standalone HTML reports. It now runs automatically on supported browsers and falls back automatically otherwise.

- Reworked the session JSON actions into compact 3-column controls with shorter labels so text does not truncate in narrow review panels.
- HTML review reports now embed the original PDF by default, with an opt-out for lighter reports.
- Expanded the export dialog with HTML Report alongside Markdown and CSV.

## [0.6.0] - 2026-09-14

### Added
- Added a review export dialog with total / open / resolved counts and editable file name.
- Added Markdown export for text and area reviews.
- Added UTF-8 CSV export with a BOM and RFC-style field quoting for spreadsheet compatibility.
- Added localized export labels for Japanese and English UI.

### Changed
- Separated review-result export (Markdown / CSV) from resume/backup session JSON actions.
- Updated documentation and help text for the export milestone.

## [0.5.0] - 2026-09-14

- Fixed review-location rendering on PDF.js builds where `PageViewport.convertToViewportRectangle()` is unavailable.
- Invalid review anchors no longer fail the entire PDF viewer.

### Added
- Added SHA-256-based PDF identification for per-document sessions.
- Added IndexedDB autosave and automatic session restore for the same PDF.
- Added JSON export/import for review sessions.

### Changed
- Fixed PDF.js startup on `file://` by preloading the embedded worker module as the main-thread worker handler instead of creating a top-level module Worker from a Blob URL.
- Fixed SHA-256 calculation occurring after PDF.js transferred the input buffer to its worker.
- Switched embedded PDF.js worker startup to an explicit Blob Worker via `GlobalWorkerOptions.workerPort` for `file://` compatibility.
- Moved the PDF lettering in the app icon slightly up and right to improve spacing.
- Updated in-app copy to reflect persistence/resume support.

## [0.4.0] - 2026-09-14

### Added

- Added **Area Review** so users can drag a rectangle over charts, images, layout regions, and scanned PDFs.
- Added an Area Review mode toggle in the viewer toolbar.
- Added area-based review anchors that stay aligned while zooming and re-rendering.

### Changed

- Updated the empty-state file icon to match the PPTX Diff style more closely.
- Refined the favicon/app icon and centered the PDF lettering.
- Made Area Review mode more visible with a sticky in-view banner and stronger active-state styling.
- Adjusted the favicon/app icon so the PDF lettering no longer overlaps the speech bubble.
- Updated help copy and README content for the Area Review milestone.

## [0.3.0] - 2026-09-14

### Added

- Added a review workflow milestone with review editing, open/resolved status, filtering, and sorting.
- Added summary counts for open and resolved reviews.
- Added clearer file/app icons and aligned the file picker icon with the upload card.

### Changed

- Refined the empty-state file picker card and upload icon to better match Browser Kitty upload UI patterns.
- Improved the app icon so the PDF file mark and speech bubble are visually separated.
- Kept the sharper PDF canvas rendering introduced in the latest v0.2.0 revision.

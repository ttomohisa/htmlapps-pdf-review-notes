# Third-Party Notices

PDF Review Notes embeds the following runtime library and selected package assets at build time.

## PDF.js / pdfjs-dist 6.5.438

- Project: PDF.js
- Package: `pdfjs-dist`
- Version: `6.5.438`
- License: Apache-2.0
- Homepage: https://mozilla.github.io/pdf.js/
- Source: https://github.com/mozilla/pdf.js

PDF.js is used to parse and render the selected PDF locally, create the selectable text layer, convert between viewport and PDF coordinates, and provide the bundled Japanese CMaps `UniJIS-UCS2-H`, `UniJIS-UCS2-V` and `Adobe-Japan1-UCS2`.

The exact package version and npm tarball hash are pinned in `dependencies.json` and `dependencies.lock.json`.

The repository is based on the Browser Kitty `htmlapps-template`. GitHub Actions in the repository reference their respective GitHub-maintained actions under the terms published by those projects.

## Adobe CMaps

The bundled CMaps are distributed under Adobe’s terms. The original PDF.js and Adobe CMap notices are included in `licenses/bundled/` and are available offline in **Help → About this app → Bundled licenses and credits**.

## OpenJPEG

The JavaScript OpenJPEG decoder distributed with PDF.js renders JPEG 2000 (JPXDecode) scans offline. The original OpenJPEG and PDF.js adapter terms are included under `licenses/bundled/`. HTML reports that embed a PDF also include the decoder and the notices in the report footer.

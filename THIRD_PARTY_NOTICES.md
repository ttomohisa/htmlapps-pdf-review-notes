# Third-Party Notices

PDF Review Notes v1.1.0 embeds the following runtime library and selected package assets at build time.

## PDF.js / pdfjs-dist 6.5.438

- Project: PDF.js
- Package: `pdfjs-dist`
- Version: `6.5.438`
- License: Apache License 2.0
- Homepage: https://mozilla.github.io/pdf.js/
- Source: https://github.com/mozilla/pdf.js

PDF.js is used to parse and render the selected PDF locally, create the selectable text layer, convert between viewport and PDF coordinates, and provide the bundled Japanese CMaps `UniJIS-UCS2-H` and `Adobe-Japan1-UCS2`.

The exact package version and npm tarball hash are pinned in `dependencies.json` and `dependencies.lock.json`.

The repository is based on the Browser Kitty `htmlapps-template`. GitHub Actions in the repository reference their respective GitHub-maintained actions under the terms published by those projects.

## Adobe CMaps

The app includes `UniJIS-UCS2-H` and `Adobe-Japan1-UCS2`. The full notices from `pdfjs-dist/LICENSE` and `pdfjs-dist/cmaps/LICENSE` are available offline under Help → About this app. The following text is from `cmaps/LICENSE`.

```text
%%Copyright: -----------------------------------------------------------
%%Copyright: Copyright 1990-2009 Adobe Systems Incorporated.
%%Copyright: All rights reserved.
%%Copyright:
%%Copyright: Redistribution and use in source and binary forms, with or
%%Copyright: without modification, are permitted provided that the
%%Copyright: following conditions are met:
%%Copyright:
%%Copyright: Redistributions of source code must retain the above
%%Copyright: copyright notice, this list of conditions and the following
%%Copyright: disclaimer.
%%Copyright:
%%Copyright: Redistributions in binary form must reproduce the above
%%Copyright: copyright notice, this list of conditions and the following
%%Copyright: disclaimer in the documentation and/or other materials
%%Copyright: provided with the distribution. 
%%Copyright:
%%Copyright: Neither the name of Adobe Systems Incorporated nor the names
%%Copyright: of its contributors may be used to endorse or promote
%%Copyright: products derived from this software without specific prior
%%Copyright: written permission. 
%%Copyright:
%%Copyright: THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND
%%Copyright: CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
%%Copyright: INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
%%Copyright: MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
%%Copyright: DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR
%%Copyright: CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
%%Copyright: SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT
%%Copyright: NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
%%Copyright: LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION)
%%Copyright: HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
%%Copyright: CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR
%%Copyright: OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
%%Copyright: SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
%%Copyright: -----------------------------------------------------------
```

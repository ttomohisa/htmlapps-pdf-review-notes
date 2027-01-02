'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = filename => fs.readFileSync(path.resolve(__dirname,'..',filename),'utf8');
const source = read('src/index.template.html');
const app = read('dist/index.html');

test('single file picker, plain intro and no header version', () => {
  const header = source.match(/<header[^>]*>[\s\S]*?<\/header>/)[0];
  assert.match(header, /<h1 class="brand-name">PDF Review Notes<\/h1>/);
  assert.doesNotMatch(header, /[Vv]ersion|brand-meta/);
  assert.doesNotMatch(source, /introTitle|emptyBody|versionBadge/);
  const picker = source.slice(source.indexOf('id="emptyState"'), source.indexOf('id="loadingState"'));
  assert.equal(picker.match(/<button\b|role="button"/g).length, 1);
  assert.match(picker, /id="chooseButton"/);
  assert.match(picker, /data-i18n="sizeLimit"/);
});

test('Help ends with licensed app information and the footer points to this repository', () => {
  const help = source.slice(source.indexOf('<!-- APP:HELP:BEGIN -->'),source.indexOf('<!-- APP:HELP:END -->'));
  assert.ok(help.indexOf('class="build-details"') > help.indexOf('data-i18n="helpNotesTitle"'));
  assert.match(help, /<svg class="about-icon".*<path d="M12 11v5"/);
  assert.match(help, /id="buildVersion"/);
  assert.match(help, /id="builtAt"/);
  assert.match(source, /BUILD_MANIFEST\.generatedAtUtc/);
  assert.match(source, /<footer [^>]*>[\s\S]*?id="footerVersion"[\s\S]*?MIT License[\s\S]*?href="https:\/\/github\.com\/ttomohisa\/htmlapps-pdf-review-notes"[^>]*rel="noopener noreferrer"/);
  assert.doesNotMatch(help, /この段階では/);
});

test('About contains each offline license exactly once, matching the pinned package', () => {
  const pdf = JSON.parse(read('dependencies.json')).dependencies.find(value => value.id === 'pdfjs');
  const base = '.cache/' + pdf.package + '-' + pdf.version + '/extracted/package/';
  const about = app.slice(app.indexOf('<details data-bk-about'), app.indexOf('<!-- APP:HELP:END -->'));
  const decoded = about.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
  const original = file => read(file).replace(/\r\n?/g,'\n').trim();
  for (const file of ['LICENSE',base+'LICENSE',base+'cmaps/LICENSE',base+'wasm/LICENSE_OPENJPEG',base+'wasm/LICENSE_PDFJS_OPENJPEG']) {
    const text = original(file);
    assert.equal(decoded.split(text).length - 1, 1, file);
    assert.ok(decoded.includes('>'+text+'</pre>'), file);
  }
  assert.equal(decoded.split('MIT License').length - 1, 1);
  assert.equal(decoded.split('Apache License').length - 1, 1);
  assert.ok(decoded.includes(original('THIRD_PARTY_NOTICES.md')));
  assert.doesNotMatch(about, /<!--BK:|__\w+_LICENSE_TEXT__/);
});

test('the autosave indicator does not claim success before the transaction completes', () => {
  const pending = [...source.matchAll(/sessionStatusReady:'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(pending,['自動保存中…','Saving…']);
  assert.match(source,/state\.lastSavedAt&&state\.savedRevision===state\.saveRevision\)text=fmt\(t\('sessionStatusSaved'\)/);
});

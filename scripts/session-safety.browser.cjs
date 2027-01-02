'use strict';
// Run against the standalone application with the same Playwright installation as mobile-layout.browser.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
function syntheticPdf(pageCount=1) {
  const stream = '0.09 0.38 0.31 rg 30 30 140 60 re f\n';
  const pages=Array.from({length:pageCount},(_,i)=>i+3),streamId=pageCount+3;
  const objects=['<< /Type /Catalog /Pages 2 0 R >>',`<< /Type /Pages /Kids [${pages.map(i=>i+' 0 R').join(' ')}] /Count ${pageCount} >>`,
    ...pages.map(()=>`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 240] /Resources << >> /Contents ${streamId} 0 R >>`),
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`];
  return pdfFromObjects(objects);
}
function pdfFromObjects(objects){
  let data = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((value, index) => { offsets.push(Buffer.byteLength(data)); data += `${index + 1} 0 obj\n${value}\nendobj\n`; });
  const xref = Buffer.byteLength(data);
  data += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(n => String(n).padStart(10,'0') + ' 00000 n \n').join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(data);
}
const file = { name:'session.pdf', mimeType:'application/pdf', buffer:syntheticPdf(2) };
const sha256 = createHash('sha256').update(file.buffer).digest('hex');
const url = pathToFileURL(resolve(process.argv[2] || 'dist/index.html')).href;

async function open(context, failRead=false) {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  if(failRead) await page.addInitScript(()=>{
    const original=IDBObjectStore.prototype.get;
    let fail=true;
    IDBObjectStore.prototype.get=function(...args) {
      if(fail && this.name==='reviewSessions'){ fail=false; throw new DOMException('One simulated read failure','UnknownError'); }
      return original.apply(this,args);
    };
  });
  await page.goto(url);
  await page.locator('#fileInput').setInputFiles(file);
  await page.waitForFunction(()=>document.querySelector('#pdfCanvas').width>1 && !document.querySelector('#exportSessionButton').disabled);
  await page.locator('#appToast').waitFor({state:'visible'});
  if(!failRead)await page.waitForFunction(()=>/Autosaved|自動保存済み/.test(document.querySelector('#sessionStatus').textContent));
  return page;
}
async function importNotes(page,reviews) {
  const data=JSON.stringify({pdf:{sha256}, reviews});
  await page.locator('#sessionInput').setInputFiles({name:'backup.json', mimeType:'application/json', buffer:Buffer.from(data)});
}
async function snapshot(page) {
  await page.locator('#exportSessionButton').click();
  const download=page.waitForEvent('download');
  await page.locator('#saveSessionButton').click();
  const path=await (await download).path();
  return JSON.parse(await readFile(path,'utf8')).reviews.map(r=>r.comment);
}
async function blocked(page) {
  await page.waitForFunction(()=>document.querySelector('#clearSavedSessionButton').disabled && document.querySelector('#importSessionButton').disabled);
  assert.equal(await page.locator('#exportSessionButton').isEnabled(),true);
}
async function saved(page,expected) {
  await page.waitForFunction(async({key,comments})=>{
    const db=await new Promise((ok,fail)=>{const q=indexedDB.open('pdf-review-notes-storage');q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error)});
    try {
      const record=await new Promise((ok,fail)=>{const q=db.transaction('reviewSessions').objectStore('reviewSessions').get(key);q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error)});
      return JSON.stringify(record?.reviews.map(r=>r.comment))===JSON.stringify(comments);
    } finally {db.close()}
  },{key:sha256,comments:expected});
}
async function run(browser,locale) {
  const context=await browser.newContext({locale,offline:true});
  try {
    const writer=await open(context),zoom=await open(context),editor=await open(context),remover=await open(context);
    await importNotes(writer,[{comment:'saved in the first tab'}]);await saved(writer,['saved in the first tab']);
    // The short fixture may already be at the maximum fit zoom. Changing page
    // is a navigation-only write regardless of the computed viewport scale.
    await zoom.locator('#nextPageButton').click();await blocked(zoom);
    await importNotes(editor,[{comment:'still in the second tab'}]);await blocked(editor);
    assert.deepEqual(await snapshot(editor),['still in the second tab']);
    await remover.locator('#clearSavedSessionButton').click();await remover.locator('#appConfirmOk').click();await blocked(remover);
    const failed=await open(context,true);await blocked(failed);assert.deepEqual(await snapshot(failed),[]);
    const reader=await open(context);assert.deepEqual(await snapshot(reader),['saved in the first tab']);
    await importNotes(reader,[{comment:'valid first entry'},null]);
    await reader.waitForFunction(()=>/Could not import the review JSON|レビューJSONを読み込めませんでした/.test(document.querySelector('#appToastMessage').textContent));
    assert.equal(await reader.locator('#appConfirmDialog').isVisible(),false);
    assert.deepEqual(await snapshot(reader),['saved in the first tab']);await saved(reader,['saved in the first tab']);
    await importNotes(reader,[]);await reader.locator('#appConfirmCancel').click();await saved(reader,['saved in the first tab']);
    await importNotes(reader,[{comment:'legacy comment'}]);await reader.locator('#appConfirmOk').click();await saved(reader,['legacy comment']);
    await importNotes(reader,[]);await reader.locator('#appConfirmOk').click();await saved(reader,[]);
    console.log(locale+': multi-tab navigation, edit, delete, read failure, restore, backup validation and legacy import passed');
  } finally {await context.close()}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {for(const locale of ['ja-JP','en-US'])await run(browser,locale)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

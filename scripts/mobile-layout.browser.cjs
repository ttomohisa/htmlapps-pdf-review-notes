'use strict';
// Native Chromium checks run only in the existing unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const PHONE_WIDTH = 820;
const HELP = "#helpButton", LANGUAGE = "#languageButton", CLOSE = "#closeHelpButton";
const artifacts = path.resolve('test-results/mobile-layout');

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
function isPhone(width, height) { return width <= PHONE_WIDTH; }
async function checkActions(page, width, height, label) {
  const nav = page.locator('#mobileTabs');
  assert.equal(await nav.locator('button').count(), 2, label + ': functional actions retained');
  assert.equal(await nav.isVisible(), isPhone(width, height), label + ': functional bar breakpoint');
  if (isPhone(width, height)) {
    const box = await nav.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1 && box.y >= 0 && box.y + box.height <= height + 1, label + ': action bar stays inside viewport');
  }
}
async function checkMobileToolbar(page, width, height, label) {
  if (!isPhone(width,height)) return;
  const groups = await Promise.all(['.page-toolbar-group','.zoom-stepper','.mode-switch','.area-toolbar-group'].map(selector=>page.locator('.viewer-toolbar '+selector).boundingBox()));
  assert.ok(groups.every(Boolean),label + ': all mobile toolbar groups are visible');
  const [pages,zoom,fit,area]=groups;
  for (const [index,box] of groups.entries()) {
    assert.ok(box.x>=-1 && box.x+box.width<=width+1,label+': mobile toolbar item '+index+' fits horizontally '+JSON.stringify(box));
  }
  assert.ok(Math.abs(pages.y-zoom.y)<=2,label+': page and zoom are aligned in the first row');
  assert.ok(Math.abs(fit.y-area.y)<=2,label+': fit and area controls are aligned in the second row');
  assert.ok(fit.y>=pages.y+pages.height-2,label+': clear separation between mobile rows');
  assert.ok(pages.x+pages.width<=zoom.x+2,label+': page navigation does not overlap zoom');
  assert.ok(fit.x+fit.width<=area.x+2,label+': fit controls do not overlap area review');
  for(const id of ['#previousPageButton','#nextPageButton','#zoomOutButton','#zoomResetButton','#zoomInButton','#fitPageButton','#fitWidthButton','#areaReviewModeButton']) {
    const b=await page.locator(id).boundingBox();
    assert.ok(b&&b.height>=43.5&&b.width>=43.5,label+': touch target '+id+' at least 44x44 px');
  }
  assert.equal(await page.locator('.review-navigation').isVisible(),false,label+': unused review navigation hidden');
}
async function exerciseReviewWorkflow(page, width, height, label) {
  const area=page.locator('#areaReviewModeButton');
  await area.click();assert.equal(await area.getAttribute('aria-pressed'),'true',label+': area mode starts');
  if(!isPhone(width,height)){
    await page.keyboard.press('Escape');
    assert.equal(await area.getAttribute('aria-pressed'),'false',label+': Escape works with the area button focused');
    await area.click();
  }
  const phone=isPhone(width,height);
  if(phone){
    // Hiding and showing the same fit-width canvas must not redraw it under a stroke.
    // Start before the resize debounce, then hold the pointer through that window.
    await page.locator('#mobileReviewsTab').click();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.locator('#mobilePdfTab').click();
  }
  const layer=page.locator('#areaLayer');
  await page.locator('#pdfScroll').evaluate(el=>el.scrollTo(0,0));
  const points=await layer.evaluate(el=>{
    const box=el.getBoundingClientRect(),view=document.querySelector('#pdfScroll').getBoundingClientRect();
    const left=Math.ceil(Math.max(box.left,view.left,0))+18,top=Math.ceil(Math.max(box.top,view.top,0))+18;
    const right=Math.floor(Math.min(box.right,view.right,innerWidth))-12,bottom=Math.floor(Math.min(box.bottom,view.bottom,innerHeight))-12;
    const x=left,y=top,x2=left+50,y2=top+50;
    const exposed=x2<=right&&y2<=bottom&&[[x,y],[x2,y2]].every(([px,py])=>el.contains(document.elementFromPoint(px,py)));
    return {x,y,x2,y2,exposed};
  });
  assert.equal(points.exposed,true,label+': the complete drag path is on the visible PDF');
  await page.mouse.move(points.x,points.y);await page.mouse.down();await page.mouse.move(points.x2,points.y2,{steps:6});
  if(phone)await page.waitForTimeout(175);
  assert.equal(await layer.locator('.area-draft').count(),1,label+': the finished shape survives the redraw debounce until release');
  await page.mouse.up();
  await page.locator('#reviewDialog').waitFor({state:'visible'});
  await page.locator('#reviewComment').fill('Release audit note');
  await page.locator('#addReviewButton').click();
  assert.equal(await page.locator('#reviewDialog').isVisible(),false,label+': review added and dialog closed');
  if(isPhone(width,height))await page.locator('#mobileReviewsTab').click();
  const card=page.locator('#reviewList .review-card');
  assert.equal(await card.count(),1,label+': card created');
  assert.match(await card.locator('.review-comment').textContent(),/Release audit note/);
  await card.locator('.review-secondary-actions .review-action').first().click();
  await page.locator('#reviewComment').fill('Updated release audit note');
  await page.locator('#addReviewButton').click();
  assert.match(await card.locator('.review-comment').textContent(),/Updated release audit note/);
  const trash=card.locator('.review-action.is-danger');
  assert.ok(await trash.getAttribute('aria-label'),label+': icon button is accessible');
  await trash.click();await page.locator('#appConfirmCancel').click();
  assert.equal(await card.count(),1,label+': cancel deletion preserves the card');
  await trash.click();await page.locator('#appConfirmOk').click();
  assert.equal(await card.count(),0,label+': confirmed deletion removes the card');
  await page.locator('#appToastAction').click();
  assert.equal(await card.count(),1,label+': Undo restores the card');
  const restored=label.includes(' ja ')?'レビューを復元しました':'Review restored';
  await page.waitForFunction(text=>document.querySelector('#statusLive').textContent===text,restored);
  assert.equal(await page.locator('#appToastMessage').innerText(),restored);
  await page.locator('#exportSessionButton').click();
  const name=page.locator('#sessionFileName');
  assert.equal(await name.inputValue(),'synthetic.review-notes');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#sessionExportDialog').isVisible(),false);
  await page.locator('#exportSessionButton').press('Enter');
  await name.fill('audit/review.json');
  const [download]=await Promise.all([page.waitForEvent('download'),name.press('Enter')]);
  assert.equal(download.suggestedFilename(),'audit-review.json',label+': edited JSON filename');
  const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(data.reviews.length,1,label+': session JSON contains review');
  assert.equal(data.reviews[0].comment,'Updated release audit note');
  await page.locator('#openExportButton').click();
  const [csv]=await Promise.all([page.waitForEvent('download'),page.locator('#exportCsvButton').click()]);
  assert.match(csv.suggestedFilename(),/\.csv$/,label+': CSV is downloaded');
  const csvData=fs.readFileSync(await csv.path(),'utf8');
  assert.match(csvData,/Updated release audit note/);

  // A full backup is independent of the list filter; export only the selected report set.
  data.reviews[0].type='check';
  data.reviews.push({...data.reviews[0],id:'other-review',type:'question',targetType:'text',quote:'Other quote',comment:'Unselected review'});
  await page.locator('#sessionInput').setInputFiles({name:'review-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await page.locator('#appConfirmOk').click();
  await card.nth(1).waitFor();
  const names=await card.evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label')));
  assert.equal(new Set(names).size,2,label+': distinct review names on one page');
  assert.match(names[0],/Updated release audit note/);
  assert.match(names[1],/Unselected review/);
  assert.ok(names.every(n=>n.includes(label.includes(' ja ')?'1ページ':'page 1')));
  await page.locator('#reviewTypeFilter').selectOption('check');
  await page.locator('#openExportButton').click();
  const scope=page.locator('#exportScope');
  assert.equal(await scope.inputValue(),'all');
  assert.match(await page.locator('#exportScopeAll').textContent(), /2/);
  await scope.selectOption('filtered');
  assert.equal(await page.locator('#exportTotalCount').textContent(),'1');
  await page.locator('#omitAttachments').check();
  const exportButton=page.locator('#exportHtmlButton');
  const exportBox=await exportButton.boundingBox();
  assert.ok(exportBox&&exportBox.y+exportBox.height<=height+1,label+': export actions stay in view');
  const [report]=await Promise.all([page.waitForEvent('download'),exportButton.click()]);
  const text=fs.readFileSync(await report.path(),'utf8');
  assert.match(text,/Updated release audit note/);
  assert.doesNotMatch(text,/Unselected review|Other quote|data:image\/jpeg;base64,|id="embeddedPdfData"/);
  await page.locator('#reviewTypeFilter').selectOption('good');
  await page.locator('#openExportButton').click();
  await scope.selectOption('filtered');
  assert.equal(await page.locator('#exportTotalCount').textContent(),'0');
  for(const key of ['#exportMarkdownButton','#exportCsvButton','#exportHtmlButton']){
    assert.equal(await page.locator(key).isDisabled(),true,label+': empty filtered export is unavailable');
  }
  await scope.selectOption('all');
  assert.equal(await exportButton.isDisabled(),false,label+': all reviews can still be exported');
  await page.keyboard.press('Escape');
}
async function exerciseActions(page, width, height, label) {
  await page.locator('#fileInput').setInputFiles({name:'synthetic.pdf', mimeType:'application/pdf', buffer:syntheticPdf()});
  await page.locator('#readyState').waitFor();
  // A visible viewer/default canvas can precede parsing; wait for the fixture's green shape.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#pdfCanvas');
    if (!canvas || canvas.width <= 1 || canvas.height <= 1 || !document.querySelector('#pageLoading')?.hidden) return false;
    const pixel = canvas.getContext('2d').getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height * .75), 1, 1).data;
    return document.querySelector('#fileName').textContent === 'synthetic.pdf' && pixel[3] === 255 && pixel[1] > pixel[0] + 20;
  });
  if (isPhone(width, height)) {
    await page.locator('#mobileReviewsTab').click();
    assert.match(await page.locator('#mobileReviewsTab').getAttribute('class'), /is-active/);
    await page.locator('#mobilePdfTab').click();
  }
  await checkActions(page, width, height, label);
  await checkMobileToolbar(page, width, height, label);
  if((width===320&&height===568&&label.includes(' ja '))||(width===1360&&height===900&&label.includes(' en '))) await exerciseReviewWorkflow(page,width,height,label);
}

async function checkVersionCopy(page, variant) {
  const info=page.locator('[data-bk-info]');
  const {built,revision}=await info.evaluate(node=>({...node.dataset}));
  assert.match(revision,/^(?:[a-f0-9]{40})?$/);
  const expected=['PDF Review Notes','v'+require('../app.config.json').version,built,variant,revision].filter(Boolean).join(' / ');
  const copy=info.locator('[data-bk-copy]');
  // Exercise both clipboard outcomes without reading the machine clipboard.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
    async writeText(text){window.copiedVersion=text}
  }}));
  await copy.click();
  assert.equal(await page.evaluate(()=>window.copiedVersion),expected);
  await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new DOMException('Denied','NotAllowedError')}});
  await copy.click();
  const fallback=info.locator('[data-bk-select]');
  await fallback.waitFor();
  assert.equal(await fallback.inputValue(),expected);
}

async function checkShell(page, width, language, label, variant) {
  const phone = width <= PHONE_WIDTH;
  const title = page.locator('.brand-name');
  assert.equal(await title.innerText(), 'PDF Review Notes', label + ': no header version');
  assert.ok(await title.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': title fits');
  assert.equal(await page.locator('[data-i18n="emptyTitle"]').isVisible(), !phone, label + ': desktop drag hint');
  assert.equal(await page.locator('#chooseButton').isVisible(), true, label + ': file picker remains available');
  assert.equal(await page.locator('.app-footer a').getAttribute('href'), 'https://github.com/ttomohisa/htmlapps-pdf-review-notes');
  const version = require('../app.config.json').version;
  assert.equal(await page.locator('#footerVersion').textContent(), 'v'+version);
  for(const button of ['#appToastClose','#appConfirmClose']){
    assert.equal(await page.locator(button).getAttribute('aria-label'),language==='ja'?'閉じる':'Close');
  }
  await page.locator(HELP).click();
  const about = page.locator('#helpDialog .build-details');
  await about.locator('summary').first().click();
  assert.equal(await about.locator('#buildVersion').innerText(), 'v'+version);
  assert.match(await about.locator('#builtAt').innerText(), /^[0-9-]+ [0-9:]+ UTC$/);
  assert.equal(await about.locator('summary').first().innerText(), language === 'ja' ? 'アプリ情報' : 'About this app');
  await checkVersionCopy(page,variant);
  await about.locator('[data-bk-notices] > summary').click();
  const originals = about.locator('[data-bk-notices] details');
  assert.deepEqual(await originals.locator('summary').allTextContents(), require('../src/app-info.json').bundled.map(entry=>entry.name));
  for(const summary of await originals.locator('summary').all())await summary.click();
  const last = originals.last().locator('pre');
  await last.waitFor();
  await last.evaluate(el=>el.scrollIntoView({block:'end'}));
  assert.ok(await last.evaluate(el => el.getBoundingClientRect().bottom <= el.closest('.dialog-body').getBoundingClientRect().bottom+1), label + ': final license line reachable');
  assert.ok(await page.locator('.help-dialog-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1),label+': long license text wraps');
  await page.keyboard.press('Escape');
  await page.locator(HELP).click();
  assert.equal(await page.locator('.help-dialog-body').evaluate(el=>el.scrollTop), 0, label + ': Help reopens at the top');
  assert.equal(await page.locator('#helpDialog details[open]').count(), 0);
  await page.locator(CLOSE).click();
}


// Chrome's touch input goes through browser gesture arbitration, unlike a mouse
// or a scripted PointerEvent. Only a live rectangle-writing surface should win.
async function exerciseNativeTouch(browser, file, language, width) {
  const height=680,label=`${file} ${language} ${width}x${height} native touch`;
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:language,reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage();page.setDefaultTimeout(9000);
  const cdp=await context.newCDPSession(page),loc=s=>page.locator(s);
  const sample=()=>page.evaluate(()=>window.__gestureEvents.splice(0));
  const pos=()=>loc('#pdfScroll').evaluate(el=>({left:el.scrollLeft,top:el.scrollTop,room:el.scrollHeight-el.clientHeight}));
  const settled=()=>page.waitForFunction(()=>document.querySelector('#pageLoading')?.hidden&&document.querySelector('#pdfCanvas')?.width>1);
  const at=(x,y,id=1)=>({x,y,id,radiusX:3,radiusY:3,force:.65});
  const touch=(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  async function draw(x,y,x2,y2,{end=true,id=1}={}){
    await touch('touchStart',[at(x,y,id)]);
    for(let i=1;i<=7;i++)await touch('touchMove',[at(x+(x2-x)*i/7,y+(y2-y)*i/7,id)]);
    if(end){await page.waitForTimeout(130);await touch('touchEnd')}
  }
  async function tap(selector){
    const element=loc(selector);await element.waitFor();await element.scrollIntoViewIfNeeded();
    const box=await element.boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
    assert.equal(await element.evaluate((node,[x,y])=>node.contains(document.elementFromPoint(x,y)),[x,y]),true,label+': '+selector+' touch target is unobstructed');
    await touch('touchStart',[at(x,y)]);await page.waitForTimeout(45);await touch('touchEnd');
  }
  try{
    await page.goto(pathToFileURL(path.resolve(file)).href);
    // document.open() replaces the compressed loader's document and listeners.
    await loc('#chooseButton').waitFor();
    await page.evaluate(()=>{
      window.__gestureEvents=[];
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click'])document.addEventListener(type,event=>{
        if(event.pointerType==='touch'||type==='click')window.__gestureEvents.push([type,event.pointerId,event.target?.id,event.isTrusted]);
      },true);
    });
    await loc('#fileInput').setInputFiles({name:'synthetic-touch.pdf',mimeType:'application/pdf',buffer:syntheticPdf(3)});
    await loc('#readyState').waitFor();
    await page.waitForFunction(()=>document.querySelector('#pageTotal')?.textContent==='3');
    await settled();
    await tap('#nextPageButton');await page.waitForFunction(()=>document.querySelector('#pageInput')?.value==='2');await settled();
    await tap('#previousPageButton');await page.waitForFunction(()=>document.querySelector('#pageInput')?.value==='1');await settled();
    await loc('#pageInput').fill('2');await loc('#pageInput').press('Enter');
    await page.waitForFunction(()=>document.querySelector('#pageInput')?.value==='2');await settled();
    for(let i=0;i<3;i++){await tap('#zoomInButton');await settled()}
    await loc('#pdfScroll').evaluate(el=>{el.scrollTop=48});
    const windowBox=await loc('#pdfScroll').boundingBox(),start=await pos();
    assert.ok(start.room>65,label+': normal viewer must be genuinely scrollable');
    const x=Math.round(windowBox.x+100),y=Math.round(windowBox.y+132);
    await sample();
    await draw(x,y,x,y-72);
    await page.waitForFunction(top=>document.querySelector('#pdfScroll').scrollTop>top+8,start.top);
    assert.equal(await loc('#reviewDialog').isVisible(),false);
    const scrolled=await pos();
    assert.ok((await sample()).some(r=>r[0]==='pointercancel'&&r[3]),label+': the browser handles normal scrolling');

    await page.waitForTimeout(180); // Give the browser's normal touch scroll time to settle.
    await tap('#areaReviewModeButton');await settled();
    assert.equal(await loc('#areaReviewModeButton').getAttribute('aria-pressed'),'true');
    assert.equal(await loc('#areaLayer').isVisible(),true);
    assert.equal(await loc('#areaReviewModeButton span').textContent(),language==='ja'?'矩形を終了':'Exit area');
    assert.equal(await loc('#areaLayer').evaluate(el=>getComputedStyle(el).touchAction),'none');
    await loc('#pdfScroll').evaluate(el=>{el.scrollTop=48;el.scrollLeft=24});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const view=await loc('#pdfScroll').boundingBox(),area=await loc('#areaLayer').boundingBox(),before=await pos();
    const lowX=Math.round(Math.max(view.x+24,area.x+12)),highX=lowX+80,lowY=Math.round(Math.max(view.y+25,area.y+14)),highY=lowY+86;
    assert.ok(highX<Math.min(view.x+view.width-12,area.x+area.width-5)&&highY<Math.min(view.y+view.height-12,area.y+area.height-5),'gesture stays on the on-screen PDF');
    await sample();await draw(highX,highY,lowX,lowY,{end:false});
    const trace=await sample();
    assert.ok(!trace.some(r=>r[0]==='pointercancel'),label+': browser did not take over rectangle drag '+JSON.stringify(trace));
    assert.ok(trace.some(r=>r[0]==='pointermove'&&r[3]),label+': trusted touch movement');
    assert.equal(await loc('.area-draft').count(),1,label+': rectangle draft visible during touch');
    assert.deepEqual(await pos(),before,label+': rectangle gesture did not scroll the PDF');
    await touch('touchEnd');await loc('#reviewDialog').waitFor({state:'visible'});
    await loc('#reviewComment').pressSequentially('Native touch rectangle',{delay:30});
    await tap('#addReviewButton');await loc('#reviewDialog').waitFor({state:'hidden'});
    assert.equal(await loc('.area-draft').count(),0);

    // A canceled gesture, a tap, and an extra finger must not create a review.
    await loc('#pdfScroll').evaluate(el=>{el.scrollTop=48;el.scrollLeft=24});
    const secondView=await loc('#pdfScroll').boundingBox(),secondArea=await loc('#areaLayer').boundingBox();
    const left=Math.round(Math.max(secondView.x+24,secondArea.x+12)),top=Math.round(Math.max(secondView.y+25,secondArea.y+14));
    const right=left+80,bottom=top+86;
    assert.equal(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('#areaLayer'),[left,top]),true);
    await draw(right,bottom,left,top,{end:false});await touch('touchCancel');
    assert.equal(await loc('.area-draft').count(),0);
    assert.equal(await loc('#reviewDialog').isVisible(),false);
    await touch('touchStart',[at(left,top)]);await touch('touchEnd');
    assert.equal(await loc('#reviewDialog').isVisible(),false);
    await touch('touchStart',[at(left,top)]);
    await touch('touchStart',[at(left,top),at(right,bottom,2)]);
    await touch('touchMove',[at(left+48,top+48),at(right+11,bottom+11,2)]);
    const primary=await loc('.area-draft').boundingBox();
    assert.ok(primary&&Math.abs(primary.width-48)<2&&Math.abs(primary.height-48)<2,label+': a second finger cannot take over the rectangle');
    await touch('touchCancel');
    assert.equal(await loc('.area-draft').count(),0);
    assert.equal(await loc('#reviewDialog').isVisible(),false);

    // The PDF gutter is not a drawing target even when rectangle mode is on.
    await loc('#pdfScroll').evaluate(el=>{el.scrollTop=40;el.scrollLeft=0});
    const gutterX=Math.round(secondView.x+4),gutterY=Math.round(secondView.y+132),gutterTop=(await pos()).top;
    assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[gutterX,gutterY]),'pdfScroll');
    await draw(gutterX,gutterY,gutterX,gutterY-62);
    await page.waitForFunction(top=>document.querySelector('#pdfScroll').scrollTop>top+8,gutterTop);
    assert.equal(await loc('#reviewDialog').isVisible(),false);
    await page.waitForTimeout(180);
    await tap('#areaReviewModeButton');
    assert.equal(await loc('#areaReviewModeButton').getAttribute('aria-pressed'),'false');
    assert.equal(await loc('#areaLayer').isVisible(),false);
    await loc('#pdfScroll').evaluate(el=>{el.scrollTop=40});
    const exitTop=(await pos()).top;
    await draw(x,y,x,y-66);
    await page.waitForFunction(top=>document.querySelector('#pdfScroll').scrollTop>top+8,exitTop);

    await tap('#mobileReviewsTab');
    await tap('#exportSessionButton');
    const [backup]=await Promise.all([page.waitForEvent('download'),tap('#saveSessionButton')]);
    const saved=JSON.parse(fs.readFileSync(await backup.path(),'utf8'));
    assert.equal(saved.reviews.length,1,label+': no duplicate or canceled note');
    const review=saved.reviews[0];
    assert.equal(review.page,2);assert.equal(review.targetType,'area');assert.equal(review.comment,'Native touch rectangle');
    const expected=[(lowX-area.x)/area.width*200,240-(highY-area.y)/area.height*240,(highX-area.x)/area.width*200,240-(lowY-area.y)/area.height*240];
    for(const [i,v] of review.anchor.rects[0].entries())assert.ok(Math.abs(v-expected[i])<1.3,`coordinate ${i}: ${v} vs ${expected[i]} after scroll/zoom`);
    console.log('PASS '+label+'; scroll, reverse drag, coordinates, cancel, export');
  } catch(error) {
    console.error('Native touch trace',label,JSON.stringify((await sample().catch(()=>[])).slice(-18)));
    throw error;
  }finally{await context.close()}
}
// Compare the layer and highlights with ink on the canvas. Dragging over the
// invisible spans themselves would also work when the whole layer is misplaced.
async function checkTextAlignment(target,label) {
  // A fit-page reflow can replace the canvas geometry and overlay between
  // Playwright calls. Compare the ink and the actual target in the same frame.
  const {ink,box}=await target.evaluate(target=>{
    const canvas=document.querySelector('#pdfCanvas');
    const {width,height}=canvas, box=canvas.getBoundingClientRect();
    const {data}=canvas.getContext('2d').getImageData(0,0,width,height);
    let left=width,right=0,top=height,bottom=0;
    for(let i=0;i<data.length;i+=4){
      if(data[i+2]>96)continue; // black text on white, ignoring the blue rectangle
      const x=i/4%width,y=Math.floor(i/4/width);
      left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=Math.max(bottom,y+1);
    }
    if(left>=right||top>=bottom)throw Error('Expected painted text on the page');
    return {ink:{x:box.x+left*box.width/width,y:box.y+top*box.height/height,
      width:(right-left)*box.width/width,height:(bottom-top)*box.height/height},
      box:target.getBoundingClientRect().toJSON()};
  });
  // Allow different font ascenders/descenders, but require both ends of the line.
  const tolerance=Math.max(4,Math.min(ink.width,ink.height)*.4);
  for(const [axis,size] of [['x','width'],['y','height']]){
    assert.ok(box&&Math.abs(box[axis]-ink[axis])<tolerance&&
      Math.abs(box[axis]+box[size]-ink[axis]-ink[size])<tolerance,
      label+' '+JSON.stringify({ink,box}));
  }
  return ink;
}
async function exerciseRotatedReviews(browser) {
  const context=await browser.newContext({viewport:{width:1360,height:900},locale:'en',reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage(),errors=[],requests=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  page.on('request',request=>{if(/^https?:/.test(request.url()))requests.push(request.url())});
  const reportDir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'review-rotation-'));
  const angles=[0,90,180,270],text='Rotated page text ABC';
  const stream=`BT /F1 22 Tf 72 500 Td (${text}) Tj ET\n0 0 1 rg 96 180 130 80 re f\n`;
  const pdf=pdfFromObjects([
    '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R 6 0 R] /Count 4 >>',
    ...angles.map(angle=>`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Rotate ${angle} /Resources << /Font << /F1 7 0 R >> >> /Contents 8 0 R >>`),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`
  ]);
  // Wait for the requested PDF viewport independently of text/ink alignment.
  // A resize observer schedules fit-page rerenders after the review list changes.
  // The old completed render can briefly be visible before that reflow begins.
  // Keep the alignment assertions below strict; never poll for alignment itself.
  const settled=async(angle,mode,percent)=>{
    const stamp=Date.now()+Math.random();
    await page.waitForFunction(({angle,mode,percent,stamp})=>{
      const pane=document.querySelector('#pdfScroll'),host=document.querySelector('#pdfPageHost, #pageHost'),canvas=document.querySelector('#pdfCanvas');
      if(!pane||!host||!canvas)return false;
      const css=getComputedStyle(pane),w=pane.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight),h=pane.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
      const [baseWidth,baseHeight]=angle%180===0?[612,792]:[792,612];
      const expected=mode==='percent'?percent/100:Math.min(3,w/baseWidth,mode==='fit-page'?h/baseHeight:Infinity);
      const b=canvas.getBoundingClientRect(),p=host.getBoundingClientRect(),label=document.querySelector('#zoomLabel').textContent.trim();
      const ready=document.querySelector('#pageLoading').hidden&&canvas.width>1&&canvas.height>1&&expected>0&&label===Math.max(1,Math.round(expected*100))+'%'&&
        Math.abs(b.width-expected*baseWidth)<1&&Math.abs(b.height-expected*baseHeight)<1&&Math.abs(p.width-b.width)<1&&Math.abs(p.height-b.height)<1;
      const prev=window.__rotationRenderReady;
      const key=[w,h,canvas.width,canvas.height,label,b.width,b.height];
      if(!ready){delete window.__rotationRenderReady;return false}
      if(!prev||prev.stamp!==stamp||String(prev.key)!==String(key)){window.__rotationRenderReady={stamp,key,at:performance.now()};return false}
      return performance.now()-prev.at>=180;
    },{angle,mode,percent,stamp});
  };
  const backup=async()=>{
    await page.locator('#exportSessionButton').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#saveSessionButton').click()]);
    return JSON.parse(fs.readFileSync(await download.path(),'utf8')).reviews;
  };
  try{
    await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    await page.locator('#fileInput').setInputFiles({name:'rotated.pdf',mimeType:'application/pdf',buffer:pdf});
    await page.locator('#textLayer span').first().waitFor();
    for(const angle of angles){
      if(angle)await page.click('#nextPageButton');
      await page.click('#fitPageButton');await settled(angle,'fit-page');
      const span=page.locator('#textLayer span').first();
      const ink=await checkTextAlignment(span,angle+'° selectable text');
      const vertical=angle%180!==0;
      const from=[ink.x+(vertical?ink.width/2:1),ink.y+(vertical?1:ink.height/2)];
      const to=[ink.x+(vertical?ink.width/2:ink.width-1),ink.y+(vertical?ink.height-1:ink.height/2)];
      const [start,end]=angle>=180?[to,from]:[from,to];
      await page.mouse.move(...start);await page.mouse.down();
      await page.mouse.move(...end,{steps:10});await page.mouse.up();
      assert.equal(await page.evaluate(()=>getSelection().toString().trim()),text,angle+'° drag across painted text');
      await page.click('#selectionToolbar [data-review-type="note"]');
      await page.fill('#reviewComment','Page rotation '+angle);
      await page.click('#addReviewButton');
      const active=page.locator('.review-highlight.is-active');
      // The first review adds a navigation row, changing the fitted page size.
      await page.click('#fitPageButton');await settled(angle,'fit-page');
      await checkTextAlignment(active,angle+'° review');
      const before=await backup();await settled(angle,'fit-page');const zoom=Math.min(300,Number.parseInt(await page.locator('#zoomLabel').textContent(),10)+25);
      await page.click('#zoomInButton');await settled(angle,'percent',zoom);
      await checkTextAlignment(active,angle+'° after zoom');
      assert.deepEqual(await backup(),before,angle+'° zoom must not alter saved review coordinates');
    }
    const stored=await backup();
    // Reload the actual same local source and confirm IndexedDB restored the
    // reviews and their PDF-coordinate rectangles, not just the DOM overlays.
    await page.waitForFunction(()=>document.querySelector('#sessionStatus').textContent.includes('Autosaved'));
    await page.reload();
    await page.locator('#fileInput').setInputFiles({name:'rotated.pdf',mimeType:'application/pdf',buffer:pdf});
    await page.waitForFunction(()=>document.querySelectorAll('#reviewList .review-card').length===4);
    assert.deepEqual(await backup(),stored,'review coordinates preserved after reopening local PDF');
    for(const [index,angle] of angles.entries()){
      await page.locator('#reviewList .review-card').nth(index).click();
      await page.click('#fitPageButton');await settled(angle,'fit-page');
      assert.equal(await page.locator('#pageInput').inputValue(),String(index+1));
      await checkTextAlignment(page.locator('.review-highlight.is-active'),angle+'° reopened review');
    }
    await page.click('#openExportButton');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportHtmlButton')]);
    const report=path.join(reportDir,'report.html');
    await download.saveAs(report);
    await page.goto(pathToFileURL(report).href);
    await page.locator('.review-highlight').first().waitFor();
    for(const [index,angle] of angles.entries()){
      await page.locator('.review-card').nth(index).click();await settled(angle,'fit-width');
      assert.equal(await page.locator('#pageInput').inputValue(),String(index+1));
      await checkTextAlignment(page.locator('.review-highlight.active'),angle+'° in report');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log('PASS rotated text selection, highlights, zoom, saved coordinates, reopened PDF and exported HTML report (0/90/180/270)');
  }finally{
    await context.close();
    fs.rmSync(reportDir,{recursive:true,force:true});
  }
}

async function main() {
  fs.mkdirSync(artifacts, {recursive:true});
  // Exercise classic scrollbars too: a newly rendered tall page must not
  // briefly add a horizontal scrollbar when the vertical one first appears.
  const browser = await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});
  try {
    if(process.env.PDF_TOUCH_ONLY==='1'){
      await exerciseNativeTouch(browser,'dist/index.html','ja',393);
      await exerciseNativeTouch(browser,'dist/index.self-extract.html','en',320);
      return;
    }
    await require('./pdf-decoder-regression.browser.cjs').checkDecoders(browser);
    await exerciseRotatedReviews(browser);
    const cases = [];
    for (const language of ['ja', 'en']) {
      for (const [width, height] of [[1360,900], [PHONE_WIDTH + 1,568], [PHONE_WIDTH,568], [320,568], [393,252]]) cases.push({file:'dist/index.html', language, width, height});
    }
    // Also load the compressed and root download variants, without duplicating the full matrix.
    cases.push({file:'dist/index.self-extract.html', language:'en', width:360, height:640});
    cases.push({file:'pdf-review-notes.html', language:'ja', width:1360, height:900});
    for (const {file, language, width, height} of cases) {
      const context = await browser.newContext({viewport:{width,height}, locale:language, reducedMotion:'reduce', acceptDownloads:true});
      const page = await context.newPage();
      const errors = [], requests = [];
      const label = `${file} ${language} ${width}x${height}`;
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
      try {
        await page.goto(pathToFileURL(path.resolve(file)).href);
        await page.locator(HELP).waitFor();
        if (await page.locator('html').getAttribute('lang') !== language) await page.locator(LANGUAGE).click();
        assert.equal((await page.locator('[data-i18n="localBadge"]').textContent()).trim(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label + ': privacy wording');
        assert.equal(await page.locator('.app-footer').isVisible(), page.viewportSize().width > 820, label + ': informational footer breakpoint');
        const badge = page.locator('.local-badge');
        assert.equal(await badge.isVisible(), width > 820, label + ': preserve existing badge visibility');
        if (await badge.isVisible()) {
          const box = await badge.boundingBox(), text = await page.locator('[data-i18n="localBadge"]').boundingBox();
          assert.ok(box && text && box.x >= 0 && box.x + box.width <= width + 1 && text.x >= box.x && text.x + text.width <= box.x + box.width + 1, label + ': local-processing badge fits');
        }
        await checkShell(page, width, language, label, file.includes('self-extract')?'self-extract':'readable');
        await exerciseActions(page, width, height, label);
        assert.ok(await page.locator('.viewer-toolbar').evaluate(el=>el.scrollWidth<=el.clientWidth+1),label+': complete viewer toolbar');
        // The canvas may have painted the fixture before the text layer finishes.
        // Measure the scroll container after the renderer and browser layout commit.
        await page.locator('#pageLoading').waitFor({state:'hidden'});
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const fit = await page.locator('#pdfScroll').evaluate(el => ({
          width:el.clientWidth,content:el.scrollWidth,
          canvas:el.querySelector('canvas')?.clientWidth,
          host:el.querySelector('.pdf-page-host')?.clientWidth,
          loading:!el.querySelector('#pageLoading')?.hidden
        }));
        assert.ok(fit.content <= fit.width + 1,label + ': fit to width ' + JSON.stringify(fit));
        if (language === 'en') assert.match(await page.locator('#fileMeta').innerText(),/1 page$/);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');
        // Responsive changes must not leave the informational footer in a stale state.
        if (isPhone(width,height)) {
          await page.locator('#mobileReviewsTab').click();
          await page.waitForTimeout(180); // let the hidden viewer settle before crossing the breakpoint
        }
        await page.setViewportSize({width:PHONE_WIDTH + 1, height});
        await page.locator('#viewerPane').waitFor({state:'visible'});
        assert.equal(await page.locator('.app-footer').isVisible(), page.viewportSize().width > 820, label + ': wider resize');
        await page.setViewportSize({width:PHONE_WIDTH, height});
        assert.equal(await page.locator('.app-footer').isVisible(), false, label + ': phone resize');
        if (isPhone(width,height)) await page.locator('#mobilePdfTab').click();
        await page.setViewportSize({width,height});
        // Capture the actual viewport after resize, not a stitched full-page image of fixed controls.
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await checkActions(page, width, height, label);
        if (file === 'dist/index.html' && [1360,320].includes(width)) {
          // Rendering is debounced after crossing the mobile breakpoint. Verify the
          // visible 200 pt fixture is fitted, not the previously hidden 1 px pane.
          await page.waitForFunction(() => {
            const pane=document.querySelector('#pdfScroll'), host=document.querySelector('#pdfPageHost'), css=getComputedStyle(pane);
            const width=Math.min(200*3,pane.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight));
            return width>1 && document.querySelector('#pageLoading').hidden &&
              document.querySelector('#fitWidthButton').classList.contains('is-active') && Math.abs(host.clientWidth-width)<=1;
          });
          await page.screenshot({path:path.join(artifacts, `${language}-${width}.png`)});
        }

        await page.locator(HELP).click();
        const body = page.locator('#helpDialog .dialog-body');
        // The outer dialog remains clipped; only its internal body scrolls.
        await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
        assert.equal(await body.evaluate(el => getComputedStyle(el).overflowY), 'auto', label + ': Help scroll remains inside the dialog');
        assert.equal(await page.locator('#helpDialog').evaluate(el => getComputedStyle(el).overflowY), 'hidden', label + ': outer Help frame never shows the scrollbar');
        const finalItem = page.locator('#helpDialog .build-details > summary');
        const end = await finalItem.evaluate(el => { const r = el.getBoundingClientRect(), b = el.closest('.dialog-body').getBoundingClientRect(), d = el.closest('dialog').getBoundingClientRect(); return {top:r.top,bottom:r.bottom,clipTop:Math.max(0,b.top,d.top),clipBottom:Math.min(innerHeight,b.bottom,d.bottom)}; });
        assert.ok(end.top >= end.clipTop - 1 && end.bottom <= end.clipBottom + 1, label + ': final Help guidance reachable ' + JSON.stringify(end));
        assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
        const header = await page.locator('#helpDialog .dialog-head, #helpDialog .dialog-header').boundingBox();
        assert.ok(header && header.y >= 0 && header.y + header.height <= height, label + ': Help header visible');
        const beforeScroll = await page.evaluate(() => scrollY);
        await page.mouse.move(2, Math.floor(height / 2));
        await page.mouse.wheel(0,400);
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': modal background locked');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape closes Help');
        await page.locator(HELP).click();
        await page.mouse.click(2, Math.floor(height / 2));
        assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop tap closes Help');
        await page.locator(HELP).click();
        await page.locator('#helpDialog').locator(CLOSE).first().click();
        assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Help reopens and closes');
        assert.deepEqual(errors, [], label + ': console errors');
        assert.deepEqual(requests, [], label + ': no external runtime requests');
        console.log('PASS ' + label);
      } catch (error) {
        await page.screenshot({path:path.join(artifacts,'failure.png')}).catch(() => {});
        throw new Error(label + ': ' + error.message, {cause:error});
      } finally { await context.close(); }
    }
    await exerciseNativeTouch(browser,'dist/index.html','ja',393);
    await exerciseNativeTouch(browser,'dist/index.self-extract.html','en',320);
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

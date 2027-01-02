'use strict';
// file:// test with an authored 3-page PDF: a red/blue JPEG 2000 scan, then
// identical horizontal/vertical unembedded HeiseiMin-W3 text. Test the actual
// exported document in a fresh offline context, not just the encoder's data.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');

async function checkPage(page,n,editor){
  await page.waitForFunction(({n})=>{
    const c=document.querySelector('#pdfCanvas');
    if(!c||c.width<20||c.height<20||+document.querySelector('#pageInput')?.value!==n)return false;
    const p=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
    if(n===1){
      const sample=x=>4*(Math.floor(c.height*.5)*c.width+Math.floor(c.width*x));
      const a=sample(.3),b=sample(.7);
      return p[a]>240&&p[a+1]<20&&p[a+2]<20&&p[b]<20&&p[b+1]<20&&p[b+2]>240;
    }
    let minX=c.width,minY=c.height,maxX=-1,maxY=-1,count=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const i=4*(y*c.width+x);
      if(p[i+3]>240&&p[i]<100&&p[i+1]<100&&p[i+2]<100){count++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    }
    return count>30&&(n===2?(maxX-minX)>2*(maxY-minY):(maxY-minY)>2*(maxX-minX));
  },{n},{timeout:12000});
  if(editor&&n!==1){
    await page.waitForFunction(()=>document.querySelector('#textLayer')?.textContent.replace(/\s+/g,'')==='日本語の手順書');
  }
}

async function checkDecoders(browser, html='dist/index.html'){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'review-image-'));
  const unexpected=[],failures=[];
  const options={offline:true,viewport:{width:1280,height:860},locale:'ja'};
  async function open(context,file){
    const page=await context.newPage();
    page.on('request',r=>{if(/^https?:/.test(r.url()))unexpected.push(r.url());});
    page.on('pageerror',e=>failures.push(String(e)));
    page.on('console',m=>{if(/Unable to decode|#getJsInstance:|CMap is unavailable/.test(m.text()))failures.push(m.text());});
    await page.goto(pathToFileURL(path.resolve(file)).href);
    return page;
  }
  try{
    const ctx=await browser.newContext(options);
    try{
      const page=await open(ctx,html);
      await page.locator('#fileInput').setInputFiles(path.resolve('tests/fixtures/jpx-and-japanese.pdf'));
      await checkPage(page,1,true);
      await page.locator('#areaReviewModeButton').click();
      const bounds=await page.locator('#areaLayer').boundingBox(),scroll=await page.locator('#pdfScroll').boundingBox();
      const x=Math.max(scroll.x,bounds.x)+55,y=Math.max(scroll.y,bounds.y)+55;
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+30,{steps:5});await page.mouse.up();
      await page.locator('#reviewComment').fill('画像と縦書きの確認');
      await page.locator('#addReviewButton').click();
      for(const n of [2,3]){await page.locator('#nextPageButton').click();await checkPage(page,n,true);}
      await page.locator('#openExportButton').click();
      assert.equal(await page.locator('#includePdf').isChecked(),true);
      const ready=page.waitForEvent('download');await page.locator('#exportHtmlButton').click();
      await (await ready).saveAs(path.join(dir,'report.html'));
    }finally{await ctx.close();}
    const viewer=await browser.newContext(options);
    try{
      const page=await open(viewer,path.join(dir,'report.html'));
      await checkPage(page,1,false);
      const terms=await page.locator('.report-licenses').textContent();
      assert.match(terms,/Universite catholique de Louvain/);assert.match(terms,/Copyright \(c\) 2024, Mozilla Foundation/);
      for(const n of [2,3]){await page.locator('#nextPage').click();await checkPage(page,n,false);}
    }finally{await viewer.close();}
    assert.deepEqual(unexpected,[]);assert.deepEqual(failures,[]);
    console.log('PASS file:// JPX red/blue pixels and Japanese horizontal/vertical ink in the editor and a freshly opened exported report; text layer and offline license checks');
  }finally{await fs.rm(dir,{recursive:true,force:true});}
}
module.exports={checkDecoders};
if(require.main===module)(async()=>{
  const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
  try{await checkDecoders(browser,process.argv[2]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

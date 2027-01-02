const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/index.template.html'),'utf8');
const helpers=source.slice(source.indexOf('function clampManualZoom('),source.indexOf('async function wrapSelfExtractingReportHtml'));
const ctx=vm.createContext({getComputedStyle:scroll=>scroll.padding});vm.runInContext(helpers,ctx);

test('fit uses the real content area for A0 and manual zoom preserves the receipt cap',()=>{
 const mobile={clientWidth:316,clientHeight:436,padding:{paddingLeft:'10px',paddingRight:'10px',paddingTop:'14px',paddingBottom:'14px'}};
 const desktop={clientWidth:839,clientHeight:540,padding:{paddingLeft:'14px',paddingRight:'14px',paddingTop:'14px',paddingBottom:'14px'}};
 const page=(width,height)=>({getViewport:()=>({width,height})});
 const a0=page(2384,3370),receipt=page(220,360);
 assert.equal(ctx.pdfViewerScale(a0,mobile,'fit-width',100),296/2384);
 assert.equal(ctx.pdfViewerScale(a0,mobile,'fit-page',100),408/3370);
 assert.equal(ctx.pdfViewerScale(a0,desktop,'fit-page',100),512/3370);
 assert.equal(ctx.pdfViewerScale(receipt,desktop,'fit-width',100),3);
 assert.equal(ctx.pdfViewerScale(receipt,desktop,'percent',325),3);
 assert.equal(ctx.pdfViewerScale(receipt,mobile,'percent',-12),.01);
 const tiny={...mobile,clientWidth:15,clientHeight:21};
 assert(ctx.pdfViewerScale(a0,tiny,'fit-page',100)>0);
 assert(ctx.pdfViewerScale(a0,tiny,'fit-page',100)<.01);
});

test('desktop selection coordinates cannot override the mobile bottom sheet',()=>{
 const at=source.indexOf('function positionSelectionToolbar('),end=source.indexOf('\n',at);
 assert(at>=0&&end>at);
 const values={},style={setProperty:(name,value)=>{values[name]=value}};
 const env={els:{selectionToolbar:{style,getBoundingClientRect:()=>({width:260,height:46})}},matchMedia:()=>({matches:false}),window:{innerWidth:844,innerHeight:390}};
 vm.runInNewContext(source.slice(at,end+1),env);
 env.positionSelectionToolbar({left:700,top:316,bottom:350});
 assert.deepEqual(values,{'--selection-left':'576px','--selection-top':'262px'});
 assert.deepEqual(Object.keys(style),['setProperty']);
 const mobile=source.match(/\.selection-toolbar\{left:8px;right:8px;([^}]+)}/);
 assert(mobile);assert.match(mobile[1],/bottom:calc\(69px \+ env\(safe-area-inset-bottom\)\)/);assert.match(mobile[1],/top:auto/);
});

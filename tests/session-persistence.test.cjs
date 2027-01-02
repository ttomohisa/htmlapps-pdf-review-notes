const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/index.template.html'), 'utf8');
function productionFunction(name) {
  const start = source.search(new RegExp(`(?:async )?function ${name}\\(`));
  assert.notEqual(start, -1, name);
  const body = source.indexOf('{', start);
  let depth = 1, end = body + 1;
  while (depth && end < source.length) {
    if (source[end] === '{') depth++;
    if (source[end] === '}') depth--;
    end++;
  }
  return source.slice(start, end);
}
function harness({ delayedOpen = false, confirmed = true } = {}) {
  const records = new Map();
  let resolveOpen, putTransactions = 0, rejectWrites = false;
  const listeners = new Map();
  const window = { addEventListener(type, fn) { listeners.set(type, fn); }, removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); } };
  const db = { transaction() { let writing=false; const tx = { objectStore() { return {
    get(id) {const request={};queueMicrotask(()=>{request.result=records.get(id);request.onsuccess?.();if(!writing)tx.oncomplete?.()});return request;},
    put(record) { writing=true;putTransactions++; const request = {}; queueMicrotask(() => {
      if (rejectWrites) { tx.error = new Error('storage unavailable'); tx.onabort?.(); return; }
      records.set(record.id, record); request.onsuccess?.(); tx.oncomplete?.();
    }); return request; },
    delete(id) { writing=true;const request = {}; queueMicrotask(() => { records.delete(id); request.onsuccess?.(); tx.oncomplete?.(); }); return request; }
  }; } }; return tx; } };
  const pendingOpen = delayedOpen ? new Promise(resolve => { resolveOpen = () => resolve(db); }) : Promise.resolve(db);
  const state = { generation: 1, file: { name: 'synthetic.pdf' }, sessionKey: 'synthetic-hash', lastSavedAt: '', autosaveTimer: 0, sessionPersistenceDisabled: false, reviewRevision: 0, savedReviewRevision: 0, saveRevision: 0, savedRevision: -1, reviews: [{ comment: 'synthetic note' }] };
  const context = vm.createContext({ state, records, window, setTimeout, clearTimeout, cancelReportExport() {}, openSessionExportDialog() {}, els: { exportDialog: { open: false }, includePdf: {}, includeAreaImages: {} }, SESSION_STORE: 'reviewSessions', openSessionDb: () => pendingOpen,
    buildSessionRecord: () => ({ id: state.sessionKey, savedAt: 'now', reviews: structuredClone(state.reviews) }),
    updateSessionStatus() { context.syncUnloadGuard?.(); }, hideSelectionToolbar() {}, clearTextSelection() {}, async disposeDocument() {}, renderReviewList() {}, syncFilterUI() {}, updateAreaModeUI() {},
    t: key => key, AppToast: { show() {}, hide() {} }, setStatus() {}, AppConfirm: { ask: async () => confirmed } });
  for (const name of ['updateStoredSession','pauseSessionWrites','idbPut', 'idbDelete', 'hasUnsavedReviews', 'warnBeforeLeaving', 'syncUnloadGuard', 'scheduleAutosave', 'flushPendingSession', 'persistSession', 'clearSavedSessionRecord', 'beginSourceChange']) vm.runInContext(productionFunction(name), context);
  return { context, state, records, listeners, resolveOpen, setRejectWrites: value => { rejectWrites = value; }, putTransactions: () => putTransactions };

}
test('deleting saved reviews keeps visible notes out of later autosave and page-close persistence', async () => {
  const h = harness();
  await h.context.persistSession();
  assert.equal(h.records.has(h.state.sessionKey), true);
  await h.context.clearSavedSessionRecord();
  assert.equal(h.records.has(h.state.sessionKey), false);
  h.context.scheduleAutosave();
  await new Promise(resolve => setTimeout(resolve, 300));
  await h.context.persistSession();
  assert.equal(h.records.has(h.state.sessionKey), false);
});
test('cancelling saved-review deletion retains ordinary persistence', async () => {
  const h = harness({ confirmed: false });
  await h.context.clearSavedSessionRecord();
  await h.context.persistSession();
  assert.equal(h.records.has(h.state.sessionKey), true);
});
test('a pending database open cannot write a deleted session after a new source begins', async () => {
  const h = harness({ delayedOpen: true });
  const write = h.context.persistSession();
  const deletion = h.context.clearSavedSessionRecord();
  await Promise.resolve();
  await h.context.beginSourceChange();
  h.state.sessionKey = 'new-source-hash';
  h.state.sessionPersistenceDisabled = false;
  h.resolveOpen();
  await Promise.all([write, deletion]);
  assert.equal(h.putTransactions(), 0);
  assert.equal(h.records.has('synthetic-hash'), false);
});
test('opening a new source resumes ordinary autosave after a saved-review deletion', async () => {
  const h = harness();
  await h.context.clearSavedSessionRecord();
  await h.context.beginSourceChange();
  h.state.file = { name: 'new.pdf' };
  h.state.sessionKey = 'new-source-hash';
  await h.context.persistSession();
  assert.equal(h.records.has('new-source-hash'), true);
});

test('committed review edits start saving immediately; UI changes never trigger an exit warning', async () => {
  const h = harness();
  h.context.scheduleAutosave();
  assert.equal(h.listeners.has('beforeunload'), false);
  h.state.reviews[0].comment = 'Latest committed review';
  h.context.scheduleAutosave(true);
  assert.equal(h.listeners.has('beforeunload'), true);
  const event = { prevented: false, preventDefault() { this.prevented = true; } };
  h.listeners.get('beforeunload')(event);
  assert.equal(event.prevented, true);
  await new Promise(setImmediate); // does not wait for a debounce
  assert.equal(h.putTransactions(), 1);
  assert.equal(h.records.get('synthetic-hash').reviews[0].comment, 'Latest committed review');
  assert.equal(h.listeners.has('beforeunload'), false);
});

test('two overlapping committed edits persist the most recent; repeated lifecycle flushes do not duplicate it', async () => {
  const h = harness({ delayedOpen: true });
  h.context.scheduleAutosave(true);
  h.state.reviews[0].comment = 'Second edit';
  h.context.scheduleAutosave(true);
  const sameRevision = [h.context.persistSession(), h.context.persistSession()];
  assert.equal(h.listeners.has('beforeunload'), true);
  h.resolveOpen();
  await Promise.all(sameRevision);
  assert.equal(h.records.get('synthetic-hash').reviews[0].comment, 'Second edit');
  assert.equal(h.putTransactions(), 2);
  assert.equal(h.listeners.has('beforeunload'), false);
});

test('failed autosave and unsaved deletion protect review changes until storage recovers', async () => {
  const h = harness();
  h.setRejectWrites(true);
  h.context.scheduleAutosave(true);
  await new Promise(setImmediate);
  assert.equal(h.state.sessionPersistenceError, true);
  assert.equal(h.listeners.has('beforeunload'), true);
  h.state.reviews.length = 0;
  h.context.scheduleAutosave(true);
  await new Promise(setImmediate);
  assert.equal(h.listeners.has('beforeunload'), true);
  h.setRejectWrites(false);
  await h.context.persistSession();
  assert.deepEqual(h.records.get('synthetic-hash').reviews, []);
  assert.equal(h.state.sessionPersistenceError, false);
  assert.equal(h.listeners.has('beforeunload'), false);
});

test('clearing storage never resurrects it, but visible unsaved reviews still warn', async () => {
  const h = harness({ delayedOpen: true });
  h.context.scheduleAutosave(true);
  const deletion = h.context.clearSavedSessionRecord();
  await Promise.resolve();
  h.resolveOpen();
  await deletion;
  h.state.reviews[0].comment = 'After clear';
  h.context.scheduleAutosave(true);
  await h.context.persistSession();
  assert.equal(h.putTransactions(), 0);
  assert.equal(h.records.has('synthetic-hash'), false);
  assert.equal(h.listeners.has('beforeunload'), true);
  await h.context.beginSourceChange();
  assert.equal(h.listeners.has('beforeunload'), false);
});
test('stale preferences, edits and explicit delete cannot overwrite another tab',async()=>{
 for(const operation of ['preferences','reviews','delete']){
  const h=harness();h.records.set(h.state.sessionKey,{id:h.state.sessionKey,reviews:[{comment:'other tab'}]});
  if(operation==='delete')await h.context.clearSavedSessionRecord();
  else{h.context.scheduleAutosave(operation==='reviews');await h.context.persistSession()}
  assert.deepEqual(h.records.get(h.state.sessionKey).reviews,[{comment:'other tab'}]);
  assert.equal(h.state.sessionWriteBlock,'sessionConflict');assert.equal(h.putTransactions(),0);
  h.context.scheduleAutosave(true);await h.context.persistSession();
  assert.equal(h.putTransactions(),0);assert.equal(h.listeners.has('beforeunload'),true);
 }
});
test('navigation writes stored notes rather than copying the visible review array',async()=>{
 const h=harness();const stored=[{comment:'the stored comments'}];
 h.state.storedReviewSnapshot=JSON.stringify(stored);h.records.set(h.state.sessionKey,{id:h.state.sessionKey,reviews:stored});
 h.context.scheduleAutosave(false);await h.context.persistSession();
 assert.deepEqual(h.records.get(h.state.sessionKey).reviews,stored);assert.equal(h.putTransactions(),1);
});
test('restore failure blocks every persistence path but keeps edits available',async()=>{
 const h=harness();vm.runInContext(productionFunction('restoreSavedSession'),h.context);
 h.context.idbGet=async()=>{throw Error('transient read failure')};h.records.set(h.state.sessionKey,{reviews:[{comment:'keep'}]});
 assert.equal(await h.context.restoreSavedSession(),false);assert.equal(h.state.sessionWriteBlock,'sessionReadBlocked');
 h.context.scheduleAutosave();h.context.scheduleAutosave(true);await h.context.persistSession();await h.context.clearSavedSessionRecord();
 assert.deepEqual(h.records.get(h.state.sessionKey).reviews,[{comment:'keep'}]);assert.equal(h.putTransactions(),0);
 assert.equal(h.state.reviews[0].comment,'synthetic note');assert.equal(h.listeners.has('beforeunload'),true);
});

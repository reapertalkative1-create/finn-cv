/* FINNIE — device-local drafts, no password, 24-hour expiration. */
(function () {
  'use strict';
  const KEY='finnie.cv.draft.local', OLD='finnie.cv.draft.v4', LEGACY='pu88.cv.draft.v1', TTL=24*60*60*1000;
  function storage(){return window.localStorage;}
  function read(){
    const store=storage(), raw=store.getItem(KEY);
    if(!raw)return null;
    let item;try{item=JSON.parse(raw);}catch(_){throw new Error('Bản nháp bị hỏng. Hãy xóa bản nháp.');}
    if(!item||item.version!==5||!Number.isFinite(item.expires)||!item.data||typeof item.data!=='object')throw new Error('Bản nháp không hợp lệ.');
    if(item.expires<=Date.now()){store.removeItem(KEY);return null;}
    return item;
  }
  function protectedOld(){
    const store=storage(),raw=store.getItem(OLD);if(!raw)return false;
    try{const item=JSON.parse(raw);if(Number.isFinite(item?.expires)&&item.expires<=Date.now()){store.removeItem(OLD);return false;}}catch(_){}
    return true;
  }
  function status(){try{const item=read();return {available:true,exists:!!item,legacy:!!storage().getItem(LEGACY),protectedOld:protectedOld(),expires:item?.expires};}catch(_){return {available:false,exists:false,legacy:false,protectedOld:false};}}
  async function save(data){
    if(!data||typeof data!=='object')throw new Error('Bản nháp không hợp lệ.');
    const store=storage();
    try{store.setItem(KEY,JSON.stringify({version:5,expires:Date.now()+TTL,data}));}catch(_){throw new Error('Không thể lưu bản nháp. Kiểm tra dung lượng hoặc quyền lưu trữ của trình duyệt.');}
    store.removeItem(OLD);store.removeItem(LEGACY);
  }
  async function restore(){const item=read();if(!item)throw new Error('Bản nháp không còn hoặc đã hết hạn.');return item.data;}
  function restoreLegacy(){const raw=JSON.parse(storage().getItem(LEGACY));if(!raw||raw.version!==1)throw new Error('Bản nháp cũ không hợp lệ.');return raw;}
  function clear(){const store=storage();store.removeItem(KEY);store.removeItem(OLD);store.removeItem(LEGACY);}
  window.FinnieDraft={status,save,restore,restoreLegacy,clear};
})();

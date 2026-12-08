/* FINNIE V4 — password-protected, device-local drafts. No plaintext fallback. */
(function () {
  'use strict';
  const KEY='finnie.cv.draft.v4', LEGACY='pu88.cv.draft.v1', TTL=24*60*60*1000;
  const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
  const b64=bytes=>{let result=''; for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(result);};
  const un64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
  const aad=expires=>enc.encode('FINNIE-V4:'+expires);
  function storage(){return window.localStorage;}
  function read(){
    const store=storage(), raw=store.getItem(KEY);
    if(!raw)return null;
    let item; try{item=JSON.parse(raw);}catch(_){throw new Error('Bản nháp bị hỏng. Hãy xóa bản nháp.');}
    if(!item || item.version!==4 || !Number.isFinite(item.expires))throw new Error('Bản nháp không hợp lệ.');
    if(item.expires<=Date.now()){store.removeItem(KEY);return null;}
    return item;
  }
  function status(){try{const item=read();return {available:true,exists:!!item,legacy:!!storage().getItem(LEGACY),expires:item?.expires};}catch(_){return {available:false,exists:false,legacy:false};}}
  function assertCrypto(){if(!window.crypto?.subtle)throw new Error('Mã hóa không khả dụng. Hãy mở bằng Chrome/Edge hoặc HTTPS/localhost. Không lưu dữ liệu dạng rõ.');}
  async function key(password,salt){assertCrypto();const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
  async function save(data,password){
    if(typeof password!=='string'||password.length<12)throw new Error('Mật khẩu cần ít nhất 12 ký tự.');
    assertCrypto();const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),expires=Date.now()+TTL;
    const plain=enc.encode(JSON.stringify(data));
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(expires)},await key(password,salt),plain);
    storage().setItem(KEY,JSON.stringify({version:4,expires,salt:b64(salt),iv:b64(iv),cipher:b64(new Uint8Array(cipher))}));
    storage().removeItem(LEGACY);
  }
  async function restore(password){const item=read();if(!item)throw new Error('Bản nháp không còn hoặc đã hết hạn.');assertCrypto();try{const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(item.iv),additionalData:aad(item.expires)},await key(password,un64(item.salt)),un64(item.cipher));return JSON.parse(dec.decode(plain));}catch(_){throw new Error('Sai mật khẩu hoặc bản nháp đã bị thay đổi.');}}
  function restoreLegacy(){const raw=JSON.parse(storage().getItem(LEGACY));if(!raw||raw.version!==1)throw new Error('Bản nháp cũ không hợp lệ.');return raw;}
  function clear(){storage().removeItem(KEY);storage().removeItem(LEGACY);}
  window.FinnieDraft={status,save,restore,restoreLegacy,clear};
})();

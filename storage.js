/* IndexedDB keeps a local draft, including media, without uploading it. */
window.PortfolioStorage = (() => {
  const name = 'engineering-portfolio-draft-v1', key = 'content';
  function open() {
    return new Promise((resolve,reject) => {
      if (!window.indexedDB) { reject(new Error('Browser storage is unavailable.')); return; }
      const req = indexedDB.open(name,1);
      req.onupgradeneeded = () => req.result.createObjectStore('draft');
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
  }
  // Correct the specifically reported ordering error without changing any project fields or IDs.
  function correctProjectOrder(data) {
    const p=data?.projects;
    if(!Array.isArray(p)||p.length!==8||!p[5]||!p[6]||!p[7])return data;
    const meTitle=String(p[6].title??''),meOrg=String(p[6].organization??'');
    const ankleTitle=String(p[7].title??'');
    const isME350=/\blinkage\b/i.test(meTitle)&&/\b(?:autonomous|target|me\s*350)\b/i.test(meTitle+' '+meOrg)||/\bme\s*350\b/i.test(meTitle);
    const isAnkle=/\b(?:ankle|surgical)\b/i.test(ankleTitle)&&/\b(?:drill\w*|telescop\w*)\b/i.test(ankleTitle);
    if(!isME350||!isAnkle)return data;
    return {...data,projects:[...p.slice(0,5),p[7],p[5],p[6]]};
  }
  async function get() {
    const db = await open();
    return new Promise((resolve,reject) => {
      // Read and apply the narrowly matched reorder in one transaction so the
      // complete latest saved records are retained and no content is overwritten.
      const t=db.transaction('draft','readwrite'), store=t.objectStore('draft'), r=store.get(key);
      let original=null, data=null, read=false;
      r.onsuccess=()=>{
        read=true;original=r.result||null;data=correctProjectOrder(original);
        if(data!==original){try{store.put(data,key);}catch(err){data=original;console.warn('Project order could not be saved:',err.message);}}
      };
      r.onerror=()=>reject(r.error);
      t.oncomplete=()=>{db.close();resolve(data);};
      t.onabort=()=>{db.close();if(read){console.warn('Project order update canceled; keeping the stored draft.');resolve(original);}else reject(t.error||new Error('Draft read canceled.'));};
    });
  }
  async function write(data) {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const t=db.transaction('draft','readwrite');t.objectStore('draft').put(data,key);
      t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>{db.close();reject(t.error);};t.onabort=()=>{db.close();reject(t.error||new Error('Save canceled.'));};
    });
  }
  async function clear() {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const t=db.transaction('draft','readwrite');t.objectStore('draft').delete(key);
      t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>{db.close();reject(t.error);};
    });
  }
  return {get,write,clear};
})();

// Frozen saveAwards from b69cfbe. Keep independent of the production rule.
const pendingStickerIds=new Set();
const pendingStarIds=new Set();
function saveAwards(key,awards,minimum=0){
  try {
    const raw=localStorage.getItem(key);
    // A failed read must never overwrite an inaccessible album. Only
    // rebuild a successfully read but malformed value from this session.
    let stored=[];
    if(raw!==null){
      try {
        const parsed=JSON.parse(raw);
        if(Array.isArray(parsed))stored=parsed;
      } catch { /* invalid JSON has no usable prior awards */ }
    }
    const valid=key===levelKey
      ? activities.flatMap(item=>levelNames.map((_,i)=>starId(item,i)))
      : stickerIds;
    const prior=valid.filter(id=>stored.includes(id));
    // Another writer has confirmed more awards than this tab can read.
    // Leave the draw pending, including its original collision check.
    if(prior.length<minimum)return null;
    const merged=new Set([...awards,...prior]);
    if(key===storageKey){
      // Another tab may have saved the same picture while writes were blocked.
      // Replace each collision once, without displacing any existing picture.
      for(const id of pendingStickerIds){
        if(!prior.includes(id))continue;
        const missing=stickerIds.find(candidate=>!merged.has(candidate));
        if(missing===undefined)break;
        merged.add(missing);
      }
    }
    localStorage.setItem(key,JSON.stringify([...merged]));
    // Commit replacements only after a successful write, even on repeated retries.
    merged.forEach(id=>awards.add(id));
    if(key===storageKey)pendingStickerIds.clear();
    else pendingStarIds.clear();
    return true;
  } catch { return false; }
}

// One read/merge/write at a time across tabs. Collect draws before requesting
// the lock so several games finished in one turn cannot count a draw twice.
const awardWrites=new Set();

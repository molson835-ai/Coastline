(()=>{
'use strict';
const TAG='CoastlineStabilityV9';
const R=window.__coastlineRuntime||{};
R.stabilityTag=TAG;
R.contextLossCount=R.contextLossCount||0;
R.inputRemapping=false;

window.addEventListener('error',e=>{
  if(String(e.message||'').includes('Error creating WebGL context')){
    R.contextLossCount=(R.contextLossCount||0)+1;
    console.warn(TAG,'WebGL context unavailable; renderer cleanup was attempted before unload.',e.error||e.message);
  }
},true);
window.addEventListener('webglcontextlost',()=>{R.contextLossCount=(R.contextLossCount||0)+1},{capture:true});
window.__coastlineStabilitySnapshot=()=>({tag:TAG,contextLossCount:R.contextLossCount||0,inputRemapping:false});
})();

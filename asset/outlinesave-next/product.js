(() => {
 const root=document.querySelector('#os-next');
 if(!root)return;
 const media=[...root.querySelectorAll('video[data-osx-video]')];
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const ratios=new Map(), userPaused=new WeakSet();
 let current=null;
 function load(v){if(!v.getAttribute('src'))v.src=v.dataset.osxVideo;}
 function reconcile(){
  const visible=media.filter(v=>(ratios.get(v)||0)>=.45);
  visible.forEach(load);
  let next=(!document.hidden&&!motion.matches)?visible.sort((a,b)=>ratios.get(b)-ratios.get(a)).find(v=>!userPaused.has(v))||null:null;
  const previous=current; current=next;
  if(previous&&previous!==current&&!previous.paused)previous.pause();
  if(current&&current.paused){current.muted=true;current.play().catch(()=>{});}
 }
 for(const v of media){
  v.addEventListener('pause',()=>{if(v===current&&!document.hidden&&!motion.matches&&(ratios.get(v)||0)>=.45)userPaused.add(v);});
  v.addEventListener('play',()=>{userPaused.delete(v); const prev=current; current=v; if(prev&&prev!==v&&!prev.paused)prev.pause();});
 }
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(events=>{events.forEach(e=>{ratios.set(e.target,e.isIntersecting?e.intersectionRatio:0); if(e.isIntersecting)load(e.target);});reconcile();},{threshold:[0,.45,.65,.85,1]});
  media.forEach(v=>io.observe(v));
 }else media.forEach(load);
 document.addEventListener('visibilitychange',reconcile);
 motion.addEventListener?.('change',reconcile);
})();

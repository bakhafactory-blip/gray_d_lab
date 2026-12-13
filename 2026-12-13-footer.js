(()=>{'use strict';
  const footer=document.querySelector('footer.site-footer');
  if(!footer)return;
  const copyright=footer.querySelector('#copyrightText');
  if(copyright)copyright.textContent='© 2025–'+Math.max(2026,new Date().getFullYear())+' GRaY D. Lab. All rights reserved.';
  const video=footer.querySelector('video.footer-logo');
  if(!video)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function load(){
    if(reduced.matches)return;
    if(video.dataset.src){video.src=video.dataset.src;delete video.dataset.src;}
    video.play().catch(()=>{});
  }
  if(!reduced.matches){
    if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load();io.disconnect();}},{rootMargin:'150px'});io.observe(video);}
    else load();
  }
  reduced.addEventListener('change',event=>{if(event.matches)video.pause();else load();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();else if(video.currentSrc&&!reduced.matches)video.play().catch(()=>{});});
})();

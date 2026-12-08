/* 线上案例: one dot per case under the strip; the lit dot follows how far the strip has scrolled and moves as the strip scrolls. */
(()=>{
  const strip=document.querySelector('.examples-block .strip');if(!strip)return;
  const items=[...strip.children];
  const nav=document.createElement('div');nav.className='ex-dots';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','线上案例');
  const dots=items.map((it,i)=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`第 ${i+1} 个案例`);
    b.addEventListener('click',()=>strip.scrollTo({left:(strip.scrollWidth-strip.clientWidth)*i/(items.length-1),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
    nav.append(b);return b;
  });
  strip.after(nav);
  const sync=()=>{
    const max=strip.scrollWidth-strip.clientWidth,x=strip.scrollLeft;
    const k=max>0?Math.round(Math.min(x/max,1)*(items.length-1)):0;
    dots.forEach((d,i)=>d.toggleAttribute('aria-current',i===k));
  };
  strip.addEventListener('scroll',sync,{passive:true});
  new ResizeObserver(sync).observe(strip);sync();
})();

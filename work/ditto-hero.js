/* Hero halftone, from the Design Prephase page: a dot screen between the text and the cover with a slow wave that swells under the pointer. */
(()=>{
  const hero=document.querySelector('.dh');if(!hero)return;
  const cv=hero.querySelector('.dh-tone'),cx=cv.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:900px)');
  const GAP=9,RMAX=1.4;
  let W=0,H=0,pts=new Float32Array(0),raf=0;
  const ptr={x:-1e4,y:-1e4,tx:-1e4,ty:-1e4,on:0,ton:0};
  const fall=d=>d<.42?1-d/.42*.4:d<.78?.6*(1-(d-.42)/.36):0;
  function layout(){
    const r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cx.setTransform(dpr,0,0,dpr,0,0);
    /* centre the screen in the gap between the text column and the cover */
    const tx=hero.querySelector('.dh-text').getBoundingClientRect(),im=hero.querySelector('.dh-product').getBoundingClientRect();
    const ex=((tx.right+im.left)/2-r.left)/W,ey=(im.top+im.height/2-r.top)/H;
    const rx=Math.max(im.left-tx.right,80)*4/W,ry=(im.height/H)*1.1,list=[];
    for(let y=GAP/2;y<H;y+=GAP)for(let x=GAP/2;x<W;x+=GAP){
      const b=fall(Math.hypot((x-ex*W)/(rx*W),(y-ey*H)/(ry*H)));
      if(b>.02)list.push(x,y,b);
    }
    pts=new Float32Array(list);draw(0);
  }
  function draw(t){
    cx.clearRect(0,0,W,H);cx.fillStyle='rgba(31,37,40,.22)';cx.beginPath();
    const s=2*Math.PI;
    for(let i=0;i<pts.length;i+=3){
      const x=pts[i],y=pts[i+1],b=pts[i+2];
      const w=.5+.5*Math.sin(s*((x*.9+y*.5)/170-t/4200));
      const dx=x-ptr.x,dy=y-ptr.y,lift=ptr.on*1.7*Math.exp(-(dx*dx+dy*dy)/12800);
      const r=RMAX*b*(.4+.6*w)+lift*Math.max(b,.25);
      if(r<.3)continue;
      cx.moveTo(x+r,y);cx.arc(x,y,r,0,s);
    }
    cx.fill();
  }
  function frame(t){
    ptr.x+=(ptr.tx-ptr.x)*.12;ptr.y+=(ptr.ty-ptr.y)*.12;ptr.on+=(ptr.ton-ptr.on)*.06;
    draw(t);raf=requestAnimationFrame(frame);
  }
  function play(on){cancelAnimationFrame(raf);if(on&&!still.matches)raf=requestAnimationFrame(frame)}
  hero.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect();
    ptr.tx=e.clientX-r.left;ptr.ty=e.clientY-r.top;ptr.ton=1;
    if(ptr.x<-1e3){ptr.x=ptr.tx;ptr.y=ptr.ty}
  });
  hero.addEventListener('pointerleave',()=>{ptr.ton=0});
  new ResizeObserver(layout).observe(cv);
  new IntersectionObserver(([en])=>play(en.isIntersecting)).observe(hero);
  still.addEventListener('change',()=>play(true));
})();

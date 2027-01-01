(() => {
 let manifest={};try{manifest=JSON.parse(document.getElementById('launch-responsive-seed')?.textContent??'{}');}catch{}
 function optimize(image){if(!image||image.dataset.lazySrc)return;const source=new URL(image.getAttribute('src')??'',location.href).pathname,entries=manifest[source];if(!entries)return;const tiny=Number(image.getAttribute('width'))>0&&Number(image.getAttribute('width'))<=100;const variants=entries.filter(i=>tiny||i.width>=Math.min(480,entries.at(-1).width));image.srcset=variants.map(i=>i.src+' '+i.width+'w').join(', ');image.sizes=tiny?'48px':'(max-width:767px) calc(100vw - 36px), (max-width:1099px) 50vw, 500px';image.src=variants[0].src;}
 const load=image=>{if(!image.dataset.lazySrc)return;if(image.dataset.lazySrcset)image.srcset=image.dataset.lazySrcset;if(image.dataset.lazySizes)image.sizes=image.dataset.lazySizes;image.src=image.dataset.lazySrc;delete image.dataset.lazySrc;delete image.dataset.lazySrcset;delete image.dataset.lazySizes;};
 const observer='IntersectionObserver'in window?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){load(e.target);observer.unobserve(e.target);}},{rootMargin:'300px'}):null;
 function observe(root=document){for(const image of root.querySelectorAll?.('img[src]')??[])optimize(image);if(root.matches?.('img[src]'))optimize(root);for(const image of root.querySelectorAll?.('img[data-lazy-src]')??[]){if(observer)observer.observe(image);else load(image);}if(root.matches?.('img[data-lazy-src]')){if(observer)observer.observe(root);else load(root);}}
 observe();new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)observe(node);}).observe(document.body,{childList:true,subtree:true});
 window.AstrovaishImages={observe,load,optimize};
 // Warm the next devotional slide only after the critical first view has had time to load.
 if(location.pathname==='/')setTimeout(()=>{const next=document.querySelector('#home-hero-slides [data-hero-slide][hidden] img');if(next)load(next);},3500);
})();

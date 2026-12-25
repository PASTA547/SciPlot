// Offline palette extraction. The stored colors are sampled pixels, never cluster averages.
(() => {
  "use strict";
  const hex=n=>"#"+n.toString(16).padStart(6,"0").toUpperCase();
  const linear=Array.from({length:256},(_,i)=>i<11?i/3294.6:((i/255+.055)/1.055)**2.4);
  function oklab(color){
    const r=linear[color>>16],g=linear[color>>8&255],b=linear[color&255];
    const l=Math.cbrt(.412221*r+.536333*g+.051446*b);
    const m=Math.cbrt(.211903*r+.680700*g+.107397*b);
    const s=Math.cbrt(.088302*r+.281719*g+.629979*b);
    return [.210454*l+.793618*m-.004072*s,1.977998*l-2.428592*m+.450594*s,.025904*l+.782772*m-.808676*s];
  }
  function extract({data,width,height},limit,neutral=false,box=[0,0,1,1]){
    const [x0,y0,x1,y1]=box.map((v,i)=>(i<2?Math.floor:Math.ceil)(v*(i%2?height:width)));
    const bins=new Map(),counts=new Map();
    for(let y=y0;y<y1;y++){
      for(let i=(y*width+x0)*4;i<(y*width+x1)*4;i+=4){
        const r=data[i],g=data[i+1],b=data[i+2];
        if(data[i+3]<128 || (!neutral && Math.max(r,g,b)-Math.min(r,g,b)<15))continue;
        const value=(r<<16)+(g<<8)+b, key=value&0xf0f0f0;
        const n=(counts.get(value)||0)+1;
        counts.set(value,n);
        let bin=bins.get(key);
        if(!bin){bin={weight:0,peak:0,solid:false};bins.set(key,bin);}
        bin.weight++;
        // Single-pixel antialiasing fringes can look like extra legend entries.
        const above=i-width*4;
        if(!bin.solid&&i>(y*width+x0)*4&&y>y0&&
           data[i-4]===r&&data[i-3]===g&&data[i-2]===b&&
           data[above]===r&&data[above+1]===g&&data[above+2]===b)bin.solid=true;
        if(n>bin.peak){bin.peak=n;bin.value=value;}
      }
    }
    if(!bins.size&&!neutral)return extract({data,width,height},limit,true,box);
    // Prefer frequent colors, then reward perceptual separation from previous choices.
    const candidates=[...bins.values()].map(bin=>({...bin,lab:oklab(bin.value),distance:1}));
    const selected=[];
    function fringe(c,base){
      if(c.solid||!base.solid||base.weight<c.weight*3)return false;
      // A mix with the white page preserves the ratios of channel deficits.
      const v=[16,8,0].map(s=>255-((c.value>>s)&255));
      const u=[16,8,0].map(s=>255-((base.value>>s)&255));
      const ratio=Math.max(...v)/Math.max(...u);
      return ratio<1&&v.every((n,i)=>Math.abs(n-u[i]*ratio)<3);
    }
    while(selected.length<limit){
      let best,score=0;
      for(const c of candidates){
        if(c.distance<.045)continue;
        const rank=Math.sqrt(c.weight+c.peak)*Math.min(.32,c.distance);
        if(rank>score){score=rank;best=c;}
      }
      if(!best)break;
      selected.push(hex(best.value));
      const [l,a,b]=best.lab;
      for(const c of candidates){
        c.distance=fringe(c,best)?0:Math.min(c.distance,Math.hypot(c.lab[0]-l,c.lab[1]-a,c.lab[2]-b));
      }
    }
    return selected;
  }
  const valid=sets=>Array.isArray(sets)&&sets.every(colors=>Array.isArray(colors)&&colors.length>0&&colors.length<=12&&
    colors.every(c=>typeof c==="string"&&/^#[0-9A-F]{6}$/.test(c)));
  const same=(a,b)=>a.join()===b.join();
  if(typeof document==="undefined"){module.exports={extract,valid};return;}
  const {tr}=SciLanguage;
  function node(tag,cls,text){
    const n=document.createElement(tag);
    n.className=cls;
    if(text)n.textContent=text;
    if(tag==="button")n.type="button";
    return n;
  }
  const btn=(cls,label)=>node("button",cls,label);
  async function pixels(src){
    const url=new URL(src,document.baseURI);
    const image=new Image();
    if(url.protocol==="file:"){
      // Each generated script writes to its own element, so rapid navigation is safe.
      if(!url.pathname.endsWith(".png"))throw Error("No local sample");
      const png=await new Promise((resolve,reject)=>{
        const s=document.createElement("script");
        s.src=url.href+".palette.js";
        s.onload=()=>{resolve(s.dataset.png);s.remove();};
        s.onerror=()=>{reject(Error("Missing sample"));s.remove();};
        document.head.append(s);
      });
      image.src="data:image/png;base64,"+png;
    }else image.src=src;
    await image.decode();
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    const scale=Math.min(1,720/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return ctx.getImageData(0,0,canvas.width,canvas.height);
  }
  function swatches(colors){
    const root=node("div","pal-set"),strip=node("div","pal-strip"),line=node("div","pal-line");
    const feedback=node("span","pal-status",tr("点击色块复制","Click to copy"));
    feedback.setAttribute("role","status");
    const format=node("select","pal-format"),copy=btn("pal-copy",tr("复制全部","Copy all"));
    format.setAttribute("aria-label",tr("颜色格式","Color format"));
    format.append(new Option("HEX","hex"),new Option("RGB","rgb"));
    const code=c=>format.value==="hex"?c:"rgb("+c.slice(1).match(/../g).map(x=>parseInt(x,16)).join(", ")+")";
    async function send(text){
      try{
        await navigator.clipboard.writeText(text);
        feedback.textContent=tr("已复制","Copied");
      }catch{window.prompt(tr("请手动复制色值","Copy these values"),text);}
    }
    for(const c of colors){
      const chip=btn("pal-chip","");
      chip.style.backgroundColor=c;
      chip.title=c;chip.setAttribute("aria-label",tr("复制 ","Copy ")+c);
      chip.onfocus=chip.onmouseenter=()=>{feedback.textContent=code(c);};
      chip.onclick=()=>send(code(c));
      strip.append(chip);
    }
    copy.onclick=()=>send(colors.map(code).join(", "));
    format.onchange=()=>{
      feedback.textContent=code(colors[0]);
      [...strip.children].forEach((chip,i)=>{
        chip.title=code(colors[i]);chip.setAttribute("aria-label",tr("复制 ","Copy ")+chip.title);
      });
    };
    line.append(feedback,format,copy);root.append(strip,line);
    return root;
  }
  async function toggle(item,colors,save){
    const sets=item.palettes||[];
    const next=sets.some(set=>same(set,colors))?sets.filter(set=>!same(set,colors)):[colors,...sets];
    try{await save(item,{palettes:next});}catch(err){alert(err.message);}
  }
  function panel(stage,img,save){
    const root=node("div","pal-panel"),head=node("div","pal-line"),options=node("div","pal-line");
    const amount=node("select","pal-size"),star=btn("pal-star",""),output=node("div","pal-output");
    const pick=btn("pal-pick",tr("框选取色","Select area")),clear=btn("pal-clear",tr("全图","Full image"));
    const check=node("input",""),label=node("label","pal-neutral");
    check.type="checkbox";label.append(check,tr("含黑白灰","Grays"));
    amount.setAttribute("aria-label",tr("主色数量上限","Maximum colors"));
    for(let i=2;i<=12;i++)amount.add(new Option(tr(i+" 色",i+" colors"),String(i)));
    amount.value="6";
    head.append(node("strong","",tr("提取色系","Palette")),amount,star);
    options.append(pick,clear,label);root.append(head,output,options);
    const overlay=node("div","pal-overlay"),rect=node("div","pal-rect");
    overlay.hidden=true;overlay.append(rect);stage.append(overlay);
    let item,sample,area,start,saved,colors=[],generation=0;
    function draw(){
      clear.hidden=!area&&!saved;
      if(!sample)return;
      colors=saved||extract(sample,Number(amount.value),check.checked,area);
      output.replaceChildren(colors.length?swatches(colors):tr("区域内没有可用颜色","No colors in this area"));
      star.disabled=!colors.length;
      const liked=item.palettes?.some(set=>same(set,colors));
      star.textContent=liked?tr("★ 已收藏","★ Saved"):tr("☆ 收藏色系","☆ Save");
      star.setAttribute("aria-pressed",String(!!liked));
    }
    // The image uses object-fit:contain. Its bounding box already includes zoom and pan.
    function bounds(){
      const b=img.getBoundingClientRect(),s=overlay.getBoundingClientRect();
      const k=Math.min(b.width/img.naturalWidth,b.height/img.naturalHeight);
      const w=k*img.naturalWidth,h=k*img.naturalHeight;
      return {x:b.left+(b.width-w)/2,y:b.top+(b.height-h)/2,w,h,s};
    }
    function point(e){
      const {x,y,w,h}=bounds(),clamp=v=>Math.min(1,Math.max(0,v));
      return [clamp((e.clientX-x)/w),clamp((e.clientY-y)/h)];
    }
    function selection(e){
      const [u,v]=start,[a,b]=point(e),{x,y,w,h,s}=bounds();
      const l=Math.min(u,a),t=Math.min(v,b),dx=Math.abs(a-u),dy=Math.abs(b-v);
      Object.assign(rect.style,{left:x-s.left+l*w+"px",top:y-s.top+t*h+"px",width:dx*w+"px",height:dy*h+"px"});
      rect.hidden=false;
      return dx*w>=3&&dy*h>=3?[l,t,l+dx,t+dy]:null;
    }
    function selecting(on){
      start=null;overlay.hidden=!on;rect.hidden=true;
      pick.textContent=on?tr("取消框选","Cancel"):tr("框选取色","Select area");
      pick.setAttribute("aria-pressed",String(on));
    }
    overlay.onpointerdown=e=>{
      e.stopPropagation();
      if(!e.isPrimary||e.button!==0)return;
      overlay.setPointerCapture(e.pointerId);start=point(e);
    };
    overlay.onpointermove=e=>{if(start&&e.isPrimary)selection(e);};
    overlay.onpointercancel=()=>selecting(false);
    overlay.onpointerup=e=>{
      if(!start||!e.isPrimary)return;
      const box=selection(e);
      if(box){saved=null;area=box;selecting(false);draw();}
      else{rect.hidden=true;start=null;}
    };
    overlay.onwheel=e=>{e.stopPropagation();e.preventDefault();};
    pick.onclick=()=>selecting(overlay.hidden);
    clear.onclick=()=>{saved=null;area=undefined;selecting(false);draw();};
    amount.onchange=check.onchange=()=>{saved=null;draw();};
    star.onclick=async()=>{const current=item;await toggle(item,colors,save);if(current===item)draw();};
    async function load(next,preset){
      const token=++generation;
      item=next;saved=preset;if(saved)amount.value=String(Math.max(2,saved.length));sample=null;area=undefined;selecting(false);
      clear.hidden=true;star.disabled=pick.disabled=true;star.textContent=tr("☆ 收藏色系","☆ Save");
      star.setAttribute("aria-pressed","false");
      output.textContent=tr("正在提取…","Extracting…");
      try{
        const result=await pixels(item.src);
        if(token!==generation||!root.isConnected)return;
        sample=result;draw();
        await img.decode();
        if(token===generation)pick.disabled=false;
      }catch{
        if(token===generation&&!sample)output.textContent=tr("取色样本不可用，请重新建库或打开图片文件夹。","Sample unavailable. Rebuild the library or open an image folder.");
      }
    }
    return {root,load,cancel(){if(overlay.hidden)return false;selecting(false);return true;}};
  }
  function card(item,colors,save,open){
    const el=node("article","pal-card"),source=btn("pal-source",""),thumb=node("img",""),info=node("span","");
    thumb.src=item.a.querySelector("img").src;thumb.loading="lazy";thumb.alt="";
    info.append(node("strong","",item.pid+" · "+item.a.querySelector("strong").textContent),...(item.paperZh?[node("span","",item.paperZh)]:[]),node("span","",item.paper));
    source.title=tr("查看来源图","View source figure")+" · "+item.paper;
    source.append(thumb,info);source.onclick=()=>open(item,colors);
    const remove=btn("pal-remove","★");
    remove.title=tr("取消收藏色系","Remove palette");
    remove.setAttribute("aria-label",remove.title);
    remove.onclick=()=>toggle(item,colors,save);
    const head=node("div","pal-line");head.append(source,remove);
    el.append(swatches(colors),head);return el;
  }
  window.SciPalette={panel,card,valid};
})();

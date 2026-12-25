// Resolve the preference before the first paint, even for large file:// libraries.
(() => {
  "use strict";
  const key="sciplot.appearance.v1";
  const system=window.matchMedia("(prefers-color-scheme: dark)");
  const choices=[
    ["system","跟随系统","System","M4 4h16a2 2 0 0 1 2 2v10H2V6a2 2 0 0 1 2-2ZM12 16v4M8 20h8"],
    ["light","浅色","Light","M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"],
    ["dark","深色","Dark","M20.8 14.2A9 9 0 0 1 9.8 3.2a9 9 0 1 0 11 11Z"]
  ];
  let mode="system";
  const normalize=value=>choices.some(([id])=>id===value)?value:"system";
  try{mode=normalize(localStorage.getItem(key));}catch{}
  const tint=document.querySelector('meta[name="theme-color"]');
  const scheme=document.querySelector('meta[name="color-scheme"]');
  let caption="";
  let ready=false;
  function apply(){
    if(ready){
      document.documentElement.classList.add("theme-switching");
      requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove("theme-switching")));
    }
    document.documentElement.dataset.theme=mode==="system"?(system.matches?"dark":"light"):mode;
    const dark=document.documentElement.dataset.theme==="dark";
    window.desktop?.call("theme",mode);
    tint.content=dark?"#131417":"#f8f9fa";
    scheme.content=dark?"dark":"light";
    if(caption)document.title=caption;
  }
  apply();
  ready=true;
  system.addEventListener("change",apply);

  function syncFullscreen(){
    const active=!!document.fullscreenElement;
    for(const b of document.querySelectorAll(".sci-fullscreen")){
      const label=active?b.dataset.leave:b.dataset.enter;
      b.title=label;
      b.setAttribute("aria-label",label);
      b.setAttribute("aria-pressed",String(active));
    }
  }
  async function toggleFullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({navigationUI:"hide"});
    }catch{
      alert(window.SciLanguage.tr("此窗口未允许网页全屏，可尝试按 F11。","Fullscreen unavailable. Try F11."));
    }
  }
  function fullscreenButton(tr){
    const b=document.createElement("button");
    b.type="button";b.className="sci-fullscreen";
    b.hidden=!document.fullscreenEnabled;
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="enter" d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/><path class="leave" d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/></svg>';
    b.onclick=toggleFullscreen;
    b.localize=()=>{
      b.dataset.enter=tr("全屏","Full screen");
      b.dataset.leave=tr("退出全屏","Exit full screen");
      b.title=document.fullscreenElement?b.dataset.leave:b.dataset.enter;
      b.setAttribute("aria-label",b.title);
      b.setAttribute("aria-pressed",String(!!document.fullscreenElement));
    };
    b.localize();
    return b;
  }
  document.addEventListener("fullscreenchange",syncFullscreen);
  function mount(host,tr){
    const screenButton=fullscreenButton(tr);
    document.getElementById("reset").after(screenButton);
    const group=document.createElement("div");
    group.className="sci-appearance";
    group.setAttribute("role","group");
    for(const [id,,,path] of choices){
      const b=document.createElement("button");
      b.type="button";
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
      const shape=document.createElementNS(icon.namespaceURI,"path");
      icon.setAttribute("viewBox","0 0 24 24");
      icon.setAttribute("aria-hidden","true");
      shape.setAttribute("d",path);
      icon.append(shape);
      b.append(icon,document.createElement("span"));
      b.onclick=()=>{
        mode=id;
        try{localStorage.setItem(key,mode);}catch{}
        paint();
      };
      group.append(b);
    }
    function paint(){
      apply();
      screenButton.localize();
      group.setAttribute("aria-label",tr("界面外观","Appearance"));
      choices.forEach(([id,zh,en],i)=>{
        const b=group.children[i];
        b.title=tr(zh,en);
        b.lastChild.textContent=b.title;
        b.setAttribute("aria-label",b.title);
        b.setAttribute("aria-pressed",String(mode===id));
      });
    }
    window.addEventListener("storage",event=>{
      if(event.key===key||event.key===null){mode=normalize(event.newValue);paint();}
    });
    host.append(group);
    paint();
    return paint;
  }
  window.SciTheme={mount,fullscreenButton,setTitle(value){caption=value;apply();}};
})();

(() => {
  "use strict";
  const {tr,term,english,canonical}=SciLanguage;
  // Source identifiers are kept for full-text search, not offered as visual tags.
  const isLabel=t=>! /^(?:P\d+|第\s*\d+\s*章)$/i.test(t.trim());
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if(text != null) node.textContent = text;
    return node;
  }
  function button(label,cls) {
    const b = el("button",cls,label);
    b.type="button";
    return b;
  }
  function picker(host, label, initial, mode, onChange, display=term) {
    const root = el("details","shelf-picker");
    const head = el("summary","shelf-summary");
    const panel = el("div","shelf-panel");
    const toolbar = el("div","shelf-tools");
    const single = button("",""), multi = button("",""), clear = button("","shelf-clear");
    const search = el("input","shelf-search");
    search.type="search";
    const list = el("div","shelf-choices");
    const done = button("","shelf-done");
    toolbar.append(single,multi,clear);
    panel.append(toolbar,search,list,done); root.append(head,panel); host.append(root);
    let selected = new Set(initial), one = mode==="one", counts = new Map();
    const name="shelf-"+label;
    function draw() {

      const kind=label==="图型"?"chart types":label==="主题"?"topics":"tags";
      search.placeholder=tr("搜索"+label,"Search "+kind);
      search.setAttribute("aria-label",search.placeholder);
      single.textContent=tr("单选","Single");
      multi.textContent=tr("多选","Multiple");
      clear.textContent=tr("清空","Clear");
      done.textContent=tr("完成","Done");
      const values=[...selected].map(display);
      const summary=values.length===0?tr("全部"+label,"All "+kind):values.length===1?values[0]:tr(label+" · 已选 "+values.length,values.length+" "+kind);
      head.textContent=summary; head.title=values.join(tr("、",", "))||summary;
      head.setAttribute("aria-label",tr(label+"筛选，","Filter "+kind+", ")+summary);
      root.classList.toggle("has-choice",!!values.length);
      single.setAttribute("aria-pressed",String(one)); multi.setAttribute("aria-pressed",String(!one));
      const query=search.value.trim().toLowerCase();
      const options=[...counts.keys()].filter(t=>(display(t)+(display===term?" "+t+" "+english(t):"")).toLowerCase().includes(query));
      list.replaceChildren();
      for(const t of options) {
        const line=el("label",""), field=el("input","");
        field.type=one?"radio":"checkbox"; field.name=name; field.checked=selected.has(t);
        field.setAttribute("aria-label",display(t));
        line.append(field,el("span","",display(t)),el("small","",counts.get(t)));
        field.onchange=()=>{
          if(one)selected.clear();
          if(field.checked)selected.add(t); else selected.delete(t);
          update();
          if(one)close(); else list.querySelectorAll("input")[options.indexOf(t)]?.focus({preventScroll:true});
        };
        list.append(line);
      }
      if(!options.length)list.append(el("span","shelf-empty",tr("无匹配项","No matches")));
    }
    function update(){draw();onChange();}
    function close(){root.open=false;head.focus({preventScroll:true});}
    function setMode(next){
      one=next;
      if(one && selected.size>1)selected=new Set([[...selected][0]]);
      update();
    }
    single.onclick=()=>setMode(true);multi.onclick=()=>setMode(false);
    clear.onclick=()=>{selected.clear();search.value="";update();};
    done.onclick=close;
    search.oninput=draw;
    root.ontoggle=()=>{
      if(!root.open)return;
      search.value="";draw();
      panel.style.left="0px";
      const box=panel.getBoundingClientRect();
      panel.style.left=Math.min(0,document.documentElement.clientWidth-box.right-12)+"px";
    };
    root.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();close();}};
    document.addEventListener("click",e=>{if(root.open&&!root.contains(e.target))root.open=false;});
    return {
      draw,
      snapshot:()=>({ids:[...selected],one}),
      restore(state){selected=new Set(state.ids);one=state.one;draw();},
      choose(id){selected=new Set([id]);draw();},
      populate(arrays,prune=false){
        const tally=new Map();
        arrays.forEach(tags=>new Set(tags).forEach(t=>tally.set(t,(tally.get(t)||0)+1)));
        counts=new Map([...tally].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"zh-CN")));
        for(const t of selected)if(!counts.has(t)){if(prune)selected.delete(t);else counts.set(t,0);}
        draw();
      },
      matches:tags=>!selected.size||tags.some(t=>selected.has(t)),
      values:()=>[...selected], mode:()=>one?"one":"many",
      reset(){selected.clear();search.value="";root.open=false;draw();}
    };
  }
  function favorites(host,onChange) {
    const root=el("details","shelf-picker pal-menu"),head=el("summary","shelf-summary");
    const list=el("div","shelf-panel"),modes=["all","papers","figures","palettes"];
    let mode="all",counts=[0,0,0,0];
    const options=modes.map(m=>{
      const entry=button("","");
      entry.dataset.mode=m;
      entry.onclick=()=>{mode=m;root.open=false;paint();head.focus({preventScroll:true});onChange();};
      list.append(entry);
      return entry;
    });
    root.append(head,list);host.append(root);
    function paint(){
      const names=[tr("全部图片","All figures"),tr("文献","Papers"),tr("图片","Figures"),tr("色系","Palettes")];
      const i=modes.indexOf(mode);
      head.textContent=i?"★ "+tr("收藏 · ","Saved · ")+names[i]+" "+counts[i]:"☆ "+tr("收藏","Favorites")+" · "+counts.reduce((n,c)=>n+c,0);
      root.classList.toggle("has-choice",!!i);
      options.forEach((entry,k)=>{
        entry.textContent=names[k]+(k?" · "+counts[k]:"");
        entry.setAttribute("aria-pressed",String(i===k));
      });
    }
    root.ontoggle=()=>{
      if(!root.open)return;
      list.style.left="0px";
      const box=list.getBoundingClientRect();
      list.style.left=Math.min(0,document.documentElement.clientWidth-box.right-10)+"px";
    };
    root.onkeydown=e=>{if(e.key==="Escape"){root.open=false;head.focus();}};
    document.addEventListener("click",e=>{if(!root.contains(e.target))root.open=false;});
    paint();
    return {mode:()=>mode,reset(value="all"){mode=value;root.open=false;paint();},
      setCounts(items,papers){counts=[0,papers,items.filter(it=>it.favorite).length,items.reduce((n,it)=>n+it.palettes.length,0)];paint();}};
  }
  function editPaperReason(paper,save){
    const title=tr("收藏理由","Why you saved this paper");
    const dialog=el("dialog","shelf-edit paper-reason-dialog"), form=el("form","");
    dialog.setAttribute("aria-label",title);
    const source=el("div","shelf-caption",paper.section.id+" · "+(paper.chinese||paper.source));
    const input=el("textarea","paper-reason-input");
    input.setAttribute("aria-label",title);
    input.placeholder=tr("例如，地图的蓝橙配色、分图布局。之后可以搜索这些关键词。",
      "Try “blue and orange maps” or “panel layout”. You can search for these words later.");
    input.value=paper.reason;
    const cancel=button(tr("取消","Cancel"),""), submit=button(tr("保存理由","Save reason"),"shelf-done");
    submit.type="submit";
    const error=el("div","shelf-error");
    error.setAttribute("role","alert");
    const actions=el("div","shelf-tools");
    actions.append(cancel,submit);
    form.append(el("h2","",title),source,input,error,actions);
    dialog.append(form);
    cancel.onclick=()=>dialog.close();
    input.onkeydown=e=>{
      if(!e.isComposing && e.key==="Enter" && (e.ctrlKey||e.metaKey)){
        e.preventDefault();form.requestSubmit();
      }
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled)return;
      submit.disabled=true;
      try{await save(input.value.trim());dialog.close();}
      catch(err){error.textContent=err.message;submit.disabled=false;}
    };
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();input.focus();
  }
  function edit(item,suggestions,save) {
    if(document.querySelector("dialog.shelf-edit"))return;
    const dialog=el("dialog","shelf-edit");
    dialog.setAttribute("aria-label",tr("编辑标签","Edit tags"));
    const form=el("form",""), current=el("div","shelf-current"), controls=el("div","shelf-tools");
    const input=el("input","shelf-input"), options=el("datalist",""),add=button(tr("添加","Add"),"shelf-add");
    input.placeholder=tr("输入新标签，按回车添加","Type a tag and press Enter");input.setAttribute("aria-label",tr("新标签","New tag"));
    input.autocomplete="off"; options.id="shelf-suggestions";input.setAttribute("list",options.id);
    const error=el("div","shelf-error");error.setAttribute("role","alert");
    const cancel=button(tr("取消","Cancel"),""), submit=button(tr("保存标签","Save tags"),"shelf-done");
    submit.type="submit";
    const footer=el("div","shelf-tools");footer.append(cancel,submit);
    const source=item.tags.filter(t=>!isLabel(t));
    let draft=item.tags.filter(isLabel);
    function paint(){
      current.replaceChildren();
      for(const t of draft) {
        const chip=el("span","shelf-tag"),rename=button(term(t),""),remove=button("×","");
        rename.title=tr("修改标签","Rename tag");remove.setAttribute("aria-label",tr("移除 ","Remove ")+term(t));
        remove.onclick=()=>{draft=draft.filter(x=>x!==t);paint();};
        rename.onclick=()=>{
          if(input.value.trim())append();
          draft=draft.filter(x=>x!==t);input.value=term(t);paint();input.select();
        };
        chip.append(rename,remove);current.append(chip);
      }
      if(!draft.length)current.append(el("span","shelf-empty",tr("暂无标签","No tags yet")));
      options.replaceChildren(...[...new Set(suggestions)].filter(t=>isLabel(t)&&!draft.includes(t)).sort((a,b)=>a.localeCompare(b,"zh-CN")).map(t=>new Option(term(t),term(t))));
    }
    function append(){
      const tags=input.value.split(/[,，、;\n；]+/).map(v=>canonical(v.trim())).filter(Boolean);
      draft=[...new Set([...draft,...tags])];input.value="";paint();input.focus();
    }
    add.onclick=append;
    input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();append();}};
    controls.append(input,add);
    const style=el("input","shelf-input");
    style.value=term(item.style);style.setAttribute("list","shelf-types");
    const field=el("label","shelf-type",tr("图型","Chart type"));
    field.append(style);
    form.append(el("h2","",tr("编辑标签","Edit tags")),el("div","shelf-caption",item.title),field,current,controls,options,error,footer);
    dialog.append(form);document.body.append(dialog);
    cancel.onclick=()=>dialog.close();
    dialog.oncancel=e=>{if(submit.disabled)e.preventDefault();};
    dialog.onclose=()=>dialog.remove();
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled)return;
      append();submit.disabled=cancel.disabled=true;error.textContent="";
      try{await save({style:canonical(style.value.trim())||item.style,tags:[...new Set([...source,...draft])]});dialog.close();}
      catch(err){error.textContent=err.message;submit.disabled=cancel.disabled=false;}
    };
    paint();dialog.showModal();input.focus();
  }
  function actions(item,suggestions,save) {
    const row=el("div","shelf-actions");
    const editButton=button("",""), star=button("","shelf-star");
    function paint(){
      editButton.textContent=tr("编辑标签","Edit tags");
      star.setAttribute("aria-pressed",String(!!item.favorite));
      star.textContent=item.favorite?tr("★ 已收藏","★ Favorited"):tr("☆ 收藏","☆ Favorite");
      star.title=item.favorite?tr("取消收藏","Remove from favorites"):tr("加入收藏","Add to favorites");
    }
    editButton.onclick=()=>edit(item,suggestions(),save);
    star.onclick=async()=>{
      star.disabled=true;
      try{await save({favorite:!item.favorite});paint();}
      catch(err){window.alert(err.message);}
      finally{star.disabled=false;}
    };
    paint(); row.append(editButton,star);row.syncStar=paint;
    return row;
  }
  function open(items,first,{load,save,suggest,preset}) {
    if(document.querySelector(".shelf-view"))return;
    const view=el("dialog","shelf-view");
    view.setAttribute("aria-label",tr("图件预览","Figure preview"));
    const bar=el("div","shelf-bar"), pos=el("span","shelf-pos");
    const nav=el("div","shelf-tools shelf-nav"),end=el("div","shelf-tools shelf-end");
    const paper=el("h2","shelf-paper");
    const prev=button("←",""),next=button("→",""),close=button("×","shelf-close");
    for(const [b,t] of [[prev,tr("上一张","Previous")],[next,tr("下一张","Next")],[close,tr("关闭预览","Close preview")]]){
      b.setAttribute("aria-label",t);b.title=t;
    }
    close.autofocus=true;
    nav.append(prev,pos,next);
    if(!window.DesktopUI)end.append(SciTheme.fullscreenButton(tr));
    end.append(close);
    bar.append(nav,paper,end);
    const stage=el("div","shelf-stage"),img=el("img",""),side=el("aside","shelf-side");
    const figure=el("div","shelf-figure"),title=el("h2",""),journal=el("div","shelf-journal");
    const tools=el("div",""),tags=el("div","shelf-current");
    const note=el("textarea",""),status=el("span","shelf-caption"),write=button(tr("保存备注","Save notes"),"shelf-done");
    const line=el("div","shelf-tools"),info=el("details","shelf-info shelf-abstract");
    const link=el("a","shelf-link");
    figure.append(title,el("div","shelf-figure-caption"),journal);
    note.setAttribute("aria-label",tr("图件备注","Figure notes"));note.placeholder=tr("记录想借鉴的构图、配色或表达方式…","What would you reuse from this figure’s layout, colors or design?");note.rows=4;
    status.setAttribute("role","status");
    line.append(write,status);side.append(figure,tools,tags,el("strong","",tr("备注","Notes")),note,line,link,info);
    const left=button("","shelf-edge shelf-left"),right=button("","shelf-edge shelf-right");
    for(const [b,name] of [[left,tr("左侧切到上一张","Previous figure")],[right,tr("右侧切到下一张","Next figure")]]){
      b.setAttribute("aria-label",name);
      b.append(el("span","shelf-chevron"));
    }
    img.draggable=false;stage.append(img,left,right);
    const palette=SciPalette.panel(stage,img,save);
    tags.after(palette.root);
    view.append(bar,stage,side);document.body.append(view);view.showModal();window.SciPDF?.sync();
    let idx=items.indexOf(first),item,scale=1,dx=0,dy=0,start,busy=false,editing=false,ready=false,timer,writing;
    function zoom(f,x=0,y=0){
      const n=Math.max(1,Math.min(10,f)), ratio=n/scale;
      const bound=(v,size)=>Math.max(-size*(n-1)/2,Math.min(size*(n-1)/2,v));
      dx=bound(x+(dx-x)*ratio,stage.clientWidth);dy=bound(y+(dy-y)*ratio,stage.clientHeight);
      scale=n;
      img.style.transform="translate("+dx+"px,"+dy+"px) scale("+n+")";
      img.style.cursor=n===1?"zoom-in":"grab";
    }
    function at(e,n){
      const r=stage.getBoundingClientRect();
      zoom(n,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
    }
    let dragged=false;
    stage.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      dragged=false;
      start=[e.clientX,e.clientY,dx,dy];e.target.setPointerCapture(e.pointerId);
    };
    stage.onpointermove=e=>{
      if(!start||!e.isPrimary)return;
      if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>=5)dragged=true;
      if(scale===1||!dragged)return;
      dx=start[2]+e.clientX-start[0];dy=start[3]+e.clientY-start[1];zoom(scale);
    };
    stage.onpointerup=e=>{
      if(!e.isPrimary)return;
      if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>=5)dragged=true;
      if(start&&!dragged&&e.target===img)at(e,scale===1?2:1);
      start=null;
    };
    stage.onpointercancel=()=>{start=null;dragged=true;};
    left.onclick=e=>{if(!e.detail||!dragged)prev.click();};
    right.onclick=e=>{if(!e.detail||!dragged)next.click();};
    stage.onwheel=e=>{e.preventDefault();at(e,scale*(e.deltaY<0?1.25:.8));};
    // The full caption can extend well beyond the card's shortened title.
    function paintCaption(){
      const caption=figure.querySelector(".shelf-figure-caption");
      const label=item.label||"";
      const stripLabel=text=>{
        if(!label||!text.startsWith(label))return text;
        const rest=text.slice(label.length);
        return /^[\s|｜.:：—–-]/.test(rest)?rest.replace(/^[\s|｜.:：—–-]+/,""):text;
      };
      const zh=item.originalCaption?item.caption:item.figureTitleZh;
      const original=stripLabel(item.originalCaption||item.caption||"");
      const primary=zh?stripLabel(zh):original;
      const lead=primary.match(/^.{1,110}?(?:[。！？]|[.!?](?=\s|$)|$)/)?.[0]||"";
      title.textContent=[item.pid,label,lead!==label?lead:""].filter(Boolean).join(" · ");
      if(item.autoZh)title.append(el("span","shelf-machine","机译"));
      caption.textContent=primary.slice(lead.length).trim();
      if(zh&&original&&primary!==original){
        const source=el("span","shelf-original",original);
        source.lang="en";caption.append(source);
      }
      caption.hidden=!caption.textContent;
      journal.textContent="";
      if(item.journal){
        const [name,...parts]=item.journal.split(" · ");
        const suffix=parts[0]==="Preprint"?tr("预印本","Preprint"):parts.join(" · ");
        journal.textContent=name+(suffix?tr("（"+suffix+"）"," ("+suffix+")"):"");
      }
      journal.hidden=!journal.textContent;
    }
    function paintPaper(){
      paper.replaceChildren(el("span","shelf-paper-title",item.paper));
      if(SciLanguage.translations()&&item.paperZh&&item.paperZh!==item.paper){
        const translated=el("span","paper-title-zh",item.paperZh);
        translated.lang="zh-CN";paper.append(translated);
      }
      paper.scrollTop=0;
    }
    let abstractPaper;
    async function paintAbstract(entry){
      if(entry.pid&&entry.pid===abstractPaper)return;
      abstractPaper=entry.pid;
      // Replace the content node on each navigation so late PDF reads cannot
      // overwrite the abstract of a different paper.
      const body=el("p","",entry.abstract);
      const summary=el("summary","",tr("摘要","Abstract"));
      info.replaceChildren(summary,body);
      info.open=true;
      info.hidden=!entry.abstract&&!window.DesktopUI;
      if(info.hidden||entry.abstract)return;
      body.textContent=tr("正在读取摘要…","Loading abstract…");
      body.className="shelf-empty";
      try{
        // Skip PDFs the reader has already flipped past.
        await new Promise(resolve=>setTimeout(resolve,180));
        if(!body.isConnected||!view.open)return;
        const text=await DesktopUI.readAbstract(entry);
        if(text){
          summary.append(el("span","shelf-machine",tr("从 PDF 自动提取","Extracted from PDF")));
          body.textContent=text;body.className="";return;
        }
      }catch{}
      body.textContent=tr("暂无摘要，可在论文详情中补充。","No abstract available. You can add one in Paper details.");
    }
    function paintTags(){
      tags.replaceChildren(...item.tags.filter(isLabel).map(t=>el("span","shelf-badge",term(t))));
      tags.hidden=!tags.childElementCount;
    }
    async function commit(){
      clearTimeout(timer);
      if(writing)await writing;
      if(!ready||note.value===item.note)return;
      const text=note.value;
      status.textContent=tr("保存中…","Saving…");
      writing=save(item,{note:text});
      try{
        await writing;item.note=text;
        status.textContent=note.value===text?tr("已保存","Saved"):tr("未保存","Unsaved");
      }catch(err){status.textContent=tr("未保存 · ","Unsaved · ")+err.message;throw err;}
      finally{writing=null;}
    }
    write.onclick=()=>commit().catch(()=>{});
    note.oninput=()=>{
      status.textContent=tr("未保存","Unsaved");clearTimeout(timer);
      timer=setTimeout(write.onclick,700);
    };
    function sync(){
      prev.disabled=left.disabled=busy||editing||idx<=0;
      next.disabled=right.disabled=busy||editing||idx>=items.length-1;
      note.disabled=write.disabled=busy||!ready;
    }
    async function move(target){
      if(busy||editing)return;
      busy=true;sync();
      try{
        await commit();
        if(target===null){view.close();return;}
        if(!items[target])return;
        idx=target;item=items[idx];ready=false;
        img.alt=item.title;img.src=item.src;zoom(1);palette.load(item,item===first?preset:null);
        pos.textContent=(idx+1)+" / "+items.length;
        side.scrollTop=0;paintPaper();paintCaption();
        tools.replaceChildren();paintTags();status.textContent="";note.value="";
        link.hidden=true;
        const data=await load(item);
        Object.assign(item,data);
        ready=true;note.value=item.note||"";
        paintAbstract(item);link.hidden=!item.link;
        link.dataset.pid=item.pid||"";link.dataset.paper=item.paper||"";
        link.href=item.link||"";link.textContent=item.linkText||tr("完整详情 ↗","Full details ↗");
        window.DesktopUI?.bindFigure(view,item,link,commit);
        paintTags();
        tools.append(actions(item,suggest,async patch=>{
          editing=true;sync();
          try{await save(item,patch);paintTags();}
          finally{editing=false;sync();}
        }));
      }catch(err){status.textContent=err.message;}
      finally{busy=false;sync();}
    }
    prev.onclick=()=>move(idx-1);next.onclick=()=>move(idx+1);
    close.onclick=()=>move(null);
    view.oncancel=e=>{e.preventDefault();if(!palette.cancel())close.click();};
    view.onclick=e=>{if(e.target===view)close.click();};
    view.onkeydown=e=>{
      if(e.target.closest(".pdf-tabs")||e.target.matches("textarea,input,select")||e.ctrlKey||e.metaKey||e.altKey)return;
      switch(e.key){
        case "ArrowLeft":prev.click();break;
        case "ArrowRight":next.click();break;
        case "+":case "=":zoom(scale*1.4);break;
        case "-":zoom(scale/1.4);break;
        case "0":zoom(1);break;
        default:return;
      }
      e.preventDefault();
    };
    link.target="_blank";
    link.rel="noopener noreferrer";
    const flush=()=>commit().catch(()=>{});
    link.onclick=flush;
    window.addEventListener("pagehide",flush);
    view.onclose=()=>{window.removeEventListener("pagehide",flush);clearTimeout(timer);view.remove();window.SciPDF?.sync();};
    move(idx);
  }
  window.FigureShelf={picker,favorites,editPaperReason,actions,open,isLabel};
})();

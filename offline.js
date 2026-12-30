(() => {
  "use strict";
  const {tr,term,english,mount}=SciLanguage;
  const $=id=>document.getElementById(id);
  const key=$("library").dataset.recordKey || "sciplot.records.v1";
  const readRecords=()=>window.DesktopUI?structuredClone(DesktopUI.records):JSON.parse(localStorage.getItem(key)||"{}");
  const types=["流程图","柱状图","趋势曲线","散点图","热图","地图","多幅地图","箱线图","组合图","示意图","其他"];
  let records={}, all=[], sections=[], visible=[];
  try{records=readRecords();}
  catch{alert(tr("无法读取个人记录，请检查浏览器存储权限。","Cannot read records. Check browser storage permissions."));}
  const chart=FigureShelf.picker($("controls"),"图型",[],"many",()=>filter(true));
  const tags=FigureShelf.picker($("controls"),"标签",[],"many",()=>filter(true));
  const stars=FigureShelf.favorites($("controls"),()=>{
    for(const s of sections)if(s.isHidden)s.expand(showHiddenFigures());
    refreshScope();filter(true);
  });
  const topicKey=()=>"@topics:"+($("library").hasAttribute("data-demo")?"demo":
    sections[0]?.section.dataset.paperKey?.startsWith("folder:")?sections[0].section.dataset.paperKey.split("/")[0]:"pdf");
  const inFolder=s=>!window.DesktopFolders||DesktopFolders.contains(s.section.id);
  const showHiddenFigures=()=>stars.mode()==="figures"||stars.mode()==="papers";
  const inScope=s=>inFolder(s)&&(stars.mode()==="papers"?s.favorite:!s.isHidden||stars.mode()!=="all");
  function countFavorites(){
    const papers=sections.filter(inFolder);
    stars.setCounts(papers.flatMap(s=>s.items),papers.filter(s=>s.favorite).length);
  }
  const topics=PaperTopics.create($("topicControls"),()=>sections,
    value=>persist({...readRecords(),[topicKey()]:value}),filter,inScope);
  const labels=it=>it.tags.filter(t=>FigureShelf.isLabel(t)&&t!=="LCZ论文库");
  const suggest=()=>all.flatMap(it=>it.tags);
  function draw(it){
    it.footer.textContent=[...new Set([it.style,...labels(it)].map(term))].join(" · ");
    it.actions.syncStar();
  }
  // Hidden papers stay in the library and in backups. Favorites have their own scope.
  function refreshScope(){
    const available=[];
    for(const s of sections){
      const skip=!inScope(s);
      if(s.option){
        if(skip&&s.option.selected)$("paperFilter").value="";
        s.option.hidden=s.option.disabled=skip;
      }
      if(!skip)available.push(s);
      s.paintHide();
    }
    const items=available.flatMap(s=>s.items);
    chart.populate(items.map(it=>[it.style]));
    tags.populate(items.map(labels));
    topics.populate();
  }
  function update(){
    refreshScope();
    const choices=new Set([...types,...all.map(it=>it.style)].map(term));
    $("shelf-types").replaceChildren(...[...choices].map(t=>new Option(t,t)));
    countFavorites();
    filter(false);
  }
  function persist(next){
    if(window.DesktopUI){const saved=DesktopUI.persist(next);records=next;return saved;}
    try{localStorage.setItem(key,JSON.stringify(next));records=next;}
    catch{throw Error(tr("保存失败，请检查浏览器存储权限或剩余空间。","Save failed. Check browser storage permissions and free space."));}
  }
  async function save(it,patch){
    const latest=readRecords();
    await persist({...latest,[it.id]:{...latest[it.id],...patch}});
    Object.assign(it,patch);draw(it);
    if(patch.tags)update();
    else{
      countFavorites();
      if(stars.mode()!=="all"||$("query").value)filter(false);
    }
  }
  function applyRecords(){
    for(const it of all)Object.assign(it,records[it.id]);
    for(const s of sections){
      const saved=records[s.favoriteKey];
      s.favorite=saved?.favorite===true;
      s.reason=typeof saved?.reason==="string"?saved.reason:"";
      const hidden=records[s.visibilityKey]===true;
      if(hidden!==s.isHidden){
        s.isHidden=hidden;
        s.expand(!hidden||showHiddenFigures());
      }
    }
  }
  function setHidden(paper,hidden){
    try{
      const next=readRecords();
      if(hidden)next[paper.visibilityKey]=true;
      else delete next[paper.visibilityKey];
      persist(next);
    }catch(err){alert(err.message);return;}
    paper.isHidden=hidden;
    paper.expand(!hidden||showHiddenFigures());
    refreshScope();filter(false);
  }
  async function savePaper(paper,favorite,reason){
    // Keep the reason for a future re-save, without touching any figure records.
    const next=readRecords();
    if(favorite||reason)next[paper.favoriteKey]={favorite,reason};
    else delete next[paper.favoriteKey];
    await persist(next);
    paper.favorite=favorite;
    paper.reason=reason;
    paper.paintFavorite();
    countFavorites();
    if(stars.mode()==="papers")refreshScope();
    if(stars.mode()==="papers"||$("query").value)filter(false);
  }
  // Byline collections are entered from a paper. They are independent of figure tags.
  const byline=document.createElement("div"),back=document.createElement("button");
  const kind=document.createElement("span"),name=document.createElement("strong");
  byline.className="byline-view";byline.hidden=true;
  back.type="button";back.className="byline-back";
  byline.append(back,kind,name);
  document.querySelector("main").prepend(byline);
  let collection=null,previous=null;

  function identity(type,label){
    const key=label.normalize("NFKC").trim().toLowerCase().replace(/[’']/g,"").replace(/\s+/g," ");
    if(type==="author")return key.replace(/\./g,"");
    const value=key.split(" · ")[0].replace(/\s*&\s*/g," and ");
    if(/^proceedings of the national academy of sciences( of the united states of america)?$/.test(value))return "pnas";
    return value.replace(/^global environmental change\s*[-–]\s*human and policy dimensions$/,"global environmental change");
  }
  function showByline(paper){
    const {section}=paper;
    const {firstAuthor,corresponding,authors,journal}=section.dataset;
    const split=value=>(value||"").split(";").map(s=>s.trim()).filter(Boolean);
    const names=[...new Set([...split(firstAuthor),...split(corresponding)])];
    paper.authors=new Set([...names,...split(authors)].map(n=>identity("author",n)));
    paper.journal=identity("journal",journal||"");
    if(!names.length&&!journal)return;
    const header=section.querySelector("header h2").parentElement;
    let line=header.querySelector("small");
    if(!line){line=document.createElement("small");header.append(line);}
    function ref(type,label){
      const b=document.createElement("button");
      b.type="button";b.className="byline-link";b.dataset.kind=type;b.textContent=label;
      b.onclick=()=>browse(type,label,b);
      return b;
    }
    if(journal){
      // Preserve year, DOI and attribution links in the existing citation.
      const text=line.firstChild;
      const label=journal.split(" · ")[0];
      if(text?.nodeType===Node.TEXT_NODE&&text.data.startsWith(label)){
        text.deleteData(0,label.length);
        line.prepend(ref("journal",label));
      }else{
        if(line.textContent.trim())line.prepend(" · ");
        line.prepend(ref("journal",label));
      }
    }
    if(names.length){
      const group=document.createElement("span");group.className="paper-authors";
      names.forEach((n,i)=>{if(i)group.append(", ");group.append(ref("author",n));});
      line.prepend(group,line.textContent.trim()?" · ":"");
    }
  }
  function browse(type,label,source){
    if(!previous)previous={
      source,scroll:window.scrollY,offset:source.getBoundingClientRect().top,folder:window.DesktopFolders?.current(),
      query:$("query").value,paper:$("paperFilter").value,favorites:stars.mode(),
      chart:chart.snapshot(),tags:tags.snapshot(),topics:topics.snapshot(),
      folded:new Set(sections.filter(s=>s.grid.hidden))
    };
    collection={type,label,key:identity(type,label)};
    window.DesktopFolders?.select("",false);
    clearFilters();countFavorites();
    filter(true);
    back.focus({preventScroll:true});
  }
  back.onclick=()=>{
    const saved=previous;
    collection=previous=null;
    window.DesktopFolders?.select(saved.folder,false);
    $("query").value=saved.query;$("paperFilter").value=saved.paper;
    stars.reset(saved.favorites);chart.restore(saved.chart);tags.restore(saved.tags);topics.restore(saved.topics);
    for(const s of sections)s.expand(!saved.folded.has(s)&&(!s.isHidden||showHiddenFigures()));
    refreshScope();countFavorites();filter(false);
    if(saved.source.getClientRects().length){
      saved.source.focus({preventScroll:true});
      window.scrollBy(0,saved.source.getBoundingClientRect().top-saved.offset);
    }else window.scrollTo(0,saved.scroll);
  };
  function matchesByline(paper){
    if(!collection)return true;
    return collection.type==="author"?paper.authors.has(collection.key):paper.journal===collection.key;
  }
  function showCollection(){
    byline.hidden=!collection;
    if(!collection)return;
    back.textContent=tr("← 返回原列表","← Back to results");
    kind.textContent=collection.type==="author"?tr("作者合集","Author"):tr("期刊合集","Journal");
    name.textContent=collection.label;
  }
  function paintHeading(paper){
    const {section,originalTitle,heading,option}=paper;
    const en=section.dataset.titleEn?.trim()||originalTitle;
    const zh=section.dataset.titleZh?.trim()||(section.dataset.titleEn?originalTitle:"");
    const bilingual=SciLanguage.translations()&&zh&&zh!==en;
    // Keep one link covering both lines so the original PDF opens from either.
    paper.source=bilingual?en:tr(originalTitle,en);
    paper.chinese=bilingual?zh:"";
    heading.textContent=paper.chinese||paper.source;
    if(bilingual){
      const second=document.createElement("span");
      second.lang="en";second.className="paper-title-en";second.textContent=en;
      heading.append(second);
    }
    if(option)option.textContent=bilingual?section.id+" · "+zh:
      paper.source===originalTitle?paper.originalOption:section.id+" · "+en;
  }
  function loadLibrary(){
    collection=previous=null;
    all=[];sections=[];
    const options=new Map(Array.from($("paperFilter").options,o=>[o.value,o]));
    for(const section of $("library").querySelectorAll("section")){
      const items=[],grid=section.querySelector(".grid"),count=section.querySelector("header span");
      const toggle=document.createElement("button"),triangle=document.createElement("i");
      grid.id="figures-"+section.id;
      toggle.className="paper-toggle";toggle.type="button";
      toggle.setAttribute("aria-controls",grid.id);
      triangle.setAttribute("aria-hidden","true");triangle.textContent="▼";
      const controls=document.createElement("div"),hide=document.createElement("button");
      controls.className="paper-controls";
      hide.type="button";hide.className="paper-hide";
      const paper={section,items,grid,expand,count,paintHide,paintFavorite,option:options.get(section.id),
        favoriteKey:"@paperFavorite:"+section.dataset.paperKey,favorite:false,reason:"",
        visibilityKey:"@hidden:"+section.dataset.paperKey,isHidden:false};
      const heading=section.querySelector("header h2");
      paper.heading=heading.querySelector("a")||heading;
      paper.originalTitle=paper.heading.textContent;
      paper.originalOption=paper.option?.textContent;
      function paintHide(){
        hide.textContent=paper.isHidden?tr("取消隐藏","Unhide"):tr("隐藏","Hide");
        hide.setAttribute("aria-label",hide.textContent+" "+section.id);
        hide.title=paper.isHidden?tr("恢复默认展示和检索","Restore to browsing and search"):
          tr("默认折叠并从普通搜索和筛选中跳过，收藏仍可查看","Collapse and skip in search and filters. Favorites stay available.");
        hide.setAttribute("aria-pressed",String(paper.isHidden));
      }
      const tools=document.createElement("div"),star=document.createElement("button"),reason=document.createElement("button");
      tools.className="paper-header-tools";
      star.type=reason.type="button";
      star.className="paper-star";reason.className="paper-reason";
      function paintFavorite(){
        const saved=paper.favorite;
        star.textContent=saved?tr("★ 已收藏","★ Saved"):tr("☆ 收藏文献","☆ Save paper");
        star.title=saved?tr("取消文献收藏，保留理由","Unsave paper and keep the reason"):tr("收藏整篇文献","Save this paper");
        star.setAttribute("aria-label",star.title+" · "+section.id);
        star.setAttribute("aria-pressed",String(saved));
        reason.hidden=!saved;
        if(!saved)return;
        reason.textContent=paper.reason||tr("添加收藏理由","Add a reason");
        reason.classList.toggle("has-reason",!!paper.reason);
        reason.title=tr("编辑收藏理由","Edit reason");
        reason.setAttribute("aria-label",reason.title+" · "+section.id+(paper.reason?" · "+paper.reason:""));
        if(!reason.isConnected)heading.parentElement.append(reason);
      }
      star.onclick=async()=>{
        star.disabled=true;
        try{await savePaper(paper,!paper.favorite,paper.reason);}
        catch(err){alert(err.message);}
        finally{star.disabled=false;}
      };
      reason.onclick=()=>FigureShelf.editPaperReason(paper,value=>savePaper(paper,true,value));
      hide.onclick=()=>setHidden(paper,!paper.isHidden);
      count.replaceWith(controls);tools.append(star,hide);controls.append(tools,toggle);toggle.append(count,triangle);
      function expand(open){
        grid.hidden=!open;toggle.setAttribute("aria-expanded",String(open));
        toggle.title=tr((open?"收起":"展开")+section.id+" 的图件",(open?"Collapse ":"Expand ")+section.id);
        toggle.setAttribute("aria-label",toggle.title);
      }
      toggle.onclick=()=>{expand(grid.hidden);filter(false);};
      for(const a of section.querySelectorAll("article")){
        const id=a.dataset.id,link=a.querySelector("a"),pdf=a.querySelector(".row a");
        const it={id,a,pid:section.id,style:a.dataset.style,src:link.href,link:pdf?.href||a.dataset.source,
          abstract:section.dataset.abstract?.trim()||"",
          footer:a.querySelector("footer"),tags:JSON.parse(a.dataset.tags),note:"",favorite:false,palettes:[]};
        const details=a.querySelector("details"),summary=a.querySelector("summary,.example-title");
        const originalTitle=a.dataset.titleEn||summary?.textContent||"";
        const originalCaption=details?[...details.childNodes].filter(n=>n!==summary).map(n=>n.textContent.trim()).filter(Boolean).join("\n"):originalTitle;
        const zhCaption=a.dataset.captionZh||"";
        const zhTitle=a.dataset.titleZh||zhCaption.match(/^[^。！？\n]+/)?.[0]||"";
        const label=a.querySelector("strong").textContent;
        it.label=label;
        const page=pdf?.href.match(/#page=(\d+)/)?.[1];
        const dims=link.title.match(/\d+ × \d+/)?.[0]||"";
        it.localize=()=>{
          const show=SciLanguage.translations();
          const translated=show&&!!zhCaption;
          const title=show&&zhTitle?zhTitle:originalTitle;
          if(summary)summary.textContent=title;
          it.paper=paper.source;it.paperZh=paper.chinese;
          it.journal=section.dataset.journal||"";
          it.title=[it.pid,label,title].filter(Boolean).join(" · ");
          it.originalTitle=title!==originalTitle?originalTitle:"";
          it.figureTitleZh=show?zhTitle:"";
          it.autoZh=translated&&a.dataset.autoZh==="1";
          it.caption=translated?zhCaption:originalCaption;
          it.originalCaption=translated&&zhCaption!==originalCaption?originalCaption:"";
          if(details&&(zhCaption||zhTitle)){
            const text=document.createElement("p");
            text.textContent=it.caption;
            text.lang=translated?"zh-CN":"en";
            details.replaceChildren(summary,text);
          }
          link.title=(tr("查看原图 ","View figure ")+dims).trim();
          if(a.dataset.source)it.linkText=tr("查看论文 ↗","View paper ↗");
          if(pdf&&page)it.linkText=pdf.textContent=tr("PDF 第 "+page+" 页 ↗","PDF p. "+page+" ↗");
          it.base=[it.paper,it.paperZh,it.abstract,section.querySelector("header small")?.textContent,it.title,it.caption,it.originalTitle,it.originalCaption,a.dataset.source||"",section.dataset.terms||""].join(" ").toLowerCase();
          draw(it);
        };
        it.actions=FigureShelf.actions(it,suggest,patch=>save(it,patch));
        a.append(it.actions);all.push(it);items.push(it);
        link.onclick=e=>{
          if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
          e.preventDefault();
          openFigure(it);
        };
      }
      showByline(paper);sections.push(paper);
    }
    applyRecords();
    topics.load(records[topicKey()]);
    localize();
  }
  // Keep the existing figure elements, edits and collapsed sections when changing order.
  function reorderPapers(){
    if(!window.DesktopFolders)return;
    const ranks=DesktopFolders.ranks();
    const rank=p=>ranks.get(p.section.id);
    if(sections.every((p,i)=>!i||rank(sections[i-1])<=rank(p)))return;
    sections.sort((a,b)=>rank(a)-rank(b));
    all=sections.flatMap(p=>p.items);
    const filter=$("paperFilter"),selected=filter.value;
    $("library").append(...sections.map(p=>p.section));
    filter.append(...sections.map(p=>p.option).filter(Boolean));
    filter.value=selected;
  }
  const paintTheme=SciTheme.mount($("tools"),tr);
  function localize(){
    paintTheme();
    window.SciPDF?.sync();
    window.DesktopUI?.localize();
    window.SciDemo?.localize();
    const title=window.SciDemo?tr("在线示例图库","Interactive demo"):tr("论文图件灵感库","Figure library");
    SciTheme.setTitle("SciPlot · "+title);
    $("subtitle").textContent=title;
    if($("buildGuide"))$("buildGuide").textContent=tr("从 PDF 建库","Build from PDFs");
    $("openFolder").textContent=tr("打开图片文件夹","Open image folder");
    $("openFolder").title=tr("本次浏览图片文件夹，刷新返回原图库","Browse a folder for this session. Reload to return.");
    $("backup").textContent=tr("导出个人记录","Export records");
    $("restore").textContent=tr("导入记录","Import records");
    $("paperFilter").setAttribute("aria-label",tr("文献","Paper"));
    $("paperFilter").options[0].textContent=tr("全部文献","All papers");
    $("reset").textContent=tr("重置","Reset");

    const toggle=$("translateText");
    toggle.disabled=!window.DesktopUI?.canTranslate()&&!$("library").querySelector("[data-title-zh],[data-title-en],[data-caption-zh]");
    toggle.title=toggle.disabled?"当前图库还没有可用译文":"同时显示论文中文标题、中文图名和图注，预览时可对照原文";
    for(const paper of sections){
      const {section,expand,grid}=paper;
      paintHeading(paper);expand(!grid.hidden);
      for(const b of section.querySelectorAll(".byline-link")){
        b.title=(b.dataset.kind==="author"?tr("查看作者合集","View papers by"):tr("查看期刊合集","View papers in"))+" · "+b.textContent;
      }}
    reorderPapers();
    all.forEach(it=>it.localize());
    topics.refresh();
    sections.forEach(s=>s.paintFavorite());
    update();
  }
  function openFigure(it,preset){
    FigureShelf.open(visible,it,{load:async()=>({}),save,suggest,preset});
  }
  function filter(jump){
    // The desktop shell mounts before its first asynchronous library snapshot.
    if(window.DesktopUI && !DesktopUI.hasSnapshot)return;
    const palettes=stars.mode()==="palettes",papers=stars.mode()==="papers",cards=[];
    $("library").hidden=palettes;
    $("paletteGrid").hidden=!palettes;
    $("query").placeholder=palettes?tr("搜索来源、标签或色值","Search sources, tags or colors"):tr("搜索题名、图注、标签或备注","Search titles, captions, tags or notes");
    if((window.DesktopUI||window.SciDemo)&&!palettes)$("query").placeholder=tr("搜索论文、摘要、图注、标签或备注","Search papers, abstracts, captions, tags or notes");
    if(papers)$("query").placeholder=tr("搜索收藏理由、论文、图注、标签或备注","Search reasons, papers, captions, tags or notes");
    $("query").setAttribute("aria-label",papers?tr("搜索收藏文献和理由","Search saved papers and reasons"):tr("搜索图件","Search figures"));
    const query=$("query").value.toLowerCase().trim().split(/\s+/),pid=$("paperFilter").value;
    let m=0,total=0;visible=[];
    const filtered=!!(window.DesktopFolders?.current()||collection||query[0]||pid||chart.values().length||tags.values().length||topics.active());
    for(const paper of sections){
      const {section,items,grid,count,topics:ids,searchTerms}=paper;
      if(!inFolder(paper)||!matchesByline(paper)||((filtered||papers)&&!inScope(paper))){
        section.hidden=true;
        continue;
      }
      const include=topics.matches(ids);
      const terms=searchTerms+(paper.favorite?" "+paper.reason.toLowerCase():"");
      let n=0;
      for(const it of items){
        const vocab=[it.style,...it.tags];
        const text=it.base+" "+terms+" "+[...vocab,...vocab.map(english),it.note].join(" ").toLowerCase();
        const eligible=include&&(!pid||it.pid===pid)&&chart.matches([it.style])&&tags.matches(it.tags);
        if(palettes){
          if(!eligible)continue;
          const sets=it.palettes.filter(set=>query.every(x=>text.includes(x)||set.join(" ").toLowerCase().includes(x)));
          if(sets.length)visible.push(it);
          for(const colors of sets)cards.push(SciPalette.card(it,colors,save,openFigure));
          continue;
        }
        it.a.hidden=!eligible||(stars.mode()==="figures"&&!it.favorite)||!query.every(x=>text.includes(x));
        if(!it.a.hidden){n++;total++;if(!grid.hidden)visible.push(it);}
      }
      if(palettes)continue;
      section.hidden=!n;
      count.textContent=tr(n+" 张",n+(n===1?" figure":" figures"));
      if(n)m++;
    }
    $("count").textContent=tr(total+" 张图　/　"+m+" 份文献",total+(total===1?" figure":" figures")+" / "+m+(m===1?" paper":" papers"));
    $("paletteGrid").replaceChildren(...cards);
    if(palettes){
      total=cards.length;
      $("count").textContent=tr(total+" 套色系　/　"+visible.length+" 张图",total+(total===1?" palette":" palettes")+" / "+visible.length+(visible.length===1?" figure":" figures"));
    }
    $("empty").textContent=palettes?tr("没有匹配的色系。重置筛选后，点开图片并选择「收藏色系」。","No matching palettes. Reset filters, open a figure and choose Save in Palette."):tr("没有匹配图片，试试重置筛选。","No matching figures. Try resetting the filters.");
    if(papers)$("empty").textContent=tr("没有匹配的收藏文献。可调整筛选，或在论文标题右侧点「☆ 收藏文献」。","No saved papers match. Adjust the filters or choose ☆ Save paper next to a title.");
    $("empty").hidden=total!==0||!!window.DesktopUI&&!$("welcome").hidden;
    showCollection();
    if(jump)window.scrollTo(0,0);
  }
  $("query").oninput=$("paperFilter").onchange=()=>filter(true);
  function clearFilters(){
    sections.forEach(s=>s.expand(!s.isHidden));
    $("query").value=$("paperFilter").value="";stars.reset();chart.reset();tags.reset();topics.reset();refreshScope();
  }
  function reset(){
    collection=previous=null;
    window.DesktopFolders?.select("",false);
    countFavorites();
    clearFilters();filter(true);
  }
  $("reset").onclick=reset;
  $("openFolder").onclick=()=>$("folder").click();
  $("folder").onchange=e=>{
    const files=Collection.fromFiles(e.target.files);
    e.target.value="";
    if(!files.length)return alert(tr("文件夹中没有支持的图片。","No supported images in this folder."));
    Collection.render(files);
    loadLibrary();reset();
  };
  $("backup").onclick=()=>{
    try{
      const latest=readRecords();
      const current=Object.fromEntries(all.filter(it=>Object.hasOwn(latest,it.id)).map(it=>[it.id,latest[it.id]]));
      const hiddenPapers=Object.fromEntries(sections.map(s=>[s.section.dataset.paperKey,latest[s.visibilityKey]===true]));
      const paperFavorites=Object.fromEntries(sections.filter(s=>Object.hasOwn(latest,s.favoriteKey))
        .map(s=>[s.section.dataset.paperKey,latest[s.favoriteKey]]));
      const backup={version:1,records:current,hiddenPapers,paperFavorites,topics:topics.exportState()};
      const a=document.createElement("a");a.download="SciPlot-records-"+new Date().toISOString().slice(0,10)+".json";
      if(window.DesktopUI)return DesktopUI.exportData(backup);
      a.href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }catch(err){alert(err.message);}
  };
  $("restore").onclick=()=>$("recordFile").click();
  $("recordFile").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value="";
    try{
      const input=JSON.parse((await file.text()).replace(/^\uFEFF/,""));
      if(input && Object.hasOwn(input,"paperFavorites")){
        const map=input.paperFavorites;
        if(!map||typeof map!=="object"||Array.isArray(map)||Object.values(map).some(r=>
          typeof r?.favorite!=="boolean"||typeof r.reason!=="string"))
          throw Error(tr("文献收藏格式错误","Invalid paper favorites"));
      }
      const data=window.DesktopUI?await DesktopUI.remap(input):input,next={...readRecords()};let changed=0;
      if(data?.version!==1||!data.records||typeof data.records!=="object"||Array.isArray(data.records))
        throw Error(tr("文件格式不匹配","Invalid backup format"));
      for(const it of all){
        if(!Object.hasOwn(data.records,it.id))continue;
        const r=data.records[it.id];
        if(!r||typeof r!=="object"||Array.isArray(r)||Object.keys(r).some(k=>!["note","favorite","tags","style","palettes"].includes(k))||
          ("palettes"in r&&!SciPalette.valid(r.palettes))||
          ("tags"in r&&(!Array.isArray(r.tags)||r.tags.some(t=>typeof t!=="string")))||
          ("style"in r&&typeof r.style!=="string")||("note"in r&&typeof r.note!=="string")||
          ("favorite"in r&&typeof r.favorite!=="boolean"))throw Error(tr("个人记录格式错误","Invalid record"));
        next[it.id]={...next[it.id],...r};changed++;
      }
      let paperChanges=0,visibilityChanges=0;
      for(const s of sections){
        const id=s.section.dataset.paperKey;
        if(!data.paperFavorites||!Object.hasOwn(data.paperFavorites,id))continue;
        const {favorite,reason}=data.paperFavorites[id];
        next[s.favoriteKey]={favorite,reason};
        paperChanges++;
      }
      if(Object.hasOwn(data,"hiddenPapers")){
        const map=data.hiddenPapers;
        if(!map||typeof map!=="object"||Array.isArray(map)||Object.values(map).some(v=>typeof v!=="boolean"))
          throw Error(tr("文献隐藏记录格式错误","Invalid paper visibility records"));
        for(const s of sections){
          const id=s.section.dataset.paperKey;
          if(!Object.hasOwn(map,id)||map[id]===(next[s.visibilityKey]===true))continue;
          if(map[id])next[s.visibilityKey]=true;
          else delete next[s.visibilityKey];
          visibilityChanges++;
        }
      }
      const hasTopics=Object.hasOwn(data,"topics");
      if(hasTopics)next[topicKey()]=PaperTopics.validate(data.topics);
      if(!changed&&!hasTopics&&!visibilityChanges&&!paperChanges)throw Error(tr("未找到匹配的记录，请先打开对应图库。","No matches. Open the corresponding library first."));
      let prompt=changed?tr("导入 "+changed+" 张图的记录？同名字段会被覆盖。","Import records for "+changed+" figure(s)? Matching fields will be overwritten."):tr("导入个人设置？","Import personal settings?");
      if(paperChanges)prompt+=tr("将更新 "+paperChanges+" 篇文献的收藏状态和理由。"," This updates favorites and reasons for "+paperChanges+" paper(s).");
      if(visibilityChanges)prompt+=tr("将更新 "+visibilityChanges+" 篇文献的隐藏状态。"," This changes visibility for "+visibilityChanges+" paper(s).");
      if(!confirm(prompt+(hasTopics?tr("当前图库的主题设置将被替换。"," This replaces the library’s topic settings."):"")))return;
      await persist(next);applyRecords();topics.load(next[topicKey()]);localize();
      window.DesktopUI?.restored(changed+paperChanges+visibilityChanges);
    }catch(err){alert(err.message);}
  };
  if(window.DesktopUI||window.SciDemo)window.gallery={
    reorder(){reorderPapers();filter(true);},
    folder(){
      collection=previous=null;
      $("paperFilter").value="";
      refreshScope();countFavorites();filter(true);
    },
    refresh(){
      const keep=$("paperFilter").value,scroll=window.scrollY;
      const collapsed=new Set(sections.filter(s=>s.grid.hidden).map(s=>s.section.id));
      const state=[chart.snapshot(),tags.snapshot(),topics.snapshot(),stars.mode()];
      const last=collection,old=previous;
      window.DesktopUI?.populate();records=readRecords();loadLibrary();
      if([...$("paperFilter").options].some(o=>o.value===keep))$("paperFilter").value=keep;
      stars.reset(state[3]);refreshScope();chart.restore(state[0]);tags.restore(state[1]);topics.restore(state[2]);
      for(const s of sections)s.expand(!collapsed.has(s.section.id)&&(!s.isHidden||showHiddenFigures()));
      collection=last;previous=old;
      filter(false);window.scrollTo(0,scroll);
    },
    jump(pid){reset();$('paperFilter').value=pid;sections.find(p=>p.section.id===pid)?.expand(true);filter(true)},
    view(id){const it=all.find(i=>i.id===id);if(!it)return; if(!visible.includes(it))this.jump(it.pid);openFigure(it)}
  };
  mount($("tools"),localize);
  if(!$("library").querySelector("section")&&!$("library").hasAttribute("data-record-key"))
    Collection.render(window.SciExamples,true);
  loadLibrary();
})();

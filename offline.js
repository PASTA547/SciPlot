(() => {
  "use strict";
  const {tr,term,english,mount}=SciLanguage;
  const $=id=>document.getElementById(id);
  const key=$("library").dataset.recordKey || "sciplot.records.v1";
  const readRecords=()=>JSON.parse(localStorage.getItem(key)||"{}");
  const types=["流程图","柱状图","趋势曲线","散点图","热图","地图","多幅地图","箱线图","组合图","示意图","其他"];
  let records={}, all=[], sections=[], visible=[];
  try{records=readRecords();}
  catch{alert(tr("无法读取个人记录，请检查浏览器存储权限。","Cannot read records. Check browser storage permissions."));}
  const chart=FigureShelf.picker($("controls"),"图型",[],"many",()=>filter(true));
  const tags=FigureShelf.picker($("controls"),"标签",[],"many",()=>filter(true));
  const stars=FigureShelf.favorites($("controls"),()=>filter(true));
  const topicKey=()=>"@topics:"+($("library").hasAttribute("data-demo")?"demo":
    sections[0]?.section.dataset.paperKey?.startsWith("folder:")?sections[0].section.dataset.paperKey.split("/")[0]:"pdf");
  const topics=PaperTopics.create($("topicControls"),()=>sections,
    value=>persist({...readRecords(),[topicKey()]:value}),filter);
  const labels=it=>it.tags.filter(t=>FigureShelf.isLabel(t)&&t!=="LCZ论文库");
  const suggest=()=>all.flatMap(it=>it.tags);
  function draw(it){
    it.footer.textContent=[...new Set([it.style,...labels(it)].map(term))].join(" · ");
    it.actions.syncStar();
  }
  function update(){
    chart.populate(all.map(it=>[it.style]));
    tags.populate(all.map(labels));
    const choices=new Set([...types,...all.map(it=>it.style)].map(term));
    $("shelf-types").replaceChildren(...[...choices].map(t=>new Option(t,t)));
    stars.setCounts(all);
    filter(false);
  }
  function persist(next){
    try{localStorage.setItem(key,JSON.stringify(next));records=next;}
    catch{throw Error(tr("保存失败，请检查浏览器存储权限或剩余空间。","Save failed. Check browser storage permissions and free space."));}
  }
  async function save(it,patch){
    const latest=readRecords();
    persist({...latest,[it.id]:{...latest[it.id],...patch}});
    Object.assign(it,patch);draw(it);
    if(patch.tags)update();
    else{
      stars.setCounts(all);
      if(stars.mode()!=="all"||$("query").value)filter(false);
    }
  }
  function applyRecords(){
    for(const it of all)Object.assign(it,records[it.id]);
  }
  function showAuthors(section){
    const first=section.dataset.firstAuthor?.trim();
    const contacts=[...new Set((section.dataset.corresponding||"").split(";").map(s=>s.trim()).filter(Boolean))];
    if(!first&&!contacts.length)return;
    const header=section.querySelector("header h2").parentElement;
    let line=header.querySelector("small");
    if(!line){line=document.createElement("small");header.append(line);}
    let group=line.querySelector(".paper-authors");
    if(!group){
      group=document.createElement("span");group.className="paper-authors";
      line.prepend(group,line.textContent.trim()?" · ":"");
    }
    group.textContent=[...new Set([first,...contacts].filter(Boolean))].join(", ");
  }
  function loadLibrary(){
    all=[];sections=[];
    for(const section of $("library").querySelectorAll("section")){
      const items=[],grid=section.querySelector(".grid"),count=section.querySelector("header span");
      const toggle=document.createElement("button"),triangle=document.createElement("i");
      grid.id="figures-"+section.id;
      toggle.className="paper-toggle";toggle.type="button";
      toggle.setAttribute("aria-controls",grid.id);
      triangle.setAttribute("aria-hidden","true");triangle.textContent="▼";
      count.replaceWith(toggle);toggle.append(count,triangle);
      function expand(open){
        grid.hidden=!open;toggle.setAttribute("aria-expanded",String(open));
        toggle.title=tr((open?"收起":"展开")+section.id+" 的图件",(open?"Collapse ":"Expand ")+section.id);
        toggle.setAttribute("aria-label",toggle.title);
      }
      toggle.onclick=()=>{expand(grid.hidden);filter(false);};
      for(const a of section.querySelectorAll("article")){
        const id=a.dataset.id,link=a.querySelector("a"),pdf=a.querySelector(".row a");
        const it={id,a,pid:section.id,style:a.dataset.style,src:link.href,link:pdf?.href||a.dataset.source,
          footer:a.querySelector("footer"),tags:JSON.parse(a.dataset.tags),note:"",favorite:false,palettes:[]};
        const details=a.querySelector("details");
        const caption=details?[...details.childNodes].slice(1).map(n=>n.textContent.trim()).filter(Boolean).join("\n"):"";
        const page=pdf?.href.match(/#page=(\d+)/)?.[1];
        const dims=link.title.match(/\d+ × \d+/)?.[0]||"";
        it.localize=()=>{
          a.localize?.();
          it.paper=section.querySelector("h2").textContent;
          it.title=[it.pid,a.querySelector("strong").textContent,a.querySelector("summary,.example-title")?.textContent].filter(Boolean).join(" · ");
          it.caption=caption || a.querySelector("summary,.example-title")?.textContent || "";
          link.title=(tr("查看原图 ","View figure ")+dims).trim();
          if(a.dataset.source)it.linkText=tr("查看论文 ↗","View paper ↗");
          if(pdf&&page)it.linkText=pdf.textContent=tr("PDF 第 "+page+" 页 ↗","PDF p. "+page+" ↗");
          it.base=[section.querySelector("h2").textContent,section.querySelector("header small")?.textContent,it.title,it.caption,a.dataset.source||""].join(" ").toLowerCase();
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
      sections.push({section,items,grid,expand,count});
    }
    applyRecords();
    topics.load(records[topicKey()]);
    localize();
  }
  const paintTheme=SciTheme.mount($("tools"),tr);
  function localize(){
    paintTheme();
    const title=tr("论文图件灵感库","Figure library");
    SciTheme.setTitle("SciPlot · "+title);
    $("subtitle").textContent=title;
    if($("buildGuide"))$("buildGuide").textContent=tr("从 PDF 建库","Build from PDFs");
    $("openFolder").textContent=tr("打开图片文件夹","Open image folder");
    $("openFolder").title=tr("本次浏览图片文件夹，刷新返回原图库","Browse a folder for this session. Reload to return.");
    $("backup").textContent=tr("导出个人记录","Export records");
    $("restore").textContent=tr("导入记录","Import records");
    if($("papersCSV"))$("papersCSV").textContent=tr("来源清单 ↓","Papers ↓");
    if($("figuresCSV"))$("figuresCSV").textContent=tr("图件清单 ↓","Figures ↓");
    $("query").placeholder=tr("搜索题名、图注、标签或备注","Search titles, captions, tags or notes");
    $("query").setAttribute("aria-label",tr("搜索图件","Search figures"));
    $("paperFilter").setAttribute("aria-label",tr("文献","Paper"));
    $("paperFilter").options[0].textContent=tr("全部文献","All papers");
    $("reset").textContent=tr("重置","Reset");

    for(const {section,expand,grid} of sections){section.localize?.();showAuthors(section);expand(!grid.hidden);}
    all.forEach(it=>it.localize());
    topics.refresh();
    update();
  }
  function openFigure(it,preset){
    FigureShelf.open(visible,it,{load:async()=>({}),save,suggest,preset});
  }
  function filter(jump){
    const palettes=stars.mode()==="palettes",cards=[];
    $("library").hidden=palettes;
    $("paletteGrid").hidden=!palettes;
    $("query").placeholder=palettes?tr("搜索来源、标签或色值","Search sources, tags or colors"):tr("搜索题名、图注、标签或备注","Search titles, captions, tags or notes");
    const query=$("query").value.toLowerCase().trim().split(/\s+/),pid=$("paperFilter").value;
    let m=0,total=0;visible=[];
    for(const {section,items,grid,count,topics:ids,searchTerms} of sections){
      const include=topics.matches(ids);
      let n=0;
      for(const it of items){
        const vocab=[it.style,...it.tags];
        const text=it.base+" "+searchTerms+" "+[...vocab,...vocab.map(english),it.note].join(" ").toLowerCase();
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
    $("empty").hidden=total!==0;
    if(jump)window.scrollTo(0,0);
  }
  $("query").oninput=$("paperFilter").onchange=()=>filter(true);
  function reset(){
    sections.forEach(s=>s.expand(true));
    $("query").value=$("paperFilter").value="";stars.reset();chart.reset();tags.reset();topics.reset();
    filter(true);
  }
  $("reset").onclick=reset;
  $("openFolder").onclick=()=>$("folder").click();
  $("folder").onchange=e=>{
    const files=Collection.fromFiles(e.target.files);
    e.target.value="";
    if(!files.length)return alert(tr("文件夹中没有支持的图片。","No supported images in this folder."));
    Collection.render(files);
    if($("papersCSV"))$("papersCSV").hidden=$("figuresCSV").hidden=true;
    loadLibrary();reset();
  };
  $("backup").onclick=()=>{
    try{
      const latest=readRecords();
      const current=Object.fromEntries(all.filter(it=>Object.hasOwn(latest,it.id)).map(it=>[it.id,latest[it.id]]));
      const a=document.createElement("a");a.download="SciPlot-records-"+new Date().toISOString().slice(0,10)+".json";
      a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,records:current,topics:topics.exportState()},null,2)],{type:"application/json"}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }catch(err){alert(err.message);}
  };
  $("restore").onclick=()=>$("recordFile").click();
  $("recordFile").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value="";
    try{
      const data=JSON.parse(await file.text()),next={...readRecords()};let changed=0;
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
      const hasTopics=Object.hasOwn(data,"topics");
      if(hasTopics)next[topicKey()]=PaperTopics.validate(data.topics);
      if(!changed&&!hasTopics)throw Error(tr("未找到匹配的记录，请先打开对应图库。","No matches. Open the corresponding library first."));
      const prompt=changed?tr("导入 "+changed+" 张图的记录？同名字段会被覆盖。","Import records for "+changed+" figure(s)? Matching fields will be overwritten."):tr("仅导入主题设置？","Import topic settings only?");
      if(!confirm(prompt+(hasTopics?tr("当前图库的主题设置将被替换。"," This replaces the library’s topic settings."):"")))return;
      persist(next);applyRecords();topics.load(next[topicKey()]);localize();
    }catch(err){alert(err.message);}
  };
  mount($("tools"),localize);
  if(!$("library").querySelector("section")&&!$("library").hasAttribute("data-record-key"))
    Collection.render(window.SciExamples,true);
  loadLibrary();
})();

(() => {
  "use strict";
  const {tr}=SciLanguage;
  const presets=[
    ["form","城市形态","Urban form","urban form, urban morpholog, building structure, building footprint, building level, building dataset, urban structural, building height, 3d built, urban density, 城市形态, 建筑高度, 城市密度"],
    ["land","土地利用","Land use","land use, land system, land take, land cover, cropland, built up land, 土地利用, 土地系统, 土地覆盖, 建设用地"],
    ["urban","城市发展","Urban development","urban expansion, urban growth, urban development, urban planning, urban land expansion, urban structural growth, urbanization, urbanisation, settlement, 城市扩张, 城市发展, 城市化, 城镇化"],
    ["climate","城市气候","Urban climate","urban heat, urban thermal, urban climate, local climate zone, LCZ, 城市热, 城市气候, 局地气候"],
    ["population","人口与社会","Population & society","population, income, poverty, deprivation, inequality, demographic, 人口, 收入, 不平等"],
    ["future","情景模拟","Scenarios","scenario, projection, simulation, modeling, modelling, SSP, 情景, 模拟, 预测"],
    ["risks","灾害风险","Hazards & risk","flood, hazard, disaster, vulnerability, 洪水, 洪涝, 灾害, 脆弱性"],
    ["nature","生态与环境","Ecology & environment","carbon, forest, biodiversity, ecosystem, green space, 生态, 生物多样性, 绿地, 碳排放"],
    ["remote","遥感","Remote sensing","remote sensing, satellite, SAR, Landsat, Sentinel, 遥感, 卫星"]
  ];
  const defaults=()=>({rules:presets.map(([id,name,en,words])=>({id,name,en,words})),papers:{}});
  const normalize=t=>t.normalize("NFKC").toLowerCase().replace(/[-‐‑–—_]+/g," ").replace(/\s+/g," ").trim();
  const split=t=>[...new Set(t.split(/[,;，；、\n]+/).map(normalize).filter(Boolean))];
  function auto(rules,title,keywords){
    const data=normalize(title+" "+keywords);
    return rules.filter(r=>split(r.words).some(w=>/^[a-z]{1,3}$/.test(w)
      ? data.split(/[^a-z]+/).includes(w) : data.includes(w))).map(r=>r.id);
  }
  const validId=id=>typeof id==="string"&&/^[a-z0-9-]{1,80}$/i.test(id)&&id!=="none";
  function validate(value){
    const bad=()=>{throw Error(tr("文献主题格式错误","Invalid paper topics"));};
    if(!value||!Array.isArray(value.rules)||!value.papers||typeof value.papers!=="object"||Array.isArray(value.papers))bad();
    const ids=new Set();
    for(const rule of value.rules){
      if(!rule||!validId(rule.id)||ids.has(rule.id)||typeof rule.name!=="string"||!rule.name.trim()||
        typeof rule.words!=="string"||typeof rule.en!=="string")bad();
      ids.add(rule.id);
    }
    for(const [key,p] of Object.entries(value.papers)){
      if(!/^(pdf|doi|folder):/.test(key)||!p||typeof p.keywords!=="string"||
        !(p.manual===null||(Array.isArray(p.manual)&&p.manual.every(id=>ids.has(id)))))bad();
    }
    return value;
  }
  const node=(tag,text,cls="")=>{
    const n=document.createElement(tag);
    if(text!=null)n.textContent=text;
    n.className=cls;
    return n;
  };
  const button=(text,fn,cls="")=>{
    const b=node("button",text,cls);b.type="button";b.onclick=fn;return b;
  };
  function dialog(title){
    const d=node("dialog",null,"topic-dialog");
    d.setAttribute("aria-label",title);d.append(node("h2",title));
    document.body.append(d);d.onclose=()=>d.remove();return d;
  }
  function field(label,value,placeholder){
    const el=node("label",label),input=node("input");
    input.value=value;input.placeholder=placeholder;el.append(input);
    return {el,input};
  }
  function create(host,getSections,save,filter,inScope=()=>true){
    let state=defaults();
    const label=r=>tr(r.name,r.en||r.name);
    const display=id=>id==="none"?tr("未分类","Unclassified"):label(state.rules.find(r=>r.id===id)||{name:id});
    const picker=FigureShelf.picker(host,"主题",[],"many",()=>filter(true),display);
    const manage=button("",()=>openEditor(null),"topic-manage");
    host.append(manage);
    function info(s){
      const key=s.section.dataset.paperKey;
      const title=s.originalTitle??s.section.querySelector("h2").textContent;
      const saved=state.papers[key];
      const keywords=saved?.keywords??s.section.dataset.keywords??"";
      return {key,title,keywords,manual:saved?.manual??null};
    }
    function refresh(){
      manage.textContent=tr("管理主题","Manage topics");
      for(const s of getSections()){
        const {keywords,manual,title}=info(s);
        const matched=manual??auto(state.rules,title,keywords);
        s.topics=matched.length?matched:["none"];
        s.searchTerms=[keywords,...s.topics.flatMap(id=>{
          const r=state.rules.find(v=>v.id===id);
          return r?[r.name,r.en]:[display(id)];
        })].join(" ").toLowerCase();
        const meta=s.section.querySelector("header>div");
        let row=meta.querySelector(".topic-row");
        if(!row){row=node("div",null,"topic-row");meta.append(row);}
        row.replaceChildren();
        for(const id of s.topics){
          const chip=button(display(id),()=>{picker.choose(id);filter(true);},"topic-chip");
          chip.title=tr("按此主题筛选","Filter by this topic");
          row.append(chip);
        }
        const edit=button(tr("编辑主题","Edit topics"),()=>openEditor(s),"topic-edit");
        edit.title=tr(manual?"手动分类":"自动分类",manual?"Manual topics":"Automatic topics")+" · "+keywords;
        row.append(edit);
      }
      populate(true);
    }
    function populate(prune=false){
      picker.populate(getSections().filter(inScope).map(s=>s.topics),prune);
    }
    function openEditor(section){
      const draft=structuredClone(state);
      const d=dialog(section?tr("编辑文献主题","Edit paper topics"):tr("管理主题","Manage topics"));
      const paper=section?info(section):null;
      let manual=paper?.manual?new Set(paper.manual):null;
      let keywords;
      const list=node("div",null,"topic-list");
      const error=node("div",null,"shelf-error");error.setAttribute("role","alert");
      function sync(){
        const picked=paper?(manual??new Set(auto(draft.rules,paper.title,keywords.value))):null;
        for(const row of list.children){
          const {rule,box,tally}=row;
          if(box)box.checked=picked.has(rule.id);
          if(tally){
            const n=getSections().filter(s=>{
              const x=info(s);
              return (draft.papers[x.key]?.manual??auto([rule],x.title,x.keywords)).includes(rule.id);
            }).length;
            tally.textContent=tr(n+" 篇",n+(n===1?" paper":" papers"));
          }
        }
        if(paper)mode.textContent=manual?tr("恢复自动分类","Use automatic topics"):tr("自动分类中","Matching automatically");
      }
      const mode=button("",()=>{manual=null;sync();},"secondary");
      if(paper){
        d.append(node("p",paper.title));
        const f=field(tr("论文关键词","Paper keywords"),paper.keywords,tr("用逗号分隔","Separate with commas"));
        keywords=f.input;keywords.oninput=sync;d.append(f.el,mode);
      }
      d.append(node("p",tr("标题或论文关键词包含任一匹配词即可归类。用逗号分隔匹配词。","A title or paper keyword containing any matching phrase qualifies. Separate phrases with commas.")));
      function addRow(rule){
        const row=node("div",null,"topic-rule");row.rule=rule;
        if(paper){
          const check=node("input");check.type="checkbox";check.setAttribute("aria-label",label(rule)||tr("新主题","New topic"));
          check.onchange=()=>{
            manual=new Set([...list.children].filter(r=>r.box.checked).map(r=>r.rule.id));sync();
          };
          row.box=check;row.append(check);
        }
        if(paper&&state.rules.some(r=>r.id===rule.id)){
          const description=node("label",label(rule));
          description.append(node("small",rule.words));description.prepend(row.box);
          row.append(description);row.classList.add("assigned");
        }else{
          const name=field(tr("主题名","Topic"),label(rule),tr("如 城市热岛","e.g. Urban heat"));
          const terms=field(tr("匹配词","Match phrases"),rule.words,tr("如 heat island, 热岛","e.g. heat island, 热岛"));
          name.input.oninput=()=>{rule.name=name.input.value.trim();rule.en="";rule.words=terms.input.value;sync();};
          terms.input.oninput=()=>{rule.words=terms.input.value;sync();};
          row.append(name.el,terms.el);
          if(!paper){
            row.tally=node("small");row.append(row.tally);
          }
          const remove=button("×",()=>{
            draft.rules=draft.rules.filter(r=>r!==rule);
            for(const x of Object.values(draft.papers))if(x.manual)x.manual=x.manual.filter(i=>i!==rule.id);
            manual?.delete(rule.id);row.remove();sync();
          },"topic-remove");
          remove.setAttribute("aria-label",tr("删除主题 ","Delete topic ")+label(rule));
          row.append(remove);
        }
        list.append(row);
        return row;
      }
      draft.rules.forEach(addRow);
      const add=button(tr("＋ 新建主题","＋ New topic"),()=>{
        const rule={name:"",en:"",id:"u-"+crypto.randomUUID(),words:""};
        draft.rules.push(rule);
        if(paper){
          if(!manual)manual=new Set(auto(draft.rules,paper.title,keywords.value));
          manual.add(rule.id);
        }
        const row=addRow(rule);sync();
        row.querySelector("label input").focus();
      },"secondary");
      const actions=node("div",null,"topic-actions");
      const done=button(tr("保存","Save"),()=>{
        try{
          const names=[new Set(),new Set()];
          for(const r of draft.rules){
            if(!r.name)throw Error(tr("请填写主题名。","Enter a topic name."));
            if(!state.rules.some(old=>old.id===r.id)&&!r.words.trim())r.words=r.name;
            [r.name,r.en||r.name].forEach((n,i)=>{
              const k=normalize(n);
              if(names[i].has(k)||["未分类","unclassified"].includes(k))throw Error(tr("请使用不同的主题名。","Choose distinct topic names."));
              names[i].add(k);
            });
          }
          if(paper)draft.papers[paper.key]={keywords:keywords.value.trim(),manual:manual?[...manual]:null};
          validate(draft);
          save(draft);state=draft;refresh();filter(false);d.close();
        }catch(e){error.textContent=e.message;}
      });
      actions.append(add,button(tr("取消","Cancel"),()=>d.close(),"secondary"),done);
      d.append(list,error,actions);sync();d.showModal();
    }
    return {
      reset:picker.reset, snapshot:picker.snapshot, restore:picker.restore, matches:picker.matches, refresh,
      active:()=>picker.values().length>0,
      populate,
      load(value){state=value?validate(value):defaults();},
      exportState(){
        const keys=new Set(getSections().map(s=>info(s).key));
        return {rules:state.rules,papers:Object.fromEntries(Object.entries(state.papers).filter(([id])=>keys.has(id)))};
      }
    };
  }
  window.PaperTopics={create,validate,auto,defaults};
})();

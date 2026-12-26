// Each image is identified by its path inside the selected collection.
(() => {
  "use strict";
  const formats=/\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;
  const urls=[];
  const node=(tag,text="")=>{
    const el=document.createElement(tag);
    el.textContent=text;
    return el;
  };
  function fromFiles(files){
    const entries=[];
    for(const file of files){
      const path=file.webkitRelativePath;
      if(!formats.test(path)||path.split("/").some(part=>part.startsWith(".")))continue;
      entries.push({path,file});
    }
    if(!entries.length)return [];
    while(urls.length)URL.revokeObjectURL(urls.pop());
    return entries.sort((a,b)=>a.path.localeCompare(b.path,"en",{numeric:true})).map(({file,path})=>{
      const src=URL.createObjectURL(file);
      urls.push(src);
      return {path,src};
    });
  }
  function render(entries, demo=false){
    const library=document.getElementById("library"),select=document.getElementById("paperFilter");
    library.toggleAttribute("data-demo", demo);
    library.replaceChildren();
    select.length=1;
    const groups=new Map();
    for(const item of entries){
      const dir=item.path.slice(0,item.path.lastIndexOf("/"));
      if(!groups.has(dir))groups.set(dir,[]);
      groups.get(dir).push(item);
    }
    let n=0;
    for(const [dir,items] of groups){
      const id="P"+String(++n).padStart(2,"0");
      const section=node("section"),header=node("header"),meta=node("div"),grid=node("div");
      section.dataset.paperKey=(demo?"doi:":"folder:")+dir;
      section.dataset.keywords=demo?items[0].paper.keywords.join(", "):"";
      section.id=id;grid.className="grid";
      const title=node("h2",dir);
      meta.append(title);
      if(demo){
        const info=items[0].paper;
        if(info.abstract) section.dataset.abstract=info.abstract;
        section.dataset.journal=info.journal.replace(/ · [0-9]{4}$/, "");
        section.dataset.firstAuthor=info.firstAuthor;
        section.dataset.corresponding=info.corresponding;
        section.dataset.authors=(info.authors||[]).join("; ");
        const credit=node("small",info.journal+" · ");
        const link=node("a",info.doi),license=node("a","CC BY 4.0 ↗");
        link.className="paper-doi";
        link.href="https://doi.org/"+info.doi;
        license.href="https://creativecommons.org/licenses/by/4.0/";
        for(const a of [link,license]){a.target="_blank";a.rel="noopener noreferrer";}
        credit.append(link," · ",license);
        meta.append(credit);
      }
      const option=new Option("",id);
      select.add(option);
      title.textContent=demo?items[0].paper.title:dir;
      if(demo&&items[0].paper.titleZh)section.dataset.titleZh=items[0].paper.titleZh;
      option.textContent=id+" · "+title.textContent;
      header.append(node("b",id),meta,node("span"));
      for(const entry of items){
        const a=node("article"),link=node("a"),img=node("img"),row=node("div");
        a.dataset.id=(demo?"demo:":"path:")+entry.path;
        a.dataset.style=entry.type||"其他";
        a.dataset.tags=JSON.stringify(entry.tags||[]);
        const name=entry.path.split("/").pop();
        img.loading="lazy";img.alt=name;img.src=entry.thumb||entry.src;
        link.href=entry.src;link.append(img);
        row.className="row";row.append(node("strong",name));
        a.append(link,row);
        if(entry.caption){
          const summary=node("div");
          summary.className="example-title";
          a.dataset.source="https://doi.org/"+entry.paper.doi;
          a.dataset.titleZh=a.dataset.captionZh=entry.caption[0];
          summary.textContent=entry.caption[1];
          a.append(summary);
        }
        a.append(node("footer"));
        grid.append(a);
      }
      section.append(header,grid);
      library.append(section);
    }
  }
  window.Collection={render,fromFiles};
})();

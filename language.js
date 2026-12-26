(() => {
  "use strict";
  const key = "sciplot.language.v1";
  const translationKey="sciplot.translateText.v1";
  let translate=false;
  const translations=()=>lang==="zh"&&translate;
  let lang = /^zh/i.test(navigator.language) ? "zh" : "en";
  try {
    translate=localStorage.getItem(translationKey)==="1";
    const saved = localStorage.getItem(key);
    if (saved === "zh" || saved === "en") lang = saved;
  } catch {}
  // A shared demo link selects its language without overwriting the saved preference.
  if (document.documentElement.hasAttribute("data-demo-page")) {
    const requested = new URLSearchParams(location.search).get("lang");
    if (requested === "zh" || requested === "en") lang = requested;
  }
  const tr = (zh, en) => lang === "en" ? en : zh;
  // Only translate controlled vocabulary. Persist stable values in both locales.
  const terms = new Map(Object.entries({
    "全球":"Global","大洲":"Continent","国家":"Country","小尺度":"Local",
    "饼图与环形图":"Pie & donut charts","补充材料":"Supplementary material","不平等":"Inequality",
    "城市扩张":"Urban expansion","城市热环境":"Urban heat","城市形态":"Urban form","地图":"Map",
    "地图与统计组合":"Maps & charts","对照表":"Comparison table","多幅地图":"Map panels","洪水":"Flooding",
    "局部放大图":"Insets","矩形树图":"Treemap","扩展数据":"Extended data","雷达图":"Radar chart",
    "流程图":"Flowchart","绿地生态":"Green spaces","模型架构":"Model architecture","情景模拟":"Scenario modeling",
    "趋势曲线":"Line chart","热图":"Heatmap","人口":"Population","散点图":"Scatter plot",
    "桑基与弦图":"Sankey & chord diagrams","示意图":"Schematic","碳排放":"Carbon emissions",
    "土地利用":"Land use","土地系统":"Land systems","箱线与分布图":"Box & distribution plots",
    "遥感":"Remote sensing","影像与照片":"Imagery & photos","柱状图":"Bar chart","专著":"Book",
    "组合图":"Multi-panel figure","LCZ论文库":"LCZ collection","其他":"Other","时间序列":"Time series",
    "季节变化":"Seasonality","空间分布":"Spatial distribution","对比":"Comparison","相关性":"Correlation",
    "堆叠面积图":"Stacked area chart","折线图":"Line plot","箱线图":"Box plot","直方图":"Histogram","气泡图":"Bubble chart","小提琴图":"Violin plot"
  }));
  const reverse = new Map([...terms].map(([zh,en])=>[en.toLowerCase(),zh]));
  const canonical = s => reverse.get(s.toLowerCase()) || s;
  const english = s => terms.get(s) || s;
  const term = s => tr(s,english(s));
  function mount(host, refresh) {
    const toggle=document.createElement("button");
    toggle.type="button";
    toggle.id="translateText";
    toggle.setAttribute("role","switch");
    toggle.textContent="中文翻译";
    toggle.onclick=()=>{
      translate=!translate;
      try{localStorage.setItem(translationKey,translate?"1":"0");}catch{}
      paint();
      refresh();
    };
    const group = document.createElement("div");
    group.className = "sci-language";
    group.setAttribute("role","group");
    for (const [value, label] of [["zh","中文"],["en","EN"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.lang = value;
      b.textContent = label;
      b.title = value === "en" ? "English" : "简体中文";
      b.setAttribute("aria-label", b.title);
      b.onclick = () => {
        if (value === lang) return;
        lang = value;
        try { localStorage.setItem(key,lang); } catch {}
        paint();
        refresh();
      };
      group.append(b);
    }
    function paint() {
      document.documentElement.lang = tr("zh-CN","en");
      toggle.hidden=lang!=="zh";
      toggle.setAttribute("aria-checked",String(translations()));
      group.setAttribute("aria-label",tr("界面语言","Language"));
      for (const b of group.children) b.setAttribute("aria-pressed",String(b.lang === lang));
    }
    paint();
    host.append(toggle,group);
  }
  document.documentElement.lang = tr("zh-CN","en");
  window.SciLanguage = {tr,term,english,canonical,mount,translations};
})();

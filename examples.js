// Figures and thumbnails retain their authors' CC BY 4.0 terms. See CREDITS.md.
(() => {
  const built={
    key:"built",
    keywords:["Building height", "Urban form", "SAR", "Urban heterogeneity", "Land use intensity"],
    title:"Global maps of 3D built-up patterns for urban morphological analysis",
    authors:["Job F. Rosier", "Peter H. Verburg", "Yuan Wang"],
    titleZh:"用于城市形态分析的全球三维建成空间格局地图",
    firstAuthor:"Mengmeng Li", corresponding:"Jasper van Vliet",
    journal:"Int. J. Appl. Earth Obs. Geoinf. · 2022",
    doi:"10.1016/j.jag.2022.103048"
  };
  const land={
    key:"land",
    keywords:["Urban expansion", "Population dynamics", "Urban density", "Land-use intensity", "Human settlements"],
    title:"Global trends and local variations in land take per person",
    authors:["Jasper van Vliet", "Peter H. Verburg"],
    titleZh:"人均建设用地占用的全球趋势与局地差异",
    firstAuthor:"Mengmeng Li", corresponding:"Mengmeng Li",
    journal:"Landscape and Urban Planning · 2022",
    doi:"10.1016/j.landurbplan.2021.104308"
  };
  const structure={
    keywords:["Urban form", "Land use intensity", "Building height", "Urban density", "SAR"],
    "title": "Continental-scale mapping and analysis of 3D building structure",
    authors:["Hannes Taubenböck", "Jasper van Vliet"],
    titleZh:"大陆尺度的三维建筑结构制图与分析",
    firstAuthor:"Mengmeng Li", corresponding:"Mengmeng Li",
    "journal": "Remote Sensing of Environment · 2020",
    "doi": "10.1016/j.rse.2020.111859",
    "key": "structure"
};
  const settlement={
    keywords:["Population decline", "Population density", "Urbanization", "Land use model", "Land use policy"],
    "title": "Settlement changes after peak population: Land system projections for China until 2050",
    authors:["Peter H. Verburg"],
    titleZh:"人口达峰后的聚落变化与中国至 2050 年的土地系统预测",
    firstAuthor:"Yuan Wang", corresponding:"Yuan Wang; Jasper van Vliet",
    "journal": "Landscape and Urban Planning · 2021",
    "doi": "10.1016/j.landurbplan.2021.104045",
    "key": "settlement"
};
  const europe={
    keywords:["Land systems", "Land use modeling", "Biodiversity", "Nature futures framework", "Scenarios", "Sustainability"],
    "title": "Using the Nature Futures Framework as a lens for developing plural land use scenarios for Europe for 2050",
    authors:["Peter H. Verburg"],
    titleZh:"基于自然未来框架构建欧洲 2050 年多元土地利用情景",
    firstAuthor:"Yue Dou", corresponding:"Yue Dou",
    "journal": "Global Environmental Change · 2023",
    "doi": "10.1016/j.gloenvcha.2023.102766",
    "key": "europe"
};
  const flood={
    keywords:["Flood risk analysis", "Land use change", "Land use model", "Adaptation", "Urban development"],
    "title": "Modeling urban development and its exposure to river flood risk in Southeast Asia",
    authors:["Jasper van Vliet"],
    titleZh:"东南亚城市发展及其河流洪水风险暴露模拟",
    firstAuthor:"Lars Tierolf", corresponding:"Lars Tierolf",
    "journal": "Computers, Environment and Urban Systems · 2021",
    "doi": "10.1016/j.compenvurbsys.2021.101620",
    "key": "flood"
};
  const income={
    keywords:["Built-up land", "Scenarios", "SSPs", "Sustainable urban development", "Land use change"],
    "title": "Diverging trajectories of built-up land dynamics for country groups by income until 2100",
    authors:["Jasper van Vliet"],
    titleZh:"至 2100 年不同收入组国家建设用地变化轨迹的分化",
    firstAuthor:"Hang Yang", corresponding:"Hang Yang",
    "journal": "Habitat International · 2026",
    "doi": "10.1016/j.habitatint.2025.103677",
    "key": "income"
};
  const density={
    keywords:["Urbanisation", "Urban density", "Sustainability", "Land take"],
    "title": "Explaining urban density trends; a global assessment of the factors that steer changes in urban population density",
    authors:["Jasper van Vliet"],
    titleZh:"城市密度变化趋势及其驱动因素的全球评估",
    firstAuthor:"Thijmen van der Wielen", corresponding:"Eric Koomen",
    "journal": "Land Use Policy · 2027",
    "doi": "10.1016/j.landusepol.2026.108302",
    "key": "density"
};
  window.SciExamples=[
    [built,1, "多幅地图", ["城市形态", "空间分布"], "五个地区的建筑高度与建筑占地分布", "Building height and footprint across five regions"],
    [built,2, "地图与统计组合", ["城市形态", "对比"], "十座城市从中心向外围的建筑形态变化", "How building form changes with distance from ten city centers"],
    [built,3, "热图", ["城市形态", "相关性"], "十个世界区域及全球的建筑占地与高度联合分布", "Joint distributions of building footprint and height across ten regions and worldwide"],
    [built,4, "散点图", ["城市形态", "对比"], "独立测试集的建筑高度预测值与实测值", "Predicted and observed building heights in the holdout sample"],
    [land,1, "示意图", ["人口", "土地利用"], "人口与人均建设用地变化构成的九种路径", "Nine trajectories of population and built-up area per person"],
    [land,2, "多幅地图", ["人口", "城市形态"], "北京、塞维利亚与利纳雷斯的五类区域", "Five region types in Beijing, Seville and Linares"],
    [land,3, "多幅地图", ["土地利用", "时间序列"], "1975 至 2015 年三个时期的全球建设用地变化路径", "Global patterns of built-up land change over three periods from 1975 to 2015"],
    [land,4, "柱状图", ["城市扩张", "对比"], "不同区域建设用地变化路径的占比", "Shares of built-up land trajectories by region type"],
    [land,5, "地图与统计组合", ["人口", "对比"], "不同区域人口与人均建设用地变化的贡献", "Regional contributions of population and per-capita land use to built-up area change"],
    [structure,1, "流程图", ["遥感", "城市形态"], "三维建筑结构估计与分析流程", "Workflow for estimating and analyzing 3D building structure"],
    [structure,2, "流程图", ["遥感", "时间序列"], "Landsat 和 Sentinel-1 时间序列聚合流程", "Aggregation of Landsat and Sentinel-1 time series"],
    [structure,3, "散点图", ["遥感", "城市形态"], "三个研究区建筑占地与高度的样本分布", "Reference footprints and heights across three regions"],
    [structure,4, "地图与统计组合", ["空间分布", "城市形态"], "建筑结构的洲际分布及核密度估计", "Building structure maps and kernel densities by region"],
    [structure,5, "局部放大图", ["城市形态", "空间分布"], "柏林、芝加哥与郑州周边建筑结构的差异", "Building patterns near Berlin, Chicago and Zhengzhou"],
    [structure,6, "热图", ["城市形态", "相关性"], "三个研究区建筑占地、高度和体积的相关矩阵", "Correlations between footprint, height and volume across three regions"],
    [structure,7, "地图与统计组合", ["城市形态", "人口"], "区域建筑结构的人均指标及箱线图", "Regional building metrics and per-capita comparisons with box plots"],
    [structure,8, "散点图", ["遥感", "对比"], "分区建模与联合建模的观测值和预测值比较", "Observed and predicted building properties for separate and pooled models"],
    [structure,9, "趋势曲线", ["遥感", "对比"], "不同建筑属性预测的不确定性及四分位区间", "Prediction uncertainty by building characteristic and interquartile range"],
    [structure,10, "热图", ["城市形态", "遥感"], "建筑占地和高度不同组合下的预测变异系数", "Variation in predictions by building footprint and height"],
    [structure,11, "多幅地图", ["遥感", "对比"], "巴黎、洛杉矶和上海的建筑结构观测与预测", "Observed and modeled structure in Paris, Los Angeles and Shanghai"],
    [structure,12, "柱状图", ["遥感", "对比"], "分区模型与联合模型中各变量的重要性", "Variable importance in regional and combined models"],
    [settlement,1, "流程图", ["土地系统", "人口"], "中国土地系统分类决策树", "A decision tree for classifying land systems in China"],
    [settlement,2, "趋势曲线", ["人口", "时间序列"], "1995 至 2050 年中国人口观测和预测", "Population observations and projections for China, 1995–2050"],
    [settlement,3, "局部放大图", ["土地系统", "遥感"], "中国土地系统与九类聚落实例", "Land systems in China with nine examples of settlement types"],
    [settlement,4, "柱状图", ["土地系统", "情景模拟"], "四种情景下中国土地系统的面积净变化", "Net changes in land system area in China under four scenarios"],
    [settlement,5, "多幅地图", ["土地系统", "情景模拟"], "五个地区在四种情景下的土地系统变化", "Changes in five local land systems under four scenarios"],
    [settlement,6, "堆叠面积图", ["情景模拟", "城市扩张"], "不同土地系统的建设用地面积随时间变化", "Changes in built-up area by land system through 2050"],
    [settlement,7, "柱状图", ["土地利用", "情景模拟"], "建设用地、农田、草地和森林的净变化", "Net changes in built-up land, cropland, grassland and forest"],
    [europe,1, "示意图", ["情景模拟", "土地系统"], "自然未来框架情景中的 CLUMondo 参数与规则", "CLUMondo parameters and rules for Nature Futures scenarios"],
    [europe,2, "柱状图", ["情景模拟", "土地系统"], "欧洲不同类型土地系统的面积增减", "Gains and losses across European land systems"],
    [europe,3, "局部放大图", ["土地系统", "空间分布"], "欧洲土地系统变化的空间格局与局部对照", "European land system change with local comparisons"],
    [europe,4, "柱状图", ["情景模拟", "对比"], "欧洲各区域土地利用强度与多样化路径比较", "Intensification and diversification pathways across European regions"],
    [flood,1, "流程图", ["洪水", "城市扩张"], "从土地系统制图到洪灾风险评估的流程", "From land system mapping to flood risk assessment"],
    [flood,2, "柱状图", ["城市形态", "对比"], "东南亚五国不同聚落的建筑材料构成", "Building materials by settlement class in five Southeast Asian countries"],
    [flood,3, "局部放大图", ["城市扩张", "情景模拟"], "东南亚五座城市在扩张与集约化情景下的空间变化", "Expansion and intensification scenarios in five Southeast Asian cities"],
    [flood,4, "柱状图", ["土地系统", "对比"], "五国不同聚落类型在模拟前后的面积变化", "Settlement area before and after simulation in five countries"],
    [flood,5, "局部放大图", ["洪水", "空间分布"], "十年一遇洪水的估计损失及五座城市局部图", "Estimated damage from a 10-year flood with five city insets"],
    [income,1, "趋势曲线", ["情景模拟", "土地利用"], "各收入组国家人均建设用地的变化及置信区间", "Projected built-up area per capita by income group, with confidence intervals"],
    [income,2, "地图与统计组合", ["空间分布", "对比"], "五种情景下的人均建设用地与国家收入分组", "Per-capita built-up area and income groups under five scenarios"],
    [income,3, "趋势曲线", ["城市扩张", "情景模拟"], "至 2100 年全球和不同收入组的建设用地面积变化", "Changes in built-up area worldwide and by income group to 2100"],
    [income,4, "地图与统计组合", ["人口", "土地利用"], "各情景中建设用地变化路径与人口贡献", "Built-up land trajectories and population contributions by scenario"],
    [income,5, "趋势曲线", ["不平等", "情景模拟"], "2020 至 2100 年各情景下的基尼系数变化", "Gini index trajectories under alternative scenarios from 2020 to 2100"],
    [density,1, "示意图", ["城市形态", "人口"], "城市发展阶段与核心区、郊区的人口增长", "Urban development stages and population growth in the core and suburbs"],
    [density,2, "箱线图", ["人口", "对比"], "四个观测期的城市人口密度分布", "Urban population densities across four observation periods"],
    [density,3, "趋势曲线", ["人口", "对比"], "六个国家城市人口密度的观测值与估计值", "Observed and estimated urban population density in six countries"],
    [density,4, "趋势曲线", ["城市扩张", "情景模拟"], "不同研究对全球城市面积的估计与预测", "Global urban area estimates and projections across studies"]
  ].map(([paper,n,type,tags,zh,en])=>{
    const base="examples/"+paper.key+"-"+n;
    return {paper,type,tags,caption:[zh,en],path:paper.doi+"/Fig. "+n,src:base+".png",thumb:base+".webp"};
  });
})();

// The walkthrough belongs to the public demo only.
(() => {
  const {tr}=SciLanguage;
  const button=document.getElementById("buildGuide");
  button.hidden=false;
  button.onclick=()=>{
    const dialog=document.createElement("dialog");
    dialog.id="guide";
    dialog.setAttribute("aria-labelledby","guide-heading");
    const heading=document.createElement("h2"), lead=document.createElement("p"), text=document.createElement("textarea");
    heading.id="guide-heading";
    heading.textContent=tr("从本地 PDF 建库","Build a library from local PDFs");
    lead.textContent=tr("在能访问本机文件的 Agent 中打开 SciPlot 项目。修改下方论文路径，复制指令交给 Agent 运行。","Open the SciPlot project in an agent with local file access. Edit the PDF path below and send the prompt to your agent.");
    text.rows=8;
    text.setAttribute("aria-label",tr("Agent 指令","Agent prompt"));
    text.value=tr("请先读 AGENTS.md，从「D:/Research/Papers」中的本地论文 PDF 提取图件到 private 目录。使用 --review 对照整页预览，核查漏图、裁切、图注与图例，补充图型和标签，再重新生成。保留原 PDF、旧 ID 和个人记录。请勿上传资料。报告待复核页及失败项，并打开 private/index.html。",
      "Read AGENTS.md. Build my private SciPlot library from the local PDFs in D:/Research/Papers. Use --review to check missing figures, crops, captions and legends against page previews. Add chart types and tags, then rebuild. Preserve PDFs, IDs and records. Do not upload files. Report unresolved pages and failures, then open private/index.html.");
    const note=document.createElement("p");
    note.textContent=tr("保密论文请使用完全本地运行的 Agent。手动命令见 README.zh-CN.md。","For confidential papers use a fully local agent. See README.md for manual commands.");
    const controls=document.createElement("div"),copy=document.createElement("button"),close=document.createElement("button");
    controls.className="shelf-tools";close.className="secondary";
    close.textContent=tr("关闭","Close");close.onclick=()=>dialog.close();
    copy.textContent=tr("复制指令","Copy prompt");
    text.oninput=()=>{copy.textContent=tr("复制指令","Copy prompt");};
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(text.value);copy.textContent=tr("已复制","Copied");}
      catch{text.focus();text.select();copy.textContent=tr("请按 Ctrl/Cmd + C","Press Ctrl/Cmd + C");}
    };
    controls.append(close,copy);dialog.append(heading,lead,text,note,controls);
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();
    text.setSelectionRange(text.value.indexOf("D:/"),text.value.indexOf("D:/")+"D:/Research/Papers".length);
    text.focus();
  };
})();

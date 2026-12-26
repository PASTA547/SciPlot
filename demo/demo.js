// This page shares the gallery with SciPlot. No desktop bridge or user PDFs.
(() => {
  "use strict";
  const get = (id) => document.getElementById(id);
  const { tr } = SciLanguage;
  const dialog = get("theater"), video = get("film");
  const categories = [
    ["form", "城市形态", "Urban form", ["built", "structure", "density"]],
    ["land", "土地利用", "Land use", ["land", "settlement", "income"]],
    ["future", "情景模拟", "Scenarios", ["europe", "flood", "income", "settlement"]],
  ];
  const papers = [...new Set(SciExamples.map(({ paper }) => paper))].map((paper, i) => {
    paper.abstract = SciAbstracts[paper.key];
    return {
      pid: "P" + String(i + 1).padStart(2, "0"),
      title: paper.title,
      title_zh: paper.titleZh,
      year: paper.journal.slice(-4),
      figures: SciExamples.filter((f) => f.paper === paper),
      collections: categories.filter(([, , , keys]) => keys.includes(paper.key)).map(([id]) => id),
    };
  });
  for (const entry of SciExamples) {
    entry.src = "../" + entry.src;
    entry.thumb = "../" + entry.thumb;
  }

  function updateURL(watch) {
    const url = new URL(location.href);
    url.searchParams.set("lang", tr("zh", "en"));
    url.searchParams.delete("figure");
    if (watch) url.searchParams.set("watch", "1");
    else url.searchParams.delete("watch");
    history.replaceState(null, "", url);
  }

  // A visitor arriving from a README can click anywhere on the cover.
  const play = get("play-film");
  function startPlayback() {
    play.hidden = true;
    video.play().catch((error) => {
      if (error.name === "NotAllowedError" && dialog.open) play.hidden = false;
    });
  }
  play.onclick = startPlayback;
  video.onerror = () => {
    play.hidden = true;
    get("movie-error").hidden = false;
  };
  function openFilm(fromLink = false) {
    const lang = tr("zh", "en");
    video.poster = "cover-" + lang + ".webp";
    video.src = "SciPlot-" + lang + ".mp4?v=acoustic";
    get("movie-error").hidden = true;
    play.style.backgroundImage = 'url("' + video.poster + '")';
    play.hidden = !fromLink;
    get("mp4").href = video.src;
    dialog.showModal();
    updateURL(true);
    if (!fromLink) startPlayback();
  }
  get("watch").onclick = () => openFilm();
  get("close-film").onclick = () => dialog.close();
  get("try").onclick = (e) => { e.preventDefault(); dialog.close(); };
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    video.pause();
    updateURL(false);
    get("watch").focus({ preventScroll: true });
  };
  get("tools").addEventListener("click", (e) => {
    if (e.target.closest("button[lang]")) updateURL(false);
  });
  window.SciDemo = {
    localize() {
      const folders = Object.fromEntries(categories.map(([id, zh, en]) => [id, { name: tr(zh, en) }]));
      DesktopFolders.init({ sample: true, libraryId: "web-demo", papers, folders });
      DesktopFolders.paint();
      get("hint").textContent = tr(
        "点图看摘要、试取色。收藏仅保存在当前浏览器。导入 PDF、同步文献库和阅读原文请使用桌面应用。",
        "Open a figure to read its abstract or sample colors. Favorites stay in this browser. Download SciPlot to import, sync and read PDFs."
      );
      get("watch").querySelector("span").textContent = tr("实机演示 · 56 秒", "Watch · 56 s");
      get("download").textContent = tr("下载 SciPlot", "Download SciPlot");
      get("film-title").textContent = tr("SciPlot · 从图表读论文", "SciPlot · Explore papers through their figures");
      play.setAttribute("aria-label", tr("播放实机演示", "Play demo"));
      get("movie-error").textContent = tr("无法在线播放，请下载 MP4 视频。", "Playback unavailable. Download the MP4 below.");
      get("close-film").setAttribute("aria-label", tr("关闭视频", "Close video"));
      get("try").textContent = tr("体验示例图库 →", "Try the gallery →");
      get("mp4").textContent = tr("下载视频 · MP4", "Download MP4");
      get("repo").href = "https://github.com/PASTA547/SciPlot" + tr("/blob/main/README.zh-CN.md", "");
    },
  };
  document.addEventListener("DOMContentLoaded", () => {
    const query = new URLSearchParams(location.search);
    if (query.get("watch") === "1") return openFilm(true);
    const key = query.get("figure");
    if (!key) return;
    const item = SciExamples.find((entry) => entry.src === "../examples/" + key + ".png");
    if (item) {
      gallery.view("demo:" + item.path);
      document.querySelector(".shelf-view")?.addEventListener("close", () => updateURL(false), { once: true });
    }
  });
})();

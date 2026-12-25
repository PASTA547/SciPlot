// Keep the gallery and its optional figure dialog alive below the PDF reader.
(() => {
  "use strict";
  const {tr} = SciLanguage;
  function make(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    if (tag === "button") node.type = "button";
    return node;
  }

  const reader = make("dialog", "pdf-reader");
  const bar = make("div", "pdf-tabs");
  const home = make("button", "pdf-home");
  const logo = make("img", "pdf-logo");
  logo.src = "SciPlot.svg";
  logo.alt = "";
  const strip = make("div", "pdf-strip");
  const external = make("a", "pdf-external", "↗");
  external.target = "_blank";
  external.rel = "noopener noreferrer";
  bar.setAttribute("role", "group");
  bar.append(home, strip, external);
  const tabs = [];
  let active = null;

  // Move only the controls. Reparenting an iframe would reload its document.
  function sync() {
    if (!tabs.length) {
      bar.remove();
      reader.remove();
      return;
    }
    const host = active ? reader : document.querySelector(".shelf-view[open]") || document.querySelector("nav");
    if (bar.parentNode !== host) host.prepend(bar);
    bar.setAttribute("aria-label", tr("打开的标签页", "Open tabs"));
    home.replaceChildren(logo, tr("图库", "Gallery"));
    home.setAttribute("aria-pressed", String(!active));
    external.hidden = !active;
    external.title = tr("在外部打开原 PDF", "Open original PDF separately");
    external.setAttribute("aria-label", external.title);
    if (active) external.href = active.frame.src;
    for (const tab of tabs) {
      tab.button.setAttribute("aria-pressed", String(tab === active));
      tab.frame.hidden = tab !== active;
      tab.close.title = tr("关闭 ", "Close ") + tab.button.title;
      tab.close.setAttribute("aria-label", tab.close.title);
    }
  }

  function select(tab) {
    active = tab;
    if (!active && reader.open) reader.close();
    sync();
    if (!active) return;
    reader.setAttribute("aria-label", active.button.title);
    if (!reader.open) reader.showModal();
    active.button.focus({preventScroll:true});
    active.node.scrollIntoView({block:"nearest", inline:"nearest"});
  }

  function close(tab) {
    const index = tabs.indexOf(tab);
    tabs.splice(index, 1);
    tab.frame.remove();
    tab.node.remove();
    if (tab === active) select(tabs[index] || tabs[index-1] || null);
    else sync();
  }

  function open(link) {
    const section = link.closest("section");
    const pid = link.dataset.pid || section?.id;
    const title = link.dataset.paper || section?.querySelector("h2 .paper-title-en")?.textContent || section?.querySelector("h2")?.textContent.trim() || "PDF";
    const page = new URLSearchParams(link.hash.slice(1)).get("page");
    const label = [pid, title, page && "p. " + page].filter(Boolean).join(" · ");
    const node = make("div", "pdf-tab");
    const button = make("button", "pdf-select");
    const dismiss = make("button", "pdf-close", "×");
    const frame = make("iframe", "pdf-page");
    button.title = frame.title = label;
    if (pid) button.append(make("span", "pdf-id", pid));
    button.append(make("span", "pdf-title", title));
    if (page) button.append(make("span", "pdf-number", "p. " + page));
    const tab = {node, button, close:dismiss, frame};
    button.onclick = () => select(tab);
    dismiss.onclick = () => close(tab);
    node.onauxclick = event => { if (event.button === 1) close(tab); };
    node.append(button, dismiss);
    strip.append(node);
    tabs.push(tab);
    if (!reader.isConnected) document.body.append(reader);
    frame.src = link.href;
    reader.append(frame);
    select(tab);
  }

  home.onclick = () => select(null);
  reader.oncancel = event => { event.preventDefault(); select(null); };
  strip.addEventListener("wheel", event => {
    if (event.ctrlKey || event.deltaX || strip.scrollWidth <= strip.clientWidth) return;
    event.preventDefault();
    strip.scrollLeft += event.deltaY;
  }, {passive:false});
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("#library h2 a, #library .row a, .shelf-view .shelf-link");
    if (!link || !/\.pdf$/i.test(link.pathname)) return;
    if (link.protocol !== "file:" && !(["https:", "http:"].includes(link.protocol) && link.origin === location.origin)) return;
    event.preventDefault();
    open(link);
  });
  window.SciPDF = {sync};
})();

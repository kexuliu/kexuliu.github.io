(() => {
  "use strict";

  // Shared by standard Quarto pages and articles with a custom HTML template.
  if (document.documentElement.dataset.blogViewsInitialized) return;
  document.documentElement.dataset.blogViewsInitialized = "true";

  const siteOrigin = "https://kexuliu.github.io";
  const endpoint = "https://busuanzi.9420.ltd/api";
  const isProduction = window.location.origin === siteOrigin;
  const counters = new Map();

  const articlePath = (href) => {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return null;
    // Queries, fragments, index.html and the clean URL share a single total.
    const path = url.pathname.replace(/\/index\.html$/, "/").replace(/\/?$/, "/");
    return /^\/blog\/(?:[^/.]+\/)+$/.test(path) ? path : null;
  };

  const addCounter = (container, path, className) => {
    const counter = document.createElement("span");
    counter.className = `blog-view-count ${className}`;
    counter.textContent = "— views";
    counter.title = isProduction
      ? "Loading page views"
      : "View counts are enabled on the published site. Previews are not counted.";
    container.append(counter);
    if (!counters.has(path)) counters.set(path, []);
    counters.get(path).push(counter);
  };

  for (const post of document.querySelectorAll(".quarto-post")) {
    const link = post.querySelector(".listing-title a");
    const path = link && articlePath(link.href);
    const metadata = post.querySelector(".metadata > a, .metadata");
    if (path && metadata) {
      // Prefer the link so the count wraps with the date and reading time.
      addCounter(metadata.querySelector("a") || metadata, path, "listing-views");
    }
  }

  const path = articlePath(window.location.href);
  const header = document.querySelector("#title-block-header");
  const currentArticle = path && header ? path : null;
  if (currentArticle) {
    const byline = header.querySelector(".meta");
    addCounter(byline || header, currentArticle, byline ? "" : "article-views");
  }

  // Never contact the counter from local previews, file://, or staging sites.
  if (!isProduction || counters.size === 0) return;

  const loadCount = async (path, increment) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(endpoint, {
        // GET is read-only; only opening an article sends POST. Do not retry
        // POST automatically: an interrupted response may already be counted.
        method: increment ? "POST" : "GET",
        headers: { "x-bsz-referer": `${siteOrigin}${path}` },
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("View counter unavailable");
      const result = await response.json();
      const count = result.data?.page_pv;
      if (!result.success || !Number.isSafeInteger(count) || count < 0) {
        throw new Error("Invalid view count");
      }
      for (const counter of counters.get(path)) {
        counter.textContent = `${count.toLocaleString("en-US")} ${count === 1 ? "view" : "views"}`;
        counter.title = "Page views since view tracking was enabled; repeat visits are included.";
      }
    } catch {
      // An outage or a blocked request must not look like a genuine zero.
      for (const counter of counters.get(path)) {
        counter.title = "View count is temporarily unavailable.";
      }
    } finally {
      window.clearTimeout(timeout);
    }
  };

  for (const path of counters.keys()) {
    if (path !== currentArticle) void loadCount(path, false);
  }

  if (currentArticle) {
    // A background tab counts only when the reader actually opens it.
    const countWhenVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", countWhenVisible);
      void loadCount(currentArticle, true);
    };
    document.addEventListener("visibilitychange", countWhenVisible);
    countWhenVisible();
  }
})();

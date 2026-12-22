(() => {
  const counter = document.getElementById("blog-views");
  if (!counter) return;

  async function recordView() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      // Each POST increments the shared total. Never retry a failed request.
      const response = await fetch("https://cdn.busuanzi.cc/api.php", {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        body: JSON.stringify({ url: counter.dataset.url, referrer: "" }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("View count unavailable");
      const { busuanzi_page_pv: value } = await response.json();
      const count = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
      if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid view count");
      counter.textContent = count.toLocaleString(document.documentElement.lang);
    } catch {
      counter.textContent = counter.dataset.unavailable;
    } finally {
      clearTimeout(timeout);
    }
  }

  if (document.prerendering) {
    document.addEventListener("prerenderingchange", recordView, { once: true });
  } else {
    recordView();
  }
})();

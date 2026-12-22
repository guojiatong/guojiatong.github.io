const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "../assets/js/blog-view-count.js"), "utf8");
const url = "https://example.org/blog-views/2026-12-22/posts/2026/06/example/";
const flush = () => new Promise(setImmediate);

function render(reply, prerendering = false) {
  const counter = { textContent: "—", dataset: { url, unavailable: "暂不可用" } };
  const state = { counter, requests: [] };
  vm.runInNewContext(script, {
    document: {
      documentElement: { lang: "zh-CN" },
      getElementById: id => id === "blog-views" ? counter : null,
      prerendering,
      addEventListener(event, callback, options) {
        assert.equal(event, "prerenderingchange");
        assert.equal(options.once, true);
        state.activate = callback;
      },
    },
    AbortController,
    setTimeout(callback, ms) { state.expire = callback; state.delay = ms; return 1; },
    clearTimeout() { state.expire = null; },
    fetch(endpoint, options) {
      state.requests.push({ endpoint, options });
      return reply(options);
    },
  });
  return state;
}

test("a real visit sends only the shared counter URL and formats the page total", async () => {
  for (const value of [0, "1234"]) {
    const state = render(async () => ({ ok: true, json: async () => ({ busuanzi_page_pv: value }) }), true);
    assert.equal(state.requests.length, 0);
    await state.activate();
    assert.equal(state.requests.length, 1);
    const { endpoint, options } = state.requests[0];
    assert.equal(endpoint, "https://cdn.busuanzi.cc/api.php");
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.deepEqual(JSON.parse(options.body), { url, referrer: "" });
    assert.equal(state.counter.textContent, value === 0 ? "0" : "1,234");
    assert.equal(state.expire, null);
  }
});

test("invalid counts, network errors and HTTP failures show the fallback without retrying", async () => {
  for (const reply of [
    async () => { throw new TypeError("Network error"); },
    async () => ({ ok: false }),
    async () => ({ ok: true, json: async () => { throw new SyntaxError(); } }),
    ...[null, "", -1, "1.5", {}, [2]].map(value => async () => ({
      ok: true, json: async () => ({ busuanzi_page_pv: value }),
    })),
  ]) {
    const state = render(reply);
    await flush();
    assert.equal(state.counter.textContent, "暂不可用");
    assert.equal(state.requests.length, 1);
    assert.equal(state.expire, null);
  }
});

test("a stalled request times out without recording another visit", async () => {
  const state = render(({ signal }) => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("Timed out")));
  }));
  assert.equal(state.delay, 8000);
  state.expire();
  await flush();
  assert.equal(state.counter.textContent, "暂不可用");
  assert.equal(state.requests.length, 1);
  assert.equal(state.expire, null);
});

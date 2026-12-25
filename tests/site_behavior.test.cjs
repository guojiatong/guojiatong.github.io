const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const main = fs.readFileSync(path.join(__dirname, "../assets/js/_main.js"), "utf8")
  .replace(/^import .*$/m, "");

function runPage({ blocked = false, plots = [] } = {}) {
  const handlers = new Map();
  const html = {};
  const media = { matches: false, addEventListener(event, fn) { this.change = fn; } };
  const calls = [];
  const Plotly = { react: async (...args) => calls.push(args) };
  const window = { matchMedia: () => media, Plotly };
  const localStorage = {
    getItem() { if (blocked) throw Error("Storage blocked"); return "system"; },
    setItem() { if (blocked) throw Error("Storage blocked"); },
  };
  const document = {
    readyState: "complete",
    querySelectorAll: () => plots,
    createElement: () => ({}),
    addEventListener() {},
  };
  function $(selector) {
    return {
      ready(fn) { fn(); },
      on(event, fn) { handlers.set(selector + ":" + event, fn); return this; },
      attr(name, value) {
        if (value === undefined) return html[name];
        if (selector === "html") html[name] = value;
        return this;
      },
      removeAttr(name) { delete html[name]; return this; },
      removeClass() { return this; }, addClass() { return this; }, toggleClass() { return this; },
      outerHeight: () => 0, css() {}, smoothScroll() {},
    };
  }
  vm.runInNewContext(main, {
    window, document, localStorage, Plotly, $, jQuery: $, fitvids() {},
    plotlyDarkLayout: { name: "dark" }, plotlyLightLayout: { name: "light" },
  });
  return { html, media, calls, handlers };
}

test("blocking storage does not disable the page or manual theme switching", () => {
  const { handlers, html, media } = runPage({ blocked: true });
  handlers.get("#theme-toggle button:click")();
  assert.equal(html["data-theme"], "dark");
  media.change({ matches: false });
  assert.equal(html["data-theme"], "dark");
});

test("charts resize and follow the system theme without duplicating or losing a plot", async () => {
  const inserted = [];
  const code = textContent => ({
    textContent, parentElement: {
      classList: { add() {}, remove() {} }, after(el) { inserted.push(el); },
    },
  });
  const { calls, media } = runPage({ plots: [code("{"), code('{"data":[],"layout":{"title":"Example"}}')] });
  await new Promise(setImmediate);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][3].responsive, true);
  assert.equal(calls[0][2].template.name, "light");
  media.matches = true;
  media.change(media);
  await new Promise(setImmediate);
  assert.equal(calls.length, 2);
  assert.equal(calls[1][2].title, "Example");
  assert.equal(calls[1][2].template.name, "dark");
  assert.equal(inserted.length, 1);
  assert.equal(calls[0][0], calls[1][0]);
});

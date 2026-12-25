const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

test("the shared layout reserves no space for a site footer", () => {
  const source = fs.readFileSync(path.join(__dirname, "../assets/js/_main.js"), "utf8");
  const styles = fs.readFileSync(path.join(__dirname, "../_sass/layout/_base.scss"), "utf8");
  assert.doesNotMatch(source, /\.page__footer/);
  assert.doesNotMatch(styles, /padding-bottom:\s*9em/);
});

test("navigation preserves immediate resize updates without screen.orientation", () => {
  const source = fs.readFileSync(path.join(__dirname, "../assets/js/plugins/jquery.greedy-navigation.js"), "utf8");
  const start = source.indexOf("$(window).on('resize'");
  const end = source.indexOf("$btn.on", start);
  assert.ok(start >= 0 && end > start);
  let resize;
  let updates = 0;
  const window = {};
  const $ = () => ({ on(event, callback) {
    assert.equal(event, "resize");
    resize = callback;
  } });
  vm.runInNewContext(source.slice(start, end), { $, window, screen: {}, updateNav: () => updates++ });
  resize(); resize(); resize();
  assert.equal(updates, 3);
  resize();
  assert.equal(updates, 4);
});

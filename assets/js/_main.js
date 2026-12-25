import { plotlyDarkLayout, plotlyLightLayout } from './theme.js';

const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
const charts = new Map();

// Storage can be disabled even when JavaScript is enabled.
let themeSetting;
try {
  themeSetting = localStorage.getItem("theme");
} catch {
  // Use the system preference until the visitor picks a theme.
}

async function drawChart(code, theme) {
  const pre = code.parentElement;
  let chart = charts.get(code);
  try {
    const { data, layout = {} } = JSON.parse(code.textContent);
    if (!chart) {
      chart = document.createElement("div");
      pre.after(chart);
      charts.set(code, chart);
    }
    const template = { ...theme, ...layout.template };
    await window.Plotly.react(chart, data, { ...layout, template }, { responsive: true });
    pre.classList.add("hidden");
  } catch {
    // A bad plot must not hide its source or prevent later plots from rendering.
    pre.classList.remove("hidden");
    if (chart) {
      chart.remove();
      charts.delete(code);
    }
  }
}

function setTheme() {
  const manual = themeSetting === "light" || themeSetting === "dark";
  const dark = manual ? themeSetting === "dark" : colorScheme.matches;
  if (dark) {
    $("html").attr("data-theme", "dark");
  } else {
    $("html").removeAttr("data-theme");
  }
  $("#theme-icon").toggleClass("fa-moon", dark).toggleClass("fa-sun", !dark);
  $("#theme-toggle button").attr("aria-pressed", String(dark));

  if (window.Plotly) {
    const theme = dark ? plotlyDarkLayout : plotlyLightLayout;
    document.querySelectorAll("pre>code.language-plotly").forEach(code => drawChart(code, theme));
  }
}

$(document).ready(function () {
  const scssMastheadHeight = 70; // pixels, from /_sass/theme/_default.scss

  setTheme();
  colorScheme.addEventListener?.("change", () => {
    if (themeSetting !== "light" && themeSetting !== "dark") setTheme();
  });

  $("#theme-toggle button").on("click", function () {
    themeSetting = $("html").attr("data-theme") === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("theme", themeSetting);
    } catch {
      // The selection still applies to the current page.
    }
    setTheme();
  });

  // Enable the sticky footer
  const $body = $("body");
  const $footer = $(".page__footer");
  const bumpIt = function () {
    $body.css("margin-bottom", $footer.outerHeight(true));
  };
  let footerTimer = null;
  const scheduleFooterUpdate = function () {
    if (footerTimer !== null) return;
    footerTimer = window.setTimeout(function () {
      footerTimer = null;
      bumpIt();
    }, 250);
  };
  $(window).on("resize", scheduleFooterUpdate);
  bumpIt();

  // FitVids init
  fitvids();

  // Clear temporary animation styles when CSS switches to the desktop sidebar.
  const $follow = $(".author__urls-wrapper button");
  const $links = $(".author__urls");
  function setFollowOpen(open) {
    $follow.attr("aria-expanded", String(open));
    $links.stop(true, true);
    if (open) $links.fadeIn("fast");
    else $links.fadeOut("fast");
  }

  $follow.on("click", function () {
    setFollowOpen($follow.attr("aria-expanded") !== "true");
  });
  $(".author__urls-wrapper").on("keydown", function (event) {
    if (event.key === "Escape" && $follow.attr("aria-expanded") === "true") {
      setFollowOpen(false);
      $follow.trigger("focus");
    }
  });
  $(document).on("click focusin", function (event) {
    if ($follow.attr("aria-expanded") === "true" && !$(event.target).closest(".author__urls-wrapper").length) {
      setFollowOpen(false);
    }
  });
  $(window).on("resize", function () {
    if (!$follow.is(":visible")) {
      $follow.attr("aria-expanded", "false");
      $links.stop(true, true).css("display", "");
    }
  });

  // Init smooth scroll, this needs to be slightly more than then fixed masthead height
  $("a").smoothScroll({
    offset: -scssMastheadHeight,
    preventDefault: false,
  });

});

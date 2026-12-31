// Light theme unless the reader picks dark. Loaded in the head, so the saved
// choice applies before the page is drawn. Without this script the page is light.
(function () {
  "use strict";
  var root = document.documentElement;
  function saved() {
    try { return localStorage.getItem("theme") === "dark" ? "dark" : "light"; }
    catch (e) { return "light"; }
  }
  function apply(theme) {
    var dark = theme === "dark";
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0f1118" : "#f7f8fb";
    var button = document.querySelector(".theme");
    if (button) button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  apply(saved());
  document.addEventListener("DOMContentLoaded", function () {
    apply(root.getAttribute("data-theme"));
    // On narrow screens the contents list sits above the text, so start it closed.
    var toc = document.querySelector(".toc details");
    if (toc && matchMedia("(max-width:939px)").matches) toc.removeAttribute("open");
    var button = document.querySelector(".theme");
    if (!button) return;
    button.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(next);
      try { localStorage.setItem("theme", next); } catch (e) { /* this page only */ }
    });
  });
  // Follow a change made in another tab, or before going back to this page.
  addEventListener("storage", function () { apply(saved()); });
  addEventListener("pageshow", function (event) { if (event.persisted) apply(saved()); });
})();

// Follows the device's light or dark theme. The button overrides it, and choosing
// the device's own theme again goes back to following it. Loaded in the head, so
// the theme applies before the page is drawn. Without this script the page is light.
(function () {
  "use strict";
  var root = document.documentElement;
  var system = matchMedia("(prefers-color-scheme: dark)");
  function device() { return system.matches ? "dark" : "light"; }
  function current() {
    var choice = null;
    try { choice = localStorage.getItem("theme"); } catch (e) { /* follow the device */ }
    return choice === "dark" || choice === "light" ? choice : device();
  }
  function apply(theme) {
    var dark = theme === "dark";
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0f1118" : "#f7f8fb";
    var button = document.querySelector(".theme");
    if (button) button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  apply(current());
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
      try {
        if (next === device()) localStorage.removeItem("theme");
        else localStorage.setItem("theme", next);
      } catch (e) { /* this page only */ }
    });
  });
  // Follow a change on the device, in another tab, or before going back to this page.
  system.addEventListener("change", function () { apply(current()); });
  addEventListener("storage", function () { apply(current()); });
  addEventListener("pageshow", function (event) { if (event.persisted) apply(current()); });
})();

/* ============================================================
   /listings — show 8 cards per section, then "Load more" adds
   8 at a time. Without JavaScript every card simply shows.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll(".lx-more__btn").forEach(function (btn) {
    var grid = document.getElementById(btn.getAttribute("data-grid"));
    if (!grid) return;
    var size = parseInt(grid.getAttribute("data-page-size"), 10) || 8;
    var noun = btn.getAttribute("data-noun") || "listings";
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".listing"));
    var shown = Math.min(size, cards.length);

    function update() {
      cards.forEach(function (c, i) { c.hidden = i >= shown; });
      var left = cards.length - shown;
      btn.hidden = left <= 0;
      btn.textContent = "Load more " + noun + " (" + left + " more)";
    }

    btn.addEventListener("click", function () {
      var firstNew = cards[shown];
      shown = Math.min(shown + size, cards.length);
      update();
      // Keep keyboard users where the new cards start
      var link = firstNew && firstNew.querySelector("a");
      if (link) link.focus({ preventScroll: true });
    });

    update();
  });
})();

/* records.js: shows everything saved in this browser and lets the player clear it. */
(function () {
  "use strict";

  function draw() {
    Leaderboard.render(document.getElementById("leaders"));
    Badges.render(document.getElementById("badgeList"));
    var earned = Object.keys(Badges.load().earned).length;
    document.getElementById("badgeCount").textContent = earned + " of " + Badges.ALL.length + " earned";
  }

  document.getElementById("clear").addEventListener("click", function () {
    if (window.confirm("Delete all saved scores and badges in this browser? This cannot be undone.")) {
      Leaderboard.clear();
      Badges.clear();
      draw();
    }
  });

  window.addEventListener("storage", draw);
  draw();
})();

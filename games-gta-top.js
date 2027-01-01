// Loads games-page.js with the GTA games moved near the top of the featured order.
(function () {
  'use strict';

  var SRC = 'games-page.js?v=20270101-gta-top-v1';

  function patch(source) {
    return source
      .replace(
        'const FEATURED_GAME_ORDER = ["20 Minutes Till Dawn", "Portal", ',
        'const FEATURED_GAME_ORDER = ["20 Minutes Till Dawn", "Portal", "GTA-San-Andreas", "GTA-Vice-City", "GTA 3", '
      )
      .replace('"Minecraft 1.21.4", "GTA-San-Andreas", ', '"Minecraft 1.21.4", ');
  }

  function loadUnpatched() {
    var fallback = document.createElement('script');
    fallback.src = SRC;
    document.body.appendChild(fallback);
  }

  fetch(SRC)
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.text();
    })
    .then(function (source) {
      var script = document.createElement('script');
      script.textContent = patch(source);
      document.body.appendChild(script);
    })
    .catch(loadUnpatched);
})();

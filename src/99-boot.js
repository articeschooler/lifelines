(function () {
  // block pinch and double-tap zoom (iOS Safari ignores user-scalable=no in the browser)
  try {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) { document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
    document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  } catch (e) {}
  var hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(function () { return { S: L.ui.S && L.ui.screen !== 'menu' && L.ui.screen !== 'create' ? L.ui.S : null }; }); } catch (e) {}
  // a save sent from another copy of the game arrives in the link: #save=CODE
  var h = ''; try { h = location.hash || ''; } catch (e) {}
  if (h.indexOf('#save=') === 0) {
    var code = decodeURIComponent(h.slice(6));
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    L.save.importCode(code).then(function (ok) { L.ui.start({}); if (ok) { L.ui.toast('Your save is here. Welcome back.', 'good'); L.ui.acts.continue(); } }, function (e) { L.ui.start({}); L.ui.toast('That save link did not work: ' + e.message, 'bad'); });
    return;
  }
  if (hot && hot.ready) hot.ready(L.ui.start); else L.ui.start((hot && hot.data) || {});
})();

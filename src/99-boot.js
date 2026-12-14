(function () {
  var hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(function () { return { S: L.ui.S && L.ui.screen !== 'menu' && L.ui.screen !== 'create' ? L.ui.S : null }; }); } catch (e) {}
  if (hot && hot.ready) hot.ready(L.ui.start); else L.ui.start((hot && hot.data) || {});
})();

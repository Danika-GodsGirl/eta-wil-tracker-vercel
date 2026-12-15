// Applies the saved light/dark choice before the page paints, so there is no flash of the wrong theme.
(function () {
  try {
    var t = localStorage.getItem('wilTheme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    if (localStorage.getItem('wilSideMini') === '1') document.documentElement.classList.add('side-mini');
  } catch (e) {}
})();

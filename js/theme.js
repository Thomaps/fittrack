try {
  var d = document.documentElement,
    t = localStorage.getItem("ft-theme"),
    h = location.hash.match(/theme=(emeraude|cobalt|corail|rose|prune|nuit|ambre|aurore)/),
    k = h ? h[1] : localStorage.getItem("ft-skin") || "emeraude";
  if (t === "light" || t === "dark" || t === "black") d.dataset.theme = t === "black" ? "dark" : t;
  if (t === "black") d.setAttribute("data-black", "");
  d.dataset.skin = k;
  /* icône de l'écran d'accueil : celle du thème, lue par Safari au moment de l'ajout */ document.querySelector(
    'link[rel="apple-touch-icon"]',
  ).href = "icons/icon-" + k + "-180.png";
  document.querySelector('link[rel="icon"]').href = "icons/icon-" + k + "-192.png";
} catch (e) {}

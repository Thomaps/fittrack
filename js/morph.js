// Met à jour l'écran en ne touchant que ce qui change : le défilement, la saisie en cours et les transitions sont conservés.
const same = (a, b) =>
  a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || a.getAttribute("data-key") === b.getAttribute("data-key"));
function attrs(a, b) {
  for (const { name, value } of [...b.attributes])
    if (a.getAttribute(name) !== value) {
      a.setAttribute(name, value);
      if (name === "value" && "value" in a && a.value !== value) a.value = value;
      if (name === "checked") a.checked = true;
      if (name === "selected") a.selected = true;
    }
  for (const { name } of [...a.attributes])
    if (!b.hasAttribute(name) && !(name === "open" && a.nodeName === "DETAILS")) {
      a.removeAttribute(name);
      if (name === "value" && "value" in a) a.value = "";
      if (name === "checked") a.checked = false;
    }
}
function node(a, b) {
  if (a.nodeType !== 1) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  if (a.isEqualNode(b)) return;
  // data-sig : bloc dessiné à part (graphique), intact tant que ses données ne changent pas
  if (a.hasAttribute("data-sig") && a.getAttribute("data-sig") === b.getAttribute("data-sig")) return;
  attrs(a, b);
  kids(a, b);
}
function kids(a, b) {
  let x = a.firstChild,
    y = b.firstChild;
  while (y) {
    const ny = y.nextSibling;
    if (!x) a.append(y);
    else if (same(x, y)) {
      const nx = x.nextSibling;
      node(x, y);
      x = nx;
    } else {
      const nx = x.nextSibling;
      if (nx && same(nx, y)) {
        x.remove();
        node(nx, y);
        x = nx.nextSibling;
      } else if (ny && same(x, ny)) a.insertBefore(y, x);
      else {
        x.replaceWith(y);
        x = nx;
      }
    }
    y = ny;
  }
  while (x) {
    const nx = x.nextSibling;
    x.remove();
    x = nx;
  }
}
export function morph(el, html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  kids(el, t.content);
}

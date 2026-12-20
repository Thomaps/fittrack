// QR codes : dessinés à la demande, sur l'appareil, sans service externe. Le générateur n'est chargé qu'au premier QR affiché.
let lib = null;
export async function fillQr(root = document) {
  const els = root.querySelectorAll("[data-qr]:not([data-done])");
  if (!els.length) return;
  const { encode } = await (lib = lib || import("../vendor/uqr.mjs"));
  for (const el of els) {
    const { data, size } = encode(el.dataset.qr, { ecc: "M", border: 2 });
    let d = "";
    data.forEach((row, y) =>
      row.forEach((on, x) => {
        if (on) d += `M${x} ${y}h1v1h-1z`;
      }),
    );
    el.innerHTML = `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    el.dataset.done = "1";
  }
}
export const qr = (text, label = "") =>
  `<figure class="qr"><div data-qr="${text.replace(/"/g, "&quot;")}"></div>${label ? `<figcaption>${label}</figcaption>` : ""}</figure>`;

// Lecteur de code-barres : caméra arrière + zxing-wasm hébergé avec l'app
import { $ } from "./ui.js";
let stream = null,
  timer = null,
  lib = null;
function loadLib() {
  return (lib =
    lib ||
    new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = "vendor/zxing-reader.js";
      s.onload = () => {
        ZXingWASM.prepareZXingModule({
          overrides: {
            locateFile: (p, pre) => (p.endsWith(".wasm") ? new URL("vendor/zxing_reader.wasm", document.baseURI).href : pre + p),
          },
        });
        ok(ZXingWASM);
      };
      s.onerror = () => {
        lib = null;
        ko(new Error("Lecteur indisponible hors ligne au premier lancement."));
      };
      document.head.append(s);
    }));
}
export function validEan(c) {
  if (!/^(\d{8}|\d{12,13})$/.test(c)) return false;
  const d = [...c].map(Number),
    k = d.pop();
  return (10 - (d.reverse().reduce((a, v, i) => a + v * (i % 2 ? 1 : 3), 0) % 10)) % 10 === k;
}
export async function decode(img, formats = ["EAN13", "EAN8", "UPCA", "UPCE"]) {
  const z = await loadLib(),
    r = await z.readBarcodes(img, { formats, tryHarder: true, maxNumberOfSymbols: 1 });
  return r.length && r[0].text ? r[0].text : null;
}
export async function start(onCode, onError, formats) {
  stop();
  try {
    if (!navigator.mediaDevices) throw Object.assign(new Error(), { name: "NotFoundError" });
    await loadLib();
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
      audio: false,
    });
  } catch (e) {
    onError(
      e.name === "NotAllowedError"
        ? "Caméra refusée. Autorise-la dans Réglages > Apps > Safari > Appareil photo, ou tape le code."
        : e.name === "NotFoundError"
          ? "Aucune caméra disponible. Tape le code à la main."
          : e.message || "Caméra indisponible. Tape le code à la main.",
    );
    return;
  }
  const v = $("#cam");
  if (!v) return stop();
  v.srcObject = stream;
  await v.play().catch(() => {});
  const c = document.createElement("canvas"),
    x = c.getContext("2d", { willReadFrequently: true });
  let busy = false;
  timer = setInterval(async () => {
    if (busy || !v.videoWidth || !stream) return;
    busy = true;
    try {
      const w = v.videoWidth,
        h = v.videoHeight,
        ch = Math.round(h * 0.6);
      c.width = w;
      c.height = ch;
      x.drawImage(v, 0, (h - ch) / 2, w, ch, 0, 0, w, ch);
      const code = await decode(x.getImageData(0, 0, w, ch), formats);
      if (code && stream) {
        stop();
        onCode(code);
      }
    } catch {
      /* image suivante */
    }
    busy = false;
  }, 220);
}
export function stop() {
  clearInterval(timer);
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
}

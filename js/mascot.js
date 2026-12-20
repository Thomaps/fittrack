// Les personnages de FitTrack, un par thème. Dessins originaux, animés une seule fois à l'affichage.
const EYES = {
  open: '<g class="eye"><ellipse cx="46" cy="80" rx="4.600" ry="6"/><ellipse cx="74" cy="80" rx="4.600" ry="6"/><circle class="gl" cx="47.800" cy="77.600" r="1.700"/><circle class="gl" cx="75.800" cy="77.600" r="1.700"/></g>',
  happy: '<path class="ln2" d="M40 81q6-8 12 0M68 81q6-8 12 0"/>',
  sleep: '<path class="ln2" d="M40 80q6 5 12 0M68 80q6 5 12 0"/>',
};
const ARMS = {
  wave: '<path class="arm" d="M24 88q-13 4-13 17"/><path class="arm hi" d="M96 86q15-3 16-22"/>',
  down: '<path class="arm" d="M24 88q-13 4-13 17"/><path class="arm" d="M96 88q13 4 13 17"/>',
  lift: '<path class="arm" d="M25 84q-15-4-13-30"/><path class="arm" d="M95 84q15-4 13-30"/><g class="barb"><path d="M-6 50h132" class="rod"/><rect x="-10" y="35" width="9" height="30" rx="3"/><rect x="0" y="40" width="6" height="20" rx="2.500"/><rect x="121" y="35" width="9" height="30" rx="3"/><rect x="114" y="40" width="6" height="20" rx="2.500"/></g>',
};
const FEET = '<path class="foot" d="M44 121v8M76 121v8"/>',
  SHADE = '<path class="sd" d="M60 124a40 40 0 0038-52 46 46 0 01-66 40 40 40 0 0028 12z"/>';
const BODY = {
  emeraude: `${FEET}<path class="hd" d="M36 62C28 18 92 18 84 62"/><circle class="bd" cx="60" cy="84" r="40"/>${SHADE}`, // kettlebell
  cobalt: `${FEET}<circle class="bd" cx="60" cy="80" r="44"/><circle class="rg" cx="60" cy="80" r="36"/><circle class="dk" cx="60" cy="55" r="6"/>`, // disque
  corail: `${FEET}<rect class="dk" x="40" y="20" width="40" height="16" rx="6"/><rect class="bd" x="46" y="33" width="28" height="16"/><rect class="bd" x="25" y="44" width="70" height="80" rx="24"/><path class="sd" d="M25 104q17-8 35 0t35 0v-4a24 24 0 01-24 24H49a24 24 0 01-24-24z"/>`, // gourde
  rose: `${FEET}<rect class="dk" x="4" y="58" width="18" height="50" rx="7"/><rect class="dk" x="98" y="58" width="18" height="50" rx="7"/><rect class="bd" x="18" y="46" width="84" height="76" rx="30"/><path class="sd" d="M102 84v8a30 30 0 01-30 30H48a30 30 0 01-26-15q50 12 80-23z"/>`, // haltère
  prune: `${FEET}<path class="bd" d="M60 28c-20 0-23 22-31 38-15 30 3 59 31 59s46-29 31-59c-8-16-11-38-31-38z"/><path class="in" d="M60 39c-13 0-15 17-22 31-12 25 2 46 22 46s34-21 22-46c-7-14-9-31-22-31z"/><circle class="dk" cx="60" cy="109" r="8"/>`, // avocat
  nuit: `${FEET}<path class="bd st" d="M60 38l13.500 28 31 4-22.500 21.500L87.500 122 60 107.500 32.500 122 38 91.500 15.500 70l31-4z"/>`, // étoile
  ambre: `<path class="hn" d="M27 60H12q0 26 22 28M93 60h15q0 26-22 28"/><rect class="dk" x="38" y="118" width="44" height="11" rx="4"/><path class="bd" d="M52 106h16v14H52z"/><path class="bd" d="M24 46a6 6 0 016-6h60a6 6 0 016 6v30c0 24-18 37-36 37S24 100 24 76z"/><path class="sd" d="M96 62v14c0 24-18 37-36 37-14 0-28-8-33-22q44 14 69-29z"/>`, // coupe
};
const ITEM = {
  bandeau: '<path class="it" d="M25 66q35-14 70 0l1.500 8q-36-13-73 0z"/><path class="it" d="M95 68l14-5-3 8 6 6-16-1z"/>',
  lunettes:
    '<g class="spec"><rect x="35" y="71" width="21" height="17" rx="6"/><rect x="64" y="71" width="21" height="17" rx="6"/><path d="M56 78h8M35 77l-12-3M85 77l12-3"/></g>',
  medaille:
    '<path class="rib" d="M44 108l12 14M76 108l-12 14"/><circle class="med" cx="60" cy="121" r="9"/><path class="star" d="M60 115.500l1.700 3.500 3.800.5-2.800 2.700.7 3.800-3.400-1.800-3.400 1.800.7-3.800-2.800-2.700 3.800-.5z"/>',
  casquette:
    '<path class="cap" d="M30 60c2-22 58-22 60 0z"/><path class="cap2" d="M86 57c10 0 20 3 24 8-8 1-16-1-24-3z"/><circle class="cap2" cx="60" cy="41" r="3"/>',
  serviette: '<path class="tw" d="M26 96q34 18 68 0l2 9q-36 18-72 0z"/><path class="tw" d="M78 104l4 22 10-2-4-24z"/>',
  ceinture:
    '<rect class="belt" x="22" y="104" width="76" height="11" rx="5"/><rect class="buckle" x="49" y="100" width="22" height="19" rx="5"/><circle class="belt" cx="60" cy="109.500" r="4"/>',
  laurier:
    '<g class="lau"><path d="M38 62q-12-14-2-30M82 62q12-14 2-30"/><ellipse cx="33" cy="52" rx="5" ry="2.600" transform="rotate(-60 33 52)"/><ellipse cx="33" cy="40" rx="5" ry="2.600" transform="rotate(-30 33 40)"/><ellipse cx="87" cy="52" rx="5" ry="2.600" transform="rotate(60 87 52)"/><ellipse cx="87" cy="40" rx="5" ry="2.600" transform="rotate(30 87 40)"/></g>',
  couronne: '<path class="crown" d="M38 52l-4-26 14 11 12-17 12 17 14-11-4 26z"/>',
  cape: "",
};
let who = "emeraude";
export const setWho = (k) => {
  who = k;
};
export function kilo(mood = "open", arms = "wave", item = "", cls = "", k = who) {
  return `<svg class="kilo ${cls}" data-skin="${k}" viewBox="-14 8 148 128" aria-hidden="true">${item === "cape" ? '<path class="it" d="M30 66Q4 100 2 130q30-9 58-4 28-5 58 4-2-30-28-64z"/>' : ""}<ellipse class="sh" cx="60" cy="130" rx="36" ry="4"/>${BODY[k] || BODY.emeraude}<path class="hl" d="M32 74q3-11 11-17"/>${ARMS[arms]}${EYES[mood]}<path class="ln2" d="${mood === "sleep" ? "M56 93h8" : "M51 91q9 9 18 0"}"/><circle class="ck" cx="37" cy="91" r="4.500"/><circle class="ck" cx="83" cy="91" r="4.500"/>${ITEM[item] || ""}${mood === "sleep" ? '<path class="zz" d="M98 46h10l-10 12h10M113 28h8l-8 9h8"/>' : ""}</svg>`;
}
export const box = (cls = "") =>
  `<svg class="gift ${cls}" viewBox="0 0 120 120" aria-hidden="true"><path class="g1" d="M16 52h88v50a8 8 0 01-8 8H24a8 8 0 01-8-8z"/><path class="g2" d="M16 52h88v12H16z"/><path class="g3" d="M51 52h18v58H51z"/><g class="lid"><rect class="g1" x="9" y="34" width="102" height="21" rx="6"/><path class="g3" d="M51 34h18v21H51z"/><path class="bow" d="M60 33C42 34 30 24 36 15s22 2 24 18c2-16 18-27 24-18s-6 19-24 18z"/></g></svg>`;
export const confetti = () =>
  `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${Math.round(Math.cos(i * 2.4) * (70 + ((i * 37) % 120)))}px;--y:${-60 - ((i * 53) % 170)}px;--r:${(i * 97) % 720}deg;--d:${(i % 6) * 35}ms"></i>`).join("")}</div>`;

// Funny face avatars. A face is either {g: number} (generated from a number)
// or {d: "data:image/png;base64,..."} (drawn by the player).
(() => {
const SKIN = ["#ffb347", "#ff6f91", "#7bd389", "#6ec3ff", "#c39bff", "#ffd23f", "#ff8a5c", "#5ee0d6", "#f5a3c7", "#b5e550"];
const INK = "#16130f";
const EYES = [
  // dots, big round, sleepy, cross, one big one small, stars
  () => `<circle cx="38" cy="44" r="5" fill="${INK}"/><circle cx="62" cy="44" r="5" fill="${INK}"/>`,
  () => `<circle cx="37" cy="43" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="63" cy="43" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="39" cy="45" r="4" fill="${INK}"/><circle cx="61" cy="41" r="4" fill="${INK}"/>`,
  () => `<path d="M28 45q9 -7 18 0M54 45q9 -7 18 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  () => `<path d="M31 38l12 12M43 38l-12 12M57 38l12 12M69 38l-12 12" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  () => `<circle cx="37" cy="43" r="12" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="37" cy="45" r="5" fill="${INK}"/><circle cx="64" cy="44" r="5" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="64" cy="45" r="2" fill="${INK}"/>`,
  () => `<path d="M38 34l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="${INK}"/><path d="M62 34l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="${INK}"/>`
];
const MOUTH = [
  () => `<path d="M34 64q16 16 32 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  () => `<path d="M34 62q16 22 32 0z" fill="${INK}"/><path d="M42 70q8 6 16 0" fill="#ff4b3e"/>`,
  () => `<ellipse cx="50" cy="68" rx="7" ry="9" fill="${INK}"/>`,
  () => `<path d="M36 68q7 -6 14 0t14 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  () => `<path d="M36 64h28" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M54 64q4 10 8 0" fill="#ff4b3e" stroke="${INK}" stroke-width="3"/>`,
  () => `<path d="M34 64q16 14 32 0" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M42 64v6M50 64v8M58 64v6" stroke="${INK}" stroke-width="2"/>`
];
const EXTRA = [
  () => "",
  () => `<circle cx="28" cy="58" r="6" fill="#ff4b3e" opacity=".45"/><circle cx="72" cy="58" r="6" fill="#ff4b3e" opacity=".45"/>`,
  () => `<path d="M30 58q20 -8 40 0q-10 6 -20 0q-10 6 -20 0z" fill="${INK}"/>`,
  () => `<path d="M50 14v-8" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="5" r="4" fill="#ff4b3e"/>`,
  () => `<path d="M24 26q26 -26 52 0z" fill="${INK}"/><rect x="20" y="24" width="60" height="5" rx="2" fill="${INK}"/>`,
  () => `<circle cx="37" cy="43" r="11" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="63" cy="43" r="11" fill="none" stroke="${INK}" stroke-width="3"/><path d="M48 43h4" stroke="${INK}" stroke-width="3"/>`
];
const SHAPE = [
  c => `<circle cx="50" cy="52" r="40" fill="${c}" stroke="${INK}" stroke-width="4"/>`,
  c => `<rect x="12" y="14" width="76" height="76" rx="22" fill="${c}" stroke="${INK}" stroke-width="4"/>`,
  c => `<path d="M50 10c26 0 40 18 40 42s-16 40-40 40-40-16-40-40 14-42 40-42z" fill="${c}" stroke="${INK}" stroke-width="4"/>`,
  c => `<ellipse cx="50" cy="52" rx="36" ry="42" fill="${c}" stroke="${INK}" stroke-width="4"/>`
];
const pick = (arr, n, k) => arr[Math.floor(n / k) % arr.length];
function faceSVG(face) {
  if (face && face.d && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(face.d))
    return `<img class="face" src="${face.d}" alt="">`;
  const n = Math.abs((face && face.g) | 0);
  const c = pick(SKIN, n, 1), s = pick(SHAPE, n, 10), e = pick(EYES, n, 40), m = pick(MOUTH, n, 240), x = pick(EXTRA, n, 1440);
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">${s(c)}${e()}${m()}${x()}</svg>`;
}
const randomFace = () => ({ g: Math.floor(Math.random() * 8640) });
window.Faces = { faceSVG, randomFace };
})();

// textures drawn at load time
import * as THREE from 'three';
export const loadImg = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
export function canvasTex(w, h, draw, { mip = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t;
}
export async function logoTex(url, w, h, pad = .04) {
  const i = await loadImg(url), a = i.width / i.height; return canvasTex(w, h, (g) => { const W = w * (1 - 2 * pad), H = h * (1 - 2 * pad), s = Math.min(W / a, H), iw = s * a; g.drawImage(i, (w - iw) / 2, (h - s) / 2, iw, s); });
}
// textures of the clothes, made from the official vector logo
export async function clothTex() {
  const h = await loadImg('assets/logo/ocp_h.svg'), st = await loadImg('assets/logo/ocp_stack.svg');
  const white = (i, w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.drawImage(i, 0, 0, w, hh); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); return c; };
  const patch = canvasTex(920, 430, (g, w, H) => { g.fillStyle = '#13a538'; g.beginPath(); g.roundRect(8, 8, w - 16, H - 16, 34); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.setLineDash([22, 14]); g.beginPath(); g.roundRect(30, 30, w - 60, H - 60, 22); g.stroke(); const a = h.width / h.height, W = 720; g.drawImage(white(h, W, W / a | 0), (w - W) / 2, (H - W / a) / 2); });
  const back = canvasTex(1250, 625, (g, w, H) => { const a = h.width / h.height, W = Math.min(1180, 580 * a); g.drawImage(white(h, W | 0, W / a | 0), (w - W) / 2, (H - W / a) / 2); });
  const logo = canvasTex(768, 906, (g, w, H) => { const a = st.width / st.height, W = Math.min(w * .94, H * .94 * a); g.drawImage(st, (w - W) / 2, (H - W / a) / 2, W, W / a); });
  return { patch, back, logo };
}

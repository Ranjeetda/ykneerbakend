/**
 * Draws the extra sample images (single jar, single bottle, empty jar, offer
 * banners, reviewer avatars) into server/assets/sample-images using Chrome.
 *   node server/scripts/make-sample-images.js
 */
const path = require("path");
const puppeteer = require("puppeteer");

const out = path.join(__dirname, "../assets/sample-images");
const font = `font-family:'Helvetica Neue',Arial,sans-serif`;

// ---- product drawings (600x600) ----
const jar = (water) => `
<svg viewBox="0 0 300 300" width="600" height="600">
  <defs>
    <linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#9fd8ff"/><stop offset=".5" stop-color="#e9f7ff"/><stop offset="1" stop-color="#8ccbf5"/></linearGradient>
    <linearGradient id="w" x1="0" x2="1"><stop offset="0" stop-color="#1f8fe0"/><stop offset=".5" stop-color="#55b6f5"/><stop offset="1" stop-color="#1678c2"/></linearGradient>
    <clipPath id="body"><path d="M104 78 Q104 60 120 56 L180 56 Q196 60 196 78 L196 92 Q236 110 236 160 L236 246 Q236 262 218 262 L82 262 Q64 262 64 246 L64 160 Q64 110 104 92 Z"/></clipPath>
  </defs>
  <ellipse cx="150" cy="270" rx="95" ry="10" fill="#0b3a66" opacity=".18"/>
  ${water ? `<g clip-path="url(#body)"><rect x="60" y="${water}" width="180" height="220" fill="url(#w)"/><ellipse cx="150" cy="${water}" rx="86" ry="7" fill="#8fd2ff"/></g>` : ""}
  <path d="M104 78 Q104 60 120 56 L180 56 Q196 60 196 78 L196 92 Q236 110 236 160 L236 246 Q236 262 218 262 L82 262 Q64 262 64 246 L64 160 Q64 110 104 92 Z" fill="${water ? "#cfeeff" : "url(#g)"}" fill-opacity="${water ? ".25" : ".55"}" stroke="#4aa3e0" stroke-width="3"/>
  <path d="M82 150 Q80 200 84 240" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"/>
  <path d="M64 205 Q150 218 236 205" stroke="#4aa3e0" stroke-width="2" fill="none" opacity=".6"/>
  <rect x="112" y="30" width="76" height="30" rx="8" fill="#1d6fd1"/>
  <rect x="106" y="52" width="88" height="10" rx="4" fill="#165aab"/>
  <rect x="100" y="150" width="100" height="44" rx="8" fill="#fff" opacity=".95"/>
  <text x="150" y="178" text-anchor="middle" font-size="22" font-weight="800" fill="#1d6fd1" style="${font}">YKNeer</text>
</svg>`;

const bottle = `
<svg viewBox="0 0 300 300" width="600" height="600">
  <defs><linearGradient id="b" x1="0" x2="1"><stop offset="0" stop-color="#7cc7f4"/><stop offset=".5" stop-color="#dff3ff"/><stop offset="1" stop-color="#6bbbee"/></linearGradient></defs>
  <ellipse cx="150" cy="272" rx="52" ry="8" fill="#0b3a66" opacity=".18"/>
  <path d="M132 52 L168 52 L168 78 Q190 98 190 126 L190 254 Q190 268 176 268 L124 268 Q110 268 110 254 L110 126 Q110 98 132 78 Z" fill="url(#b)" stroke="#4aa3e0" stroke-width="3"/>
  <rect x="130" y="26" width="40" height="28" rx="6" fill="#1d6fd1"/>
  <rect x="110" y="140" width="80" height="70" fill="#1d6fd1"/>
  <text x="150" y="170" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" style="${font}">YKNeer</text>
  <text x="150" y="196" text-anchor="middle" font-size="15" font-weight="700" fill="#bfe4ff" style="${font}">1 LITRE</text>
  <path d="M120 120 Q118 175 121 245" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>
</svg>`;

const product = (svg, label, sub, c1, c2) => `
<body style="margin:0;width:600px;height:600px;background:linear-gradient(160deg,${c1},${c2});position:relative;${font}">
  <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-bottom:40px">${svg}</div>
  <div style="position:absolute;left:30px;right:30px;bottom:26px;background:#fff;border-radius:22px;padding:16px 26px;display:flex;justify-content:space-between;align-items:center;box-shadow:0 6px 18px rgba(0,60,120,.15)">
    <span style="font-size:34px;font-weight:900;color:#1d6fd1">YK<span style="color:#14a0e0">Neer</span></span>
    <span style="text-align:right"><b style="font-size:24px;color:#0d2b4e">${label}</b><br><span style="font-size:16px;color:#5b7a99">${sub}</span></span>
  </div>
</body>`;

// ---- banners (1200x500) ----
const banner = (title, sub, tag, c1, c2, icon) => `
<body style="margin:0;width:1200px;height:500px;background:linear-gradient(110deg,${c1},${c2});position:relative;overflow:hidden;color:#fff;${font}">
  <div style="position:absolute;right:-80px;top:-120px;width:560px;height:560px;border-radius:50%;background:rgba(255,255,255,.10)"></div>
  <div style="position:absolute;right:120px;bottom:-160px;width:420px;height:420px;border-radius:50%;background:rgba(255,255,255,.08)"></div>
  <div style="position:absolute;right:110px;top:90px;font-size:230px;line-height:1">${icon}</div>
  <div style="position:absolute;left:70px;top:60px;background:#fff;color:#1d6fd1;font-weight:900;font-size:34px;padding:12px 30px;border-radius:40px">YK<span style="color:#14a0e0">Neer</span></div>
  <div style="position:absolute;left:70px;top:170px;width:700px">
    <div style="font-size:30px;font-weight:700;letter-spacing:2px;color:#ffe08a">${tag}</div>
    <div style="font-size:78px;font-weight:900;line-height:1.05;margin:6px 0 16px">${title}</div>
    <div style="font-size:30px;opacity:.95">${sub}</div>
  </div>
</body>`;

const banners = {
  "banner-wallet": ["Add Rs 500,<br>get Rs 50 free", "Wallet cashback on every top-up", "WALLET OFFER", "#0a3d91", "#0fa3b1", "💰"],
  "banner-refer": ["Refer a friend,<br>earn coins", "50 coins for every friend who joins", "REFER AND EARN", "#5b2a9d", "#2f6fe0", "🎁"],
  "banner-chilled": ["Chilled water,<br>at your door", "Ice-cold 20 L jars, same-day delivery", "SUMMER SPECIAL", "#0b5fa5", "#19b6d9", "❄️"],
  "banner-empty-jar": ["Return empty jars,<br>get money back", "Security deposit refunded instantly", "JAR RETURN", "#0d6b4f", "#1fa67a", "♻️"],
  "banner-subscribe": ["Weekly jar plan,<br>save 10%", "Fixed day, fixed time, zero hassle", "SUBSCRIBE", "#a43a12", "#e8801f", "📅"],
};

// ---- avatars (200x200) ----
const avatars = [["RS", "#1d6fd1"], ["PD", "#d6447a"], ["AG", "#1fa67a"], ["SR", "#e8801f"], ["SP", "#7a4fd6"]];
const avatar = (t, c) => `<body style="margin:0;width:200px;height:200px;background:${c};display:flex;align-items:center;justify-content:center;color:#fff;font-size:80px;font-weight:800;${font}">${t}</body>`;

(async () => {
  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage();
  const shot = async (name, html, w, h) => {
    await page.setViewport({ width: w, height: h });
    await page.setContent(html);
    await page.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 90 });
    console.log("wrote", name);
  };
  await shot("product-jar-single", product(jar(120), "20 L Water Jar", "Single jar, sealed", "#eaf6ff", "#cfe9fb"), 600, 600);
  await shot("product-jar-empty", product(jar(0), "Empty Jar", "Return and get deposit back", "#f3f6f9", "#e1e9f0"), 600, 600);
  await shot("product-bottle-single", product(bottle, "1 L Water Bottle", "Single bottle", "#eaf6ff", "#cfe9fb"), 600, 600);
  for (const [n, a] of Object.entries(banners)) await shot(n, banner(...a), 1200, 500);
  for (let i = 0; i < avatars.length; i++) await shot(`avatar-${i + 1}`, avatar(...avatars[i]), 200, 200);
  await browser.close();
})();

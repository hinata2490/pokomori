// capsule.html を規定サイズで開いて、Steam用の画像を書き出す
// 実行: PATH=/c/Users/kyada/kancopy-test/tools/node:$PATH node capsules.js
const puppeteer = require("C:/Users/kyada/kancopy-test/pokomori/node_modules/puppeteer-core");
const fs = require("fs"), http = require("http"), path = require("path");
const EXE = "C:/Users/kyada/kancopy-test/pokomori/node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe";
const ROOT = path.join(__dirname, "cap"), OUT = path.join(__dirname, "capsules");
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(fs.readFileSync(f));
}).listen(8797);
const SIZES = { header: [920, 430], small: [462, 174], main: [1232, 706], vertical: [748, 896], library: [600, 900], hero: [3840, 1240], logo: [1280, 720] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const br = await puppeteer.launch({ executablePath: EXE, headless: true });
  const pg = await br.newPage();
  for (const [k, [w, h]] of Object.entries(SIZES)) {
    await pg.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await pg.goto(`http://localhost:8797/capsule.html?k=${k}`, { waitUntil: "networkidle0" });
    await pg.waitForFunction(() => document.title === "ready");
    await pg.screenshot({ path: path.join(OUT, `${k}_${w}x${h}.png`), omitBackground: k === "logo" });
    console.log("saved", k);
  }
  await br.close(); srv.close();
})();

// Steamのストアページ用スクリーンショット（1920×1080）を撮る
// 実行: PATH=/c/Users/kyada/kancopy-test/tools/node:$PATH node shots.js
const puppeteer = require("C:/Users/kyada/kancopy-test/pokomori/node_modules/puppeteer-core");
const fs = require("fs"), http = require("http"), path = require("path");
const EXE = "C:/Users/kyada/kancopy-test/pokomori/node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe";
const ROOT = "C:/Users/kyada/simple-game-protos/gattai";
const OUT = path.join(__dirname, "shots");
// 撮影のときだけ、ゲームの中身に触れる入口を差し込む（元のファイルは変えない）
const HOOK = `
window.__D={start:m=>start(m),get g(){return g},get busy(){return busy},setSwapped:v=>{swapped=v},renderAll:()=>renderAll(),
  showPreview:c=>showPreview(c),setHover:c=>{hoverCell=c},place:c=>place(c),openShop:()=>openShop(),showTitle:()=>showTitle(),openDex:()=>openDex(),
  setBg:id=>{MS.use.bg=id;applyLook()},setDiff:d=>{diff=d},renderQueue:()=>renderQueue(),clearPreview:()=>clearPreview()};
`;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg" };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = path.join(ROOT, u === "/" ? "index.html" : u);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (f.endsWith("index.html")) { const s = body.toString("utf8"); const k = s.lastIndexOf("})();"); body = Buffer.from(s.slice(0, k) + HOOK + s.slice(k)); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(body);
}).listen(8798);
const URL = "http://localhost:8798/index.html";

// 盤面（6×6）。0=空き 1〜8=キャラ 20=イタズラ 23=ヒビイタズラ
// 14番に ヒノコ(4) を置くと ヒノコ3つ→アメジ→モコモ→レオン の3れんさ
const CHAIN = [
  1, 0, 3, 20, 0, 2,
  0, 1, 4, 2, 23, 0,
  2, 4, 0, 5, 0, 20,
  20, 3, 6, 0, 2, 3,
  0, 2, 0, 20, 5, 0,
  2, 0, 1, 3, 0, 6,
];
const OPP = [
  2, 1, 20, 3, 0, 1,
  0, 3, 2, 20, 1, 0,
  1, 20, 4, 2, 3, 2,
  3, 2, 0, 1, 20, 0,
  20, 1, 3, 5, 2, 1,
  0, 0, 2, 0, 0, 3,
];
const ME_CPU = [
  0, 1, 0, 2, 3, 0,
  2, 0, 3, 0, 1, 0,
  0, 4, 1, 0, 0, 2,
  1, 0, 0, 3, 5, 0,
  0, 2, 20, 0, 1, 0,
  3, 0, 1, 0, 0, 2,
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const br = await puppeteer.launch({ executablePath: EXE, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const pg = await br.newPage();
  await pg.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await pg.evaluateOnNewDocument(() => {
    const S = (k, v) => localStorage.setItem("pokomori_" + k, JSON.stringify(v));
    S("tutDone", 1); S("volBgm", 0); S("volSe", 0); S("bestSolo", 12480);
    S("dex", { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 20: 1, 23: 1 });
    S("shop2", { stars: 24, owned: { bg: ["hidamari", "forest", "sakura", "sweets"], bgm: ["genki", "nonbiri", "pyon", "yuuyake"], se: ["pon"] },
      use: { bg: "hidamari", bgm: "genki", se: "pon" }, day: { key: "", done: [], best: {} }, chal: [], best: {}, tot: { brokeT: 0, weeks: [], leonT: 0 } });
  });
  pg.on("pageerror", (e) => console.log("pageerror", e.message));
  await pg.goto(URL, { waitUntil: "networkidle0" });
  await pg.evaluate(() => document.fonts.ready);
  // 達成のお知らせは撮影の邪魔なので出さない
  await pg.addStyleTag({ content: "#toasts{display:none!important}" });
  await new Promise((r) => setTimeout(r, 1500));
  const shot = async (name) => { await pg.screenshot({ path: path.join(OUT, name + ".png") }); console.log("saved", name); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 1. タイトル
  await sleep(1200); await shot("01_title");

  // 2. エンドレス：置く前の予告（どこに置くと何になるか）
  const stage = async (bg, board, opts = {}) => {
    await pg.evaluate((bg, board, opts) => {
      const D = window.__D; D.setBg(bg); D.start(opts.mode || "solo");
      const g = D.g; board.forEach((v, i) => (g.P[0].b[i] = v));
      if (opts.opp) opts.opp.forEach((v, i) => (g.P[1].b[i] = v));
      g.turn = opts.turn || 63; g.P[0].score = opts.score || 8420; g.P[0].maxT = opts.maxT || 6;
      if (opts.oppScore) g.P[1].score = opts.oppScore;
      if (opts.hold) { g.P[0].hold = opts.hold; D.setSwapped(true); }
      D.renderAll();
    }, bg, board, opts);
    await sleep(2200); // 「スタート！」の表示が消えるまで待つ
  };
  await stage("forest", CHAIN, { hold: 4 });
  await pg.evaluate(() => { __D.setHover(14); __D.showPreview(14); });
  await sleep(500); await shot("02_preview");

  // 3. 3れんさでレオン誕生の瞬間（何コマか撮って良いものを選ぶ）
  await stage("sakura", CHAIN, { hold: 4 });
  await pg.evaluate(() => { __D.setHover(-1); __D.place(14); });
  await sleep(500);
  for (let k = 0; k < 24; k++) { await sleep(50); await shot("03_chain_" + String(k).padStart(2, "0")); }
  await sleep(2500);

  // 4. CPUたいせん
  await pg.evaluate(() => __D.setDiff("normal"));
  await stage("hidamari", ME_CPU, { mode: "cpu", opp: OPP, turn: 21, score: 1860, oppScore: 1420, maxT: 5 });
  await sleep(300); await shot("04_cpu");

  // 5. きせかえ
  await pg.evaluate(() => { __D.setBg("sweets"); __D.showTitle(); document.querySelector("#ovTitle").hidden = true; __D.openShop(); });
  await sleep(1500); await shot("05_shop");

  // 6. ずかん
  await pg.evaluate(() => { document.querySelector("#ovShop").hidden = true; __D.setBg("clouds"); __D.openDex(); });
  await sleep(1500); await shot("06_dex");

  await br.close(); srv.close();
})();

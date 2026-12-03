// Builds the CV PDF from src/data/cv.json with headless Chrome or Edge.
// Layout copies the original Word CV: A4, 1 inch margins, Century Gothic name, Calibri body, photo top right.
//
//   node scripts/cv/build.mjs            -> public/Manujan_Suryawanshi_CV.pdf (website copy, no phone or referees)
//   node scripts/cv/build.mjs --private  -> ../cv/Manujan_Suryawanshi_CV_full.pdf (adds phone + referees from ../cv/private.json)
//   add --html to also keep the generated HTML next to the PDF for checking.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const priv = process.argv.includes("--private");
const keepHtml = process.argv.includes("--html");
const cv = JSON.parse(readFileSync(join(site, "src/data/cv.json"), "utf8"));
const privatePath = resolve(site, "../cv/private.json");
const extra = priv ? JSON.parse(readFileSync(privatePath, "utf8")) : null;
const outPdf = priv ? resolve(site, "../cv/Manujan_Suryawanshi_CV_full.pdf") : join(site, "public/Manujan_Suryawanshi_CV.pdf");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const photo = pathToFileURL(join(site, "public/media/me/cv-photo.jpg")).href;

const contact = [cv.location, extra?.phone, cv.email].filter(Boolean).join(" | ");
const entries = (list) => list.map((e) => `<div class="entry"><h3>${esc(e.heading)}</h3><p>${rich(e.text)}</p></div>`).join("");
const refs = extra
  ? extra.references.map((r) => `<p><b>${esc(r.name)}</b> ${esc(r.role)}<br>${esc(r.contact)}</p>`).join("")
  : `<p>${esc(cv.referencesNote)}</p>`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(cv.name.join(" "))} CV</title>
<style>
@page { size: A4; margin: 72pt 72pt 40pt 72pt; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Calibri, Carlito, sans-serif; font-size: 12pt; line-height: 1.3; color: #545454; }
header { position: relative; min-height: 112.5pt; margin-bottom: 24pt; }
.photo { position: absolute; top: 0; right: 0; width: 98.2pt; height: 112.5pt; object-fit: cover; }
h1 { font-family: "Century Gothic", "URW Gothic", sans-serif; font-weight: 400; font-size: 27.8pt; line-height: 34pt; color: #747474; }
.title { margin-top: 15pt; font-weight: 700; font-style: italic; }
h2 { font-size: 12.8pt; font-weight: 700; color: #262626; margin: 10pt 0 4pt; break-after: avoid; }
header + section h2 { margin-top: 0; }
h3 { font-size: 12pt; font-weight: 700; margin: 4pt 0 0; break-after: avoid; }
p { text-align: justify; }
b { font-weight: 700; }
a { color: inherit; text-decoration: underline; }
.entry { margin-bottom: 4pt; }
.entry h3 + p { orphans: 3; widows: 3; }
section:nth-of-type(5) .entry { break-inside: avoid; }
.links p { text-align: left; }
ul { list-style: none; }
li { position: relative; padding-left: 39pt; text-align: left; }
li::before { content: "\\2022"; position: absolute; left: 18pt; }
.refs p { font-size: 11.2pt; text-align: left; line-height: 1.3; }
.refs { break-inside: avoid; }
</style></head><body>
<header>
  <img class="photo" src="${photo}" alt="">
  <h1>${cv.name.map(esc).join("<br>")}</h1>
  <p class="title">${esc(cv.title)}</p>
  <p>${esc(contact)}</p>
</header>
<section class="links"><h2>Portfolio Links:</h2>
  ${cv.links.map((l) => `<p><b>${esc(l.label)}:</b> <a href="${l.url}">${esc(l.url)}</a></p>`).join("")}
</section>
<section><h2>Summary:</h2><p>${rich(cv.summary)}</p></section>
<section><h2>Technical Skills:</h2>
  ${cv.skills.map((s) => `<div class="entry"><h3>${esc(s.group)}:</h3><p>${rich(s.items)}</p></div>`).join("")}
</section>
<section><h2>Experience:</h2>${entries(cv.experience)}</section>
<section><h2>Projects:</h2>${entries(cv.projects)}</section>
<section><h2>Freelance:</h2>${entries(cv.freelance)}</section>
<section><h2>Education:</h2><ul>${cv.education.map((e) => `<li><b>${esc(e.degree)} -</b> ${esc(e.rest)}</li>`).join("")}</ul></section>
<section class="refs"><h2>${extra ? "Ref:" : "References:"}</h2>${refs}</section>
</body></html>`;

const browser = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p));
if (!browser) throw new Error("No Chrome or Edge found. Set CHROME to its path.");

const dir = mkdtempSync(join(tmpdir(), "cv-"));
const htmlPath = keepHtml ? outPdf.replace(/\.pdf$/, ".html") : join(dir, "cv.html");
writeFileSync(htmlPath, html);
execFileSync(browser, [
  "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
  `--user-data-dir=${join(dir, "profile")}`, `--print-to-pdf=${outPdf}`, pathToFileURL(htmlPath).href,
], { stdio: "ignore" });
const pages = (readFileSync(outPdf, "latin1").match(/\/Type\s*\/Page(?!s)/g) || []).length;
console.log(`${outPdf}  (${pages} page${pages === 1 ? "" : "s"})`);

#!/usr/bin/env node
/* ============================================================
   Build: verschlüsselte Fassung der Lernseite erzeugen
   ------------------------------------------------------------
   Bündelt jede Seite unter src/*.html samt CSS und JS zu EINEM
   Dokument, verschlüsselt sie mit AES-256-GCM (Schlüssel via
   PBKDF2-SHA256) und schreibt die öffentliche Fassung mit gleichem
   Dateinamen in den Projekt-Root.

   Alle Seiten eines Builds teilen sich ein Salt. Der abgeleitete
   Schlüssel wird nach dem Login in der Browsersitzung gehalten,
   damit beim Wechsel zwischen den Sektionen kein erneutes Passwort
   nötig ist.

   Ohne das richtige Passwort enthält die Ausgabedatei nur
   Chiffretext – weder Kapiteltexte noch Quizantworten sind
   im Quelltext lesbar.

   Nutzung:
     node build.mjs                 (Passwort aus PAGE_PASSWORD
                                     oder interaktiver Eingabe)
     PAGE_PASSWORD='geheim' node build.mjs
   ============================================================ */

import { readFile, writeFile, readdir } from "node:fs/promises";
import { pbkdf2Sync, randomBytes, createCipheriv } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, "src");

const ITERATIONS = 310000;          // PBKDF2-Runden – bremst Offline-Angriffe
const TITLE = "Rewired – Lernkurs";

/* ---------- 1. Quelle bündeln ---------- */

async function bundle(file) {
  let html = await readFile(join(SRC, file), "utf8");

  // <link rel="stylesheet" href="assets/…"> → <style>…</style>
  const cssRefs = [...html.matchAll(/<link[^>]+href="(assets\/[^"]+\.css)"[^>]*>/g)];
  for (const [tag, href] of cssRefs) {
    const css = await readFile(join(SRC, href), "utf8");
    html = html.replace(tag, "<style>\n" + css + "\n</style>");
  }

  // <script src="assets/…"></script> → <script>…</script>
  const jsRefs = [...html.matchAll(/<script[^>]+src="(assets\/[^"]+\.js)"[^>]*><\/script>/g)];
  for (const [tag, src] of jsRefs) {
    const js = await readFile(join(SRC, src), "utf8");
    html = html.replace(tag, "<script>\n" + js + "\n</script>");
  }

  const leftovers = html.match(/(?:href|src)="assets\/[^"]+"/g);
  if (leftovers) {
    console.warn("⚠️  " + file + ": nicht eingebettete Verweise:", leftovers.join(", "));
  }
  return html;
}

/* ---------- 2. Verschlüsseln ---------- */

function encrypt(plaintext, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  // WebCrypto erwartet das Auth-Tag am Ende des Chiffretexts
  const data = Buffer.concat([body, cipher.getAuthTag()]);
  return { iv: iv.toString("base64"), data: data.toString("base64") };
}

/* ---------- 3. Login-Seite erzeugen ---------- */

function page({ salt, iv, data }, title) {
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<style>
  :root{--bg:#f6f7f9;--card:#fff;--text:#14181f;--soft:#4a5462;--mute:#737f8f;
        --line:#dfe3ea;--accent:#1f3a93;--red:#b0202f;--redbg:#fdecee}
  @media (prefers-color-scheme:dark){
    :root{--bg:#0e1116;--card:#161b22;--text:#e9edf3;--soft:#b3bdcb;--mute:#8b96a5;
          --line:#2a323d;--accent:#7d9bff;--red:#ff8f9b;--redbg:#3a1c21}
  }
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;
       background:var(--bg);color:var(--text);line-height:1.6;
       font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
  .card{width:100%;max-width:400px;background:var(--card);border:1px solid var(--line);
        border-radius:16px;padding:30px 28px;
        box-shadow:0 2px 4px rgba(16,24,40,.06),0 24px 48px -24px rgba(16,24,40,.3)}
  .eyebrow{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;
           color:var(--red);margin-bottom:10px}
  h1{margin:0 0 6px;font-size:22px;letter-spacing:-.02em}
  p.sub{margin:0 0 22px;color:var(--mute);font-size:14.5px}
  label{display:block;font-size:12.5px;font-weight:650;color:var(--soft);margin-bottom:6px}
  input{width:100%;padding:11px 13px;font-size:16px;font-family:inherit;color:var(--text);
        background:var(--bg);border:1.5px solid var(--line);border-radius:10px}
  input:focus{outline:none;border-color:var(--accent)}
  button{width:100%;margin-top:14px;padding:12px;font-size:15px;font-weight:650;
         font-family:inherit;color:#fff;background:var(--accent);border:0;border-radius:10px;
         cursor:pointer}
  button:hover{filter:brightness(1.08)}
  button:disabled{opacity:.6;cursor:progress}
  .remember{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13.5px;
            color:var(--soft);cursor:pointer}
  .remember input{width:auto;accent-color:var(--accent)}
  .err{display:none;margin-top:14px;padding:10px 12px;border-radius:9px;
       background:var(--redbg);color:var(--red);font-size:14px;font-weight:600}
  .err.show{display:block}
  .foot{margin-top:20px;font-size:12px;color:var(--mute);line-height:1.5}
</style>
</head>
<body>
<main class="card">
  <div class="eyebrow">Lernkurs</div>
  <h1>Rewired</h1>
  <p class="sub">Dieser Lernkurs ist passwortgeschützt.</p>

  <form id="f" autocomplete="on">
    <label for="pw">Passwort</label>
    <input id="pw" type="password" name="password" autocomplete="current-password" autofocus required>
    <label class="remember"><input id="rm" type="checkbox"> Auf diesem Gerät merken</label>
    <button id="go" type="submit">Öffnen</button>
  </form>

  <div class="err" id="err"></div>
  <p class="foot">Die Inhalte sind verschlüsselt gespeichert und werden erst im Browser entschlüsselt.</p>
</main>

<script>
(function () {
  "use strict";
  var SALT = "${salt}", IV = "${iv}", DATA = "${data}", ITER = ${ITERATIONS};
  var STORE = "rewired-key";

  var form = document.getElementById("f");
  var input = document.getElementById("pw");
  var remember = document.getElementById("rm");
  var button = document.getElementById("go");
  var err = document.getElementById("err");

  function b64(str) {
    var bin = atob(str), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function fail(msg) {
    err.textContent = msg;
    err.classList.add("show");
    button.disabled = false;
    button.textContent = "Öffnen";
    input.select();
  }

  function toB64(buf) {
    var bytes = new Uint8Array(buf), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  /* Gespeicherter Schlüssel: "salt:keyBase64" – gilt nur für diesen Build */
  function savedKey() {
    var v = null;
    try { v = sessionStorage.getItem(STORE) || localStorage.getItem(STORE); } catch (e) {}
    if (!v || v.indexOf(SALT + ":") !== 0) return null;
    return v.slice(SALT.length + 1);
  }

  function storeKey(raw, persist) {
    var v = SALT + ":" + raw;
    try {
      sessionStorage.setItem(STORE, v);
      if (persist) localStorage.setItem(STORE, v);
    } catch (e) {}
  }

  function forgetKey() {
    try { sessionStorage.removeItem(STORE); localStorage.removeItem(STORE); } catch (e) {}
  }

  function deriveRaw(password) {
    return crypto.subtle
      .importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"])
      .then(function (base) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", salt: b64(SALT), iterations: ITER, hash: "SHA-256" }, base, 256
        );
      })
      .then(toB64);
  }

  function decryptWith(raw) {
    return crypto.subtle
      .importKey("raw", b64(raw), { name: "AES-GCM" }, false, ["decrypt"])
      .then(function (key) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(IV) }, key, b64(DATA));
      })
      .then(function (buf) { return new TextDecoder().decode(buf); });
  }

  function render(html) {
    // Erst ersetzen, wenn das Login-Dokument fertig geladen ist –
    // sonst würde document.write in den laufenden Parser schreiben.
    function go() {
      document.open();
      document.write(html);
      document.close();
    }
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go);
  }

  function unlock(password, persist) {
    button.disabled = true;
    button.textContent = "Entschlüssele …";
    err.classList.remove("show");

    var raw;
    deriveRaw(password).then(function (r) {
      raw = r;
      return decryptWith(raw);
    }).then(function (html) {
      storeKey(raw, persist);
      render(html);
    }).catch(function () {
      fail("Falsches Passwort.");
    });
  }

  if (!window.crypto || !crypto.subtle) {
    fail("Dieser Browser unterstützt keine Web Crypto API. Bitte einen aktuellen Browser verwenden – oder die Seite über HTTPS aufrufen.");
    return;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!input.value) return;
    unlock(input.value, remember.checked);
  });

  // Bereits entsperrt (Sitzung oder „merken“): direkt anzeigen
  var known = savedKey();
  if (known) {
    document.body.style.visibility = "hidden";
    decryptWith(known).then(render).catch(function () {
      forgetKey();
      document.body.style.visibility = "";
    });
  }
})();
</script>
</body>
</html>
`;
}

/* ---------- 4. Ablauf ---------- */

async function askPassword() {
  if (process.env.PAGE_PASSWORD) return process.env.PAGE_PASSWORD;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Passwort für die Seite: ");
  rl.close();
  return answer;
}

const password = await askPassword();
if (!password) {
  console.error("Kein Passwort angegeben – Abbruch.");
  process.exit(1);
}

const files = (await readdir(SRC)).filter(function (f) { return f.endsWith(".html"); }).sort();
const salt = randomBytes(16);
const key = pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256");
const kb = function (n) { return (n / 1024).toFixed(1).padStart(6) + " kB"; };

for (const file of files) {
  const plaintext = await bundle(file);
  const enc = encrypt(plaintext, key);
  const title = (plaintext.match(/<title>([^<]*)<\/title>/) || [, TITLE])[1].split("|")[0].trim();
  const out = page({ salt: salt.toString("base64"), iv: enc.iv, data: enc.data }, title);
  await writeFile(join(ROOT, file), out, "utf8");
  console.log("✅ " + file.padEnd(16) + kb(Buffer.byteLength(plaintext)) + " → " + kb(Buffer.byteLength(out)));
}
console.log("   PBKDF2-Runden: " + ITERATIONS.toLocaleString("de-DE") + " · " + files.length + " Seiten");

{
const $ = i => document.getElementById(i), CHIAVE = "ddl-1", F = $("foglio"), sug = $("sug");
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
// Frasi ricorrenti nelle note; quelle con lo spazio finale vanno completate.
const FRASI = ["Troupe sul set. Ci prepariamo a girare la scena ", "Attori sul set. Vengono microfonati.", "Facciamo una prova con gli attori.", "Facciamo una prova con le macchine.", "Iniziamo a girare.", "Riprendiamo a girare.", "Giriamo ", "Passiamo alle strette.", "Passiamo al controcampo.", "Ribaltiamo il campo.", "Scena chiusa. Passiamo alla ", "Fine riprese."];
// A: tutti i film { film: [...], attivo }. S: il film aperto. g: la giornata aperta.
let A, S, g, timer;

// ---- salvataggio
function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(A)); } catch { avvisa("Questo browser non riesce a salvare. Prima di chiudere, usa ⋯ e “Salva una copia di tutto”."); } }
function leggiSalvato() { try { return JSON.parse(localStorage.getItem(CHIAVE)); } catch { return null; } }
const filmValido = d => d && typeof d.giorni === "object" && d.giorni && Object.values(d.giorni).every(x => Array.isArray(x.min) && Array.isArray(x.note) && Array.isArray(x.att)) && Array.isArray(d.cast) && d.scene && typeof d.scene === "object";
// Accetta sia tutti i film sia un film solo (il file dei dati di una produzione)
function comeArchivio(d) {
  if (filmValido(d)) return { film: [d], attivo: 0 };
  return d && Array.isArray(d.film) && d.film.length && d.film.every(filmValido) ? { film: d.film, attivo: d.film[d.attivo] ? d.attivo : 0 } : null;
}
const titolo = f => { const n = ordineGiorni(f).pop(); return (f.giorni[n]?.titolo || "").trim() || "Senza titolo"; };
function usa(a) {
  A = a; S = A.film[A.attivo];
  if (!ordineGiorni(S).length) { const x = giornoNuovo(S, isoLocale(new Date())); S.giorni[x.n] = x.g; }
  if (!S.giorni[S.aperta]) S.aperta = ordineGiorni(S).pop();
  disegna();
}
// Per i tasti "Annulla": rimette tutto com'era
function annullabile() { const prima = JSON.stringify(A); return () => { usa(JSON.parse(prima)); salva(); }; }

function avvisa(t, tasto, fai) {
  clearTimeout(timer); const a = $("avviso"); a.textContent = t; a.hidden = false;
  if (tasto) { const b = document.createElement("button"); b.textContent = tasto; b.onclick = () => { a.hidden = true; fai(); }; a.append(b); }
  timer = setTimeout(() => a.hidden = true, tasto ? 12000 : 6000);
}

// ---- disegno del foglio
const leggi = k => k.split(".").reduce((o, p) => o?.[p], g) ?? "";
function scrivi(k, v) { const p = k.split("."), u = p.pop(); p.reduce((o, q) => o[q] ??= {}, g)[u] = v; }
// tipo: ora, min, num oppure niente (testo libero)
const campo = (k, tipo = "", nome = "") => `<input id="f-${k.replace(/\./g, "-")}" data-k="${k}" data-t="${tipo}" value="${esc(leggi(k))}" aria-label="${esc(nome)}" autocomplete="off" ${tipo ? 'inputmode="numeric" autocorrect="off"' : 'autocapitalize="sentences"'} enterkeyhint="next">`;
const area = (k, nome = "") => `<textarea rows="1" id="f-${k.replace(/\./g, "-")}" data-k="${k}" aria-label="${esc(nome)}" enterkeyhint="next">${esc(leggi(k))}</textarea>`;
const orari = k => `<td>${campo(k + ".c", "ora", "Chiamati")}<td>${campo(k + ".l", "ora", "Licenziati")}`;
const rigaAtt = i => `<tr data-r="att"><td><div class="num"><i>${i + 1}.</i>${campo(`att.${i}.n`, "", "Attore " + (i + 1))}</div>${orari("att." + i)}`;
const rigaGen = (l, i) => `<tr data-r="${l}"><td>${area(`${l}.${i}.t`, l === "gen" ? "Generici" : "Figurazioni speciali")}${orari(l + "." + i)}`;
const rigaNota = i => `<div data-i="${i}">${campo(`note.${i}.o`, "ora", "Ora")}${area(`note.${i}.t`, "Nota")}</div>`;
const ripeti = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

function disegna() {
  g = S.giorni[S.aperta];
  for (const l of ["att", "gen", "fs", "note"]) g[l] = g[l].filter(x => x && Object.values(x).some(Boolean));
  if (!g.note.length) g.note.push({ o: "", t: "" });
  const nn = ordineGiorni(S), i = nn.indexOf(S.aperta), daIeri = !!S.giorni[S.aperta - 1];
  $("scelta").innerHTML = nn.slice().reverse().map(n => `<option value="${n}">N° ${n} · ${esc(dataIt(S.giorni[n].data))}</option>`).join("");
  $("scelta").value = S.aperta; $("prima").disabled = i < 1; $("dopo").disabled = i === nn.length - 1;
  const h = (nome, k) => `<label><span>${nome}</span>${campo(k, "", nome)}</label>`;
  const d = (nome, k, t) => `<label class="l"><span>${nome}</span>${campo(k, t, nome)}</label>`;
  const tab = (titolo, k, prec, tipo, ultimo) => `<table class="n"><caption>${titolo}</caption><thead><tr><td><th>Precedente<th>Odierno<th>Totale episodio</thead><tbody>${ripeti(episodi(S), e => `<tr><th>${nomeEpisodio(S, e)}${daIeri ? `<td class="calc" id="${prec}${e}">` : `<td>${campo(prec + "." + e, tipo, "Precedente episodio " + (e + 1))}`}<td>${campo(k + "." + e, tipo, titolo + " odierno episodio " + (e + 1))}<td class="calc" id="${k}T${e}">`)}</tbody><tfoot><tr><th>${ultimo}${ripeti(3, c => `<td class="calc" id="${k}S${c}">`)}</tfoot></table>`;
  const ex = (nome, k) => `<label>${nome}:${area(k, nome)}</label>`;
  F.innerHTML = `<h1>DIARIO DI LAVORAZIONE</h1><div class="c">
<div><label class="tit"><b>“${campo("titolo", "", "Titolo del film")}”</b></label><label class="tit"><span>N°</span>${campo("n", "num", "Numero giornata")}</label></div>
<div>${h("Regia:", "regia")}<label class="l"><span>Data:</span><input type="date" id="f-data" data-k="data" value="${esc(g.data)}"></label></div>
<div>${h("Org.Gen:", "org")}${d("Convocazione:", "conv", "ora")}</div><div>${h("Dir. Fotografia:", "dop")}${d("Pausa:", "pausa")}</div>
<div>${h("Fonico:", "fonico")}${d("Fine riprese:", "fine", "ora")}</div><div>${h("Seg. Edizione:", "seg")}<label></label></div>
<div class="una">${h("Ambiente:", "amb")}</div><div class="una">${h("Location:", "loc")}</div></div>
${tab("MINUTAGGIO", "min", "pm", "min", "Minutaggio totale")}${tab("INQUADRATURE", "inq", "pi", "num", "Inquadrature totali")}
<div class="scene"><label><span>Scene previste:</span>${area("previste", "Scene previste")}</label><label><span>Scene girate:</span>${area("girate", "Scene girate")}</label><label><span>Scene non girate/Scene assorbite:</span>${area("nongirate", "Scene non girate")}</label></div>
<div class="due"><table><thead><tr><th>Attori<th>Chiamati<th>Licenziati</thead><tbody id="att">${ripeti(Math.max(12, g.att.length + 1), rigaAtt)}</tbody></table>
<table><thead><tr><th>Generici<th>Chiamati<th>Licenziati</thead><tbody id="gen">${ripeti(Math.max(6, g.gen.length + 1), i => rigaGen("gen", i))}</tbody>
<tbody><tr><td colspan="3"><div class="lab">Figurazioni Speciali:&nbsp;<output id="speciali"></output></div></tbody><tbody id="fs">${ripeti(Math.max(3, g.fs.length + 1), i => rigaGen("fs", i))}</tbody>
<tbody><tr><td><div class="lab"><span>Minori:</span>${campo("minori.t", "", "Minori")}</div>${orari("minori")}<tr><td colspan="3"><div class="lab"><span>Totale:</span>${campo("totale", "num", "Totale persone")}</div></tbody></table></div>
<div class="extra">${ex("Attori convocati e non utilizzati", "nonusati")}${ex("Controfigure/acrobati", "controfigure")}${ex("Mezzi di scena", "mezzi")}${ex("Effetti speciali", "effetti")}${ex("Fabbisogno tecnico supplementare", "fabbisogno")}${ex("Animali", "animali")}${ex("Persona giornaliero/aggiunti", "aggiunti")}${ex("Note", "altre")}</div>
<h2>NOTE DI LAVORAZIONE<br><span id="dataNote"></span></h2><div id="note">${g.note.map((_, i) => rigaNota(i)).join("")}</div>`;
  $("f-n").value = S.aperta;
  $("f-titolo").placeholder = "Titolo"; largoTitolo();
  $("film").replaceChildren(...A.film.map((f, j) => { const b = document.createElement("button"); b.textContent = (j === A.attivo ? "✓ " : "") + titolo(f); b.onclick = () => { A.attivo = j; usa(A); salva(); scrollTo(0, 0); }; return b; }));
  if (A.film.length < 2) $("film").replaceChildren();
  chiudiSug(); aggiorna(); F.querySelectorAll("textarea").forEach(alza);
  F.querySelectorAll("[data-t]").forEach(e => e.dataset.t && controlla(e));
}
const largoTitolo = () => { const e = $("f-titolo"); e.style.width = Math.max(6, e.value.length * 1.05 + 1.5) + "ch"; };
function alza(e) { e.style.height = "0"; e.style.height = e.scrollHeight + "px"; }

// Riscrive solo ciò che è calcolato: non tocca mai il campo in cui si sta scrivendo
function aggiorna() {
  const r = calcola(S, S.aperta), t = (i, v) => { if ($(i)) $(i).textContent = v; };
  for (let e = 0; e < episodi(S); e++) {
    const m = r.min[e], q = r.inq[e], s = r.perEpisodio[e].join("-");
    if (r.daIeri) { t("pm" + e, m.prec ? mmss(m.prec) : ""); t("pi" + e, q.prec || ""); }
    t("minT" + e, m.tot ? mmss(m.tot) : ""); t("inqT" + e, q.tot || "");
    $("f-min-" + e).placeholder = $("f-inq-" + e).placeholder = s && "sc. " + s;
  }
  for (let c = 0; c < 3; c++) { t("minS" + c, r.minTot[c] ? mmss(r.minTot[c]) : ""); t("inqS" + c, r.inqTot[c] || ""); }
  t("speciali", r.speciali || ""); t("dataNote", dataIt(g.data));
  $("f-totale").placeholder = r.persone || "";
  F.querySelectorAll('[data-k$=".l"]').forEach(e => { const x = leggi(e.dataset.k.slice(0, -2)); e.placeholder = x && (x.n || x.t) ? g.fine : ""; });
}

// ---- scrittura
const formati = { ora: leggiOra, min: v => { const a = leggiMinuti(v); return a && scriviMinuti(a); }, num: v => /^\d*$/.test(v.trim()) ? v.trim() : null };
function controlla(e) {
  const v = formati[e.dataset.t](e.value); e.classList.toggle("err", v === null);
  e.setAttribute("aria-invalid", v === null); return v;
}
F.addEventListener("input", ev => {
  const e = ev.target, k = e.dataset.k, t = e.dataset.t; if (!k || k === "n") return;
  if (e.tagName === "TEXTAREA") { if (/\n/.test(e.value) && !k.startsWith("note")) e.value = e.value.replace(/\n/g, " "); alza(e); }
  if (t === "min" && ev.inputType === "deleteContentBackward" && e.selectionStart === e.value.length) { const v = minutiVivi(e.value, true); if (v !== e.value) e.value = v; }
  if (/^insert/.test(ev.inputType || "") && !ev.isComposing && e.selectionStart === e.value.length) {
    const oraNota = k.match(/^note\.(\d+)\.o$/), resto = oraNota && e.value.match(/^([\d:.,-]*)([^\d:.,-][^]*)$/);
    if (resto) return passaAlTesto(oraNota[1], resto[1], resto[2]);
    const f = { ora: duePuntiOra, min: minutiVivi }[t], v = f ? f(e.value) : e.value;
    if (v !== e.value) e.value = v;
  }
  scrivi(k, e.value); e.classList.remove("err"); delete S.bozza;
  if (k === "titolo") { for (const d of Object.values(S.giorni)) d.titolo = e.value; largoTitolo(); }
  if (/^note\.\d+\.t$/.test(k) && e.selectionStart === e.value.length) nota(e);
  // Quando si scrive nell'ultima riga ne compare un'altra
  const tr = e.closest("tr[data-r]");
  if (tr && !tr.nextElementSibling && e.value) { const l = tr.dataset.r, b = tr.parentNode; b.insertAdjacentHTML("beforeend", l === "att" ? rigaAtt(b.rows.length) : rigaGen(l, b.rows.length)); }
  aggiorna(); salva(); suggerisci(e);
});
F.addEventListener("change", ev => {
  const e = ev.target, k = e.dataset.k, t = e.dataset.t; if (!k) return;
  if (t) {
    const v = controlla(e);
    if (v === null) { avvisa({ ora: "Orario non chiaro. Scrivi solo le cifre, per esempio 930 per le 09:30.", min: "Minutaggio non chiaro. Scrivi solo le cifre: 48 sono 48 secondi, 123 è 1’23”. Metti uno spazio tra una scena e l’altra.", num: "Qui va solo un numero." }[t]); return; }
    e.value = v; if (k === "n") return cambiaNumero(+v); scrivi(k, v);
  }
  if (k === "data") { const o = $("scelta").selectedOptions[0]; o.textContent = `N° ${S.aperta} · ${dataIt(g.data)}`; }
  if (/^note\.\d+\.t$/.test(k)) nota(e);
  aggiorna(); salva();
});
function cambiaNumero(n) {
  if (n === S.aperta) return;
  if (!n || S.giorni[n]) { $("f-n").value = S.aperta; return avvisa(n ? `La giornata ${n} esiste già.` : "Scrivi il numero della giornata."); }
  S.giorni[n] = g; delete S.giorni[S.aperta]; S.aperta = n; salva(); disegna();
}
// Nell'ora di una nota, uno spazio o una lettera portano al testo
function passaAlTesto(i, ora, resto) {
  const o = $(`f-note-${i}-o`), t = $(`f-note-${i}-t`), v = resto.trimStart(); delete S.bozza;
  o.value = duePuntiOra(ora); const pronta = controlla(o);
  if (pronta === null) avvisa("Orario non chiaro. Scrivi solo le cifre, per esempio 930 per le 09:30."); else o.value = pronta;
  scrivi(`note.${i}.o`, o.value);
  if (v) { t.value = t.value ? t.value + " " + v : v[0].toUpperCase() + v.slice(1); scrivi(`note.${i}.t`, t.value); alza(t); }
  t.focus(); t.setSelectionRange(t.value.length, t.value.length); salva(); suggerisci(t);
}
// "1552 Giriamo..." -> l'ora va al suo posto. Un numero come 343 resta: è una scena.
function nota(e) {
  const i = e.dataset.k.split(".")[1], m = e.value.match(/^\s*(\d{1,2}[:.]\d{2}|\d{4}|[6-9]\d{2})\s+/), o = m && leggiOra(m[1]);
  if (o) { e.value = e.value.slice(m[0].length); scrivi(`note.${i}.t`, e.value); scrivi(`note.${i}.o`, o); $(`f-note-${i}-o`).value = o; controlla($(`f-note-${i}-o`)); alza(e); }
  const x = g.note[i];
  if (x && /^fine riprese\.?$/i.test(x.t.trim()) && x.o && !g.fine && leggiOra(x.o)) { g.fine = $("f-fine").value = leggiOra(x.o); avvisa(`Fine riprese: ${g.fine}, scritto anche in alto.`); }
}
const adesso = () => { const d = new Date(); return isoLocale(d) === g.data ? String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") : ""; };
function ridisegnaNote(i, dove) {
  $("note").innerHTML = g.note.map((_, j) => rigaNota(j)).join(""); $("note").querySelectorAll("textarea").forEach(alza);
  const c = $(`f-note-${i}-${dove}`); c.focus(); c.setSelectionRange(c.value.length, c.value.length);
}
F.addEventListener("keydown", ev => {
  const e = ev.target, k = e.dataset.k || "", m = k.match(/^note\.(\d+)\.(.)$/);
  if (ev.isComposing) return;
  if (ev.key === "Enter") {
    ev.preventDefault();
    if (m && m[2] === "t") {
      const i = +m[1]; nota(e); if (!g.note[i].t && !g.note[i].o) return;
      const o = adesso(); g.note.splice(i + 1, 0, { o, t: "" }); salva(); aggiorna(); return ridisegnaNote(i + 1, o ? "t" : "o");
    }
    const tutti = [...F.querySelectorAll("input,textarea")]; tutti[tutti.indexOf(e) + 1]?.focus();
  } else if (ev.key === "Backspace" && m && m[2] === "t" && !e.value && g.note.length > 1) {
    ev.preventDefault(); const i = +m[1]; g.note.splice(i, 1); salva(); ridisegnaNote(Math.max(0, i - 1), "t");
  } else if (ev.key === "Escape") chiudiSug();
});

// ---- suggerimenti: si toccano se servono, si ignorano se no
function chiudiSug() { sug.hidden = true; sug.replaceChildren(); }
// Prima il cast in ordine di ID del PdL, poi chi è stato aggiunto a mano nelle giornate
function attoriNoti() {
  const v = new Set(S.cast); for (const n of ordineGiorni(S)) for (const a of S.giorni[n].att) if (a?.n && n !== S.aperta) v.add(a.n);
  return [...v];
}
const semplice = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function voci(e) {
  const k = e.dataset.k || "", q = semplice(e.value.trim());
  if (/^att\.\d+\.n$/.test(k)) {
    const gia = new Set(g.att.map(a => a?.n)); 
    return attoriNoti().filter(a => !gia.has(a) && semplice(a).split(" ").concat(semplice(a)).some(p => p.startsWith(q))).slice(0, 8).map(a => [a, a]);
  }
  if (k === "girate" && !q && g.previste) return [["Come previste", g.previste]];
  if (k === "nongirate" && !q && g.previste && g.girate) { const m = calcola(S, S.aperta).mancanti.join("-") || "Nessuna"; return [[m, m]]; }
  if (/^note\.\d+\.t$/.test(k)) {
    if (/(scena|alla) $/i.test(e.value)) { const l = scene(g.previste); return l.map(s => [s, e.value + s + "."]); }
    const mie = new Map(); for (const f of A.film) for (const d of Object.values(f.giorni)) for (const x of d.note) if (x?.t && x !== g.note[k.split(".")[1]]) mie.set(x.t, 1);
    const tutte = q ? [...new Set([...FRASI, ...mie.keys()])].filter(f => semplice(f).startsWith(q) && f.trim() !== e.value.trim()).slice(0, 6) : FRASI;
    return tutte.map(f => [f.endsWith(" ") ? f + "…" : f, f]);
  }
  return [];
}
function suggerisci(e) {
  const v = voci(e); if (!v.length) return chiudiSug();
  sug.replaceChildren(...v.map(([nome, val]) => { const b = document.createElement("button"); b.textContent = nome; b.tabIndex = -1; b.onclick = () => {
    e.value = val; e.focus(); e.setSelectionRange?.(val.length, val.length); e.dispatchEvent(new Event("input", { bubbles: true })); if (/[^ ]$/.test(val)) { if (!/^note/.test(e.dataset.k)) chiudiSug(); else { nota(e); aggiorna(); salva(); chiudiSug(); } }
  }; return b; }));
  sug.hidden = false; const r = e.getBoundingClientRect();
  sug.style.top = r.bottom + scrollY + 4 + "px"; sug.style.left = Math.max(12, Math.min(r.left, innerWidth - sug.offsetWidth - 12)) + "px";
}
sug.addEventListener("pointerdown", ev => ev.preventDefault()); sug.addEventListener("mousedown", ev => ev.preventDefault());
F.addEventListener("focusin", ev => {
  const e = ev.target, m = (e.dataset.k || "").match(/^note\.(\d+)\.t$/);
  if (m && !g.note[m[1]].o && !e.value) { const o = adesso(); if (o) { g.note[m[1]].o = $(`f-note-${m[1]}-o`).value = o; } }
  if (e.dataset.t) e.select?.(); suggerisci(e);
});
F.addEventListener("focusout", chiudiSug);

// ---- barra in alto
const apri = n => { S.aperta = n; salva(); disegna(); scrollTo(0, 0); };
const accanto = d => { const nn = ordineGiorni(S); apri(nn[nn.indexOf(S.aperta) + d]); };
$("prima").onclick = () => accanto(-1); $("dopo").onclick = () => accanto(1); $("scelta").onchange = e => apri(+e.target.value);
$("nuova").onclick = () => { const x = giornoNuovo(S, isoLocale(new Date())); S.giorni[x.n] = x.g; apri(x.n); avvisa(`Giornata ${x.n} pronta. Quelle di prima restano salvate.`); };
const menu = v => { $("menu").hidden = !v; $("altro").setAttribute("aria-expanded", v); };
$("altro").onclick = e => { e.stopPropagation(); menu($("menu").hidden); }; document.addEventListener("click", () => menu(false));

const scaricaClaude = self.claude?.use ? claude.use("downloads").catch(() => null) : null;
async function consegna(blob, nome) {
  const f = new File([blob], nome, { type: blob.type });
  try {
    if (matchMedia("(any-pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
  } catch (x) { if (x.name === "AbortError") return; }
  try {
    const d = scaricaClaude && await scaricaClaude;
    if (d) return void await d.save({ filename: nome, data: blob });
    if (self.claude?.use) return avvisa("Da qui il file non si può scaricare. Apri la pagina con l’account a cui è condivisa.");
  } catch { return avvisa("Il file non è stato salvato. Tocca di nuovo PDF per riprovare."); }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$("pdf").onclick = () => {
  document.activeElement?.blur(); const e = F.querySelector(".err");
  if (e) { e.scrollIntoView({ block: "center" }); return avvisa("Prima del PDF, correggi il campo in rosso."); }
  let b; try { b = creaPdf(S, S.aperta); } catch (x) { console.error(x); return avvisa("Non riesco a creare il PDF. I dati sono salvati: ricarica la pagina e riprova."); }
  consegna(b, `DDL ${dataIt(g.data)}.pdf`);
};
$("salva").onclick = () => consegna(new Blob([JSON.stringify(A)], { type: "application/json" }), `DDL copia ${dataIt(isoLocale(new Date()))}.json`);
const formFilm = v => { $("nuovoFilm").hidden = !v; if (v) { $("nuovoFilm").reset(); $("nuovoFilm").scrollIntoView({ block: "center" }); $("nfTitolo").focus(); } };
$("nuovoFilmApri").onclick = $("iniziaFilm").onclick = () => formFilm(true); $("nfAnnulla").onclick = () => formFilm(false);
$("nuovoFilm").onsubmit = ev => {
  ev.preventDefault(); const t = $("nfTitolo").value.trim(), e = +$("nfEpisodi").value;
  if (!t) { $("nfTitolo").focus(); return avvisa("Scrivi il titolo del film."); }
  if (!Number.isInteger(e) || e < 1 || e > 30) { $("nfEpisodi").focus(); return avvisa("Il numero di episodi va da 1 a 30."); }
  const annulla = annullabile(), vecchi = A.film.filter(f => !f.bozza), seg = S.bozza ? "" : g.seg;
  const f = { episodi: e, cast: [...new Set($("nfAttori").value.split("\n").map(x => x.trim()).filter(Boolean))], scene: {}, giorni: {} };
  const x = giornoNuovo(f, isoLocale(new Date())); x.g.titolo = t; x.g.seg = seg; f.giorni[x.n] = x.g;
  usa({ film: [...vecchi, f], attivo: vecchi.length }); salva(); formFilm(false); $("benvenuto").hidden = true; scrollTo(0, 0);
  vecchi.length ? avvisa(`“${t}” è pronto. Gli altri film restano nel menu ⋯.`, "Annulla", annulla) : avvisa(`“${t}” è pronto.`);
};
$("carica").onclick = $("caricaDati").onclick = () => $("file").click();
$("file").onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = ""; if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch {}
  const nuovo = comeArchivio(d); if (!nuovo) return avvisa("Questo file non è una copia del diario.");
  const annulla = annullabile(), avevo = A.film.filter(x => !x.bozza);
  if (filmValido(d)) { // un film solo: si aggiunge agli altri, o aggiorna attori e scene di quello con lo stesso titolo senza toccarne le giornate
    const i = avevo.findIndex(x => titolo(x).toLowerCase() === titolo(d).toLowerCase());
    i < 0 ? avevo.push(d) : avevo[i] = { ...d, giorni: { ...d.giorni, ...avevo[i].giorni }, aperta: avevo[i].aperta }; usa({ film: avevo, attivo: i < 0 ? avevo.length - 1 : i });
  } else usa(nuovo);
  salva(); formFilm(false); $("benvenuto").hidden = true;
  A.film.length === 1 && !avevo.some(x => x !== d) ? avvisa("Dati caricati. Il diario è pronto.") : avvisa(filmValido(d) ? `“${titolo(d)}” caricato. Le giornate già scritte non sono cambiate.` : "Copia caricata al posto dei dati di prima.", "Annulla", annulla);
};
$("elimina").onclick = () => {
  const n = S.aperta, annulla = annullabile(), t = titolo(S); delete S.giorni[n];
  if (!ordineGiorni(S).length && A.film.length > 1) { A.film.splice(A.attivo, 1); A.attivo = A.film.length - 1; usa(A); salva(); return avvisa(`“${t}” non aveva altre giornate: eliminato.`, "Annulla", annulla); }
  S.aperta = ordineGiorni(S).filter(x => x < n).pop() ?? ordineGiorni(S)[0]; usa(A); salva(); scrollTo(0, 0); avvisa(`Giornata ${n} eliminata.`, "Annulla", annulla);
};

function avvia(d) {
  const noto = [d?.A, d?.S, leggiSalvato(), self.DATI].map(comeArchivio).find(Boolean);
  $("benvenuto").hidden = !!noto;
  usa(JSON.parse(JSON.stringify(noto || { film: [{ bozza: true, episodi: 8, cast: [], scene: {}, giorni: {} }], attivo: 0 })));
}
const hot = self.claude?.hot;
hot?.snapshot?.(() => ({ A }));
hot?.ready ? hot.ready(avvia) : avvia(hot?.data);
addEventListener("resize", () => { F.querySelectorAll("textarea").forEach(alza); chiudiSug(); });
if (self === top && "serviceWorker" in navigator && /^https?:/.test(location.protocol)) {
  navigator.storage?.persist?.().catch(() => {});
  // Versione nuova: arriva da sola quando c'è rete, si apre con un tocco. I diari non si toccano.
  const aggiornabile = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => aggiornabile && avvisa("C’è una versione nuova del diario.", "Aggiorna", () => location.reload()));
  document.addEventListener("visibilitychange", () => document.hidden || navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {}));
  navigator.serviceWorker.register("sw.js").then(r => { if (aggiornabile) r.update().catch(() => {}); return navigator.serviceWorker.ready; }).then(() => {
    try { if (localStorage.getItem("ddl-rete")) return; localStorage.setItem("ddl-rete", "1"); } catch { return; }
    avvisa("Il diario ora si apre anche senza rete.");
  }).catch(() => {});
}
}

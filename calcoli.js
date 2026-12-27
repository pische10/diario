// Regole di calcolo del diario: nessun accesso alla pagina.
// Ogni film ha il suo numero di episodi; con 1 solo la riga si chiama “Film”.
const episodi = S => S.episodi || 8;
const nomeEpisodio = (S, e) => episodi(S) === 1 ? "Film" : "Episodio " + (e + 1);
const mmss = s => (s >= 60 ? Math.floor(s / 60) + "’" + String(s % 60).padStart(2, "0") : s) + "”";

// "110 148", "1.10+1.48", "1’10”+1’48”" -> [70,108]; null se non si capisce
function leggiMinuti(t) {
  t = String(t || "").replace(/[‘’′`]/g, "'").replace(/''|[“”″"]/g, '"').replace(/\s*([.:,'])\s*(?=\d)/g, "$1").trim();
  if (!t) return [];
  const out = [];
  for (const p of t.split(/[+\s]+/).filter(Boolean)) {
    let m, s;
    if (m = p.match(/^(\d+)"$/)) s = +m[1];
    else if (m = p.match(/^(\d{1,3})'$/)) s = m[1] * 60;
    else if ((m = p.match(/^(\d{1,3})'(\d{1,2})"?$/)) || (m = p.match(/^(\d{1,3})[.:,](\d{2})"?$/)) || (m = p.match(/^(\d{1,3})(\d{2})$/))) {
      if (+m[2] > 59) return null;
      s = m[1] * 60 + +m[2];
    } else if (/^\d{1,2}$/.test(p)) s = +p;
    else return null;
    out.push(s);
  }
  return out;
}
const scriviMinuti = a => a.map(mmss).join("+");
const somma = a => a.reduce((x, y) => x + y, 0);

// Mentre si scrive: "123" -> 1’23”, "1234" -> 12’34”; fino a due cifre sono secondi, chiusi dallo spazio: "48 " -> 48”
const minutiVivi = (t, cancella) => t.replace(/[\d:.,'’‘′"“”″]+$/, p => {
  let c = p.replace(/\D/g, "");
  if (cancella) { if (!/’\d\d$/.test(p)) return p; c = c.slice(0, -1); } // tolte le virgolette: va via anche l'ultima cifra
  return c.length > 5 || (c.length < 3 && !cancella) ? p : c.length < 3 ? c : c.slice(0, -2) + "’" + c.slice(-2) + "”";
}).replace(/(^|[\s+])(\d{1,2})([\s+])$/, "$1$2”$3");
// Mentre si scrive: "15" -> "15:", "155" -> "15:5", "9" -> "9:"
function duePuntiOra(t) {
  const m = t.match(/^(\d{1,2})[:.,]+(\d*)/);
  if (m) return m[1] + ":" + m[2].slice(0, 2);
  const c = t.replace(/\D/g, "");
  if (!c || t[0] === "-") return t;
  const n = +c[0] > 2 || +c.slice(0, 2) > 23 ? 1 : 2;
  return c.length < n ? c : c.slice(0, n) + ":" + c.slice(n, n + 2);
}

// "930", "9.30", "9:3", "09:30" -> "09:30"; "-" resta; null se non si capisce
function leggiOra(t) {
  t = String(t || "").trim();
  if (!t || t === "-") return t;
  const m = t.match(/^(\d{1,2})[:.,]?(\d{2})$/) || t.match(/^(\d{1,2})(?:[:.,](\d?))?$/);
  const minuti = (m?.[2] || "").padEnd(2, "0");
  return !m || +m[1] > 23 || +minuti > 59 ? null : m[1].padStart(2, "0") + ":" + minuti;
}

const scene = t => String(t || "").split(/[-–,;\s]+/).filter(Boolean);
function episodioDi(id, S) {
  if (episodi(S) === 1) return 1;
  const elenco = S.scene;
  const k = id.toLowerCase();
  if (elenco[k]) return elenco[k];
  const n = k.match(/\d{3}/);
  return n ? elenco[n[0]] || 0 : 0;
}

// Persone in una riga dei generici: "2 guardie, 2 agenti" = 4, "Un vigile" = 1
const persone = t => String(t || "").split(",").reduce((n, p, i) => {
  p = p.trim(); const m = p.match(/^\d+/);
  return n + (m ? +m[0] : p && !i ? 1 : 0);
}, 0);

const ordineGiorni = S => Object.keys(S.giorni).map(Number).sort((a, b) => a - b);

// Tutti i numeri calcolati di una giornata
function calcola(S, n) {
  const g = S.giorni[n], ieri = S.giorni[n - 1] ? calcola(S, n - 1) : null;
  const r = { daIeri: !!ieri, min: [], inq: [] };
  for (let e = 0; e < episodi(S); e++) {
    const a = leggiMinuti(g.min[e]) || [], pm = ieri ? ieri.min[e].tot : somma(leggiMinuti(g.pm[e]) || []);
    const q = parseInt(g.inq[e]) || 0, pi = ieri ? ieri.inq[e].tot : parseInt(g.pi[e]) || 0;
    r.min.push({ prec: pm, oggi: somma(a), tot: pm + somma(a) });
    r.inq.push({ prec: pi, oggi: q, tot: pi + q });
  }
  for (const k of ["min", "inq"]) r[k + "Tot"] = ["prec", "oggi", "tot"].map(c => somma(r[k].map(x => x[c])));
  r.speciali = somma(g.fs.map(x => persone(x.t)));
  r.persone = somma(g.gen.map(x => persone(x.t))) + r.speciali + (/^\d/.test(g.minori.t.trim()) ? persone(g.minori.t) : g.minori.t.split(",").filter(x => x.trim()).length);
  const fatte = new Set(scene(g.girate).map(x => x.toLowerCase()));
  r.mancanti = scene(g.previste).filter(x => !fatte.has(x.toLowerCase()));
  r.perEpisodio = Array.from({ length: episodi(S) }, () => []);
  for (const s of scene(g.girate)) { const e = episodioDi(s, S); if (r.perEpisodio[e - 1]) r.perEpisodio[e - 1].push(s); }
  return r;
}

function giornoNuovo(S, oggi) {
  const vuoti = v => Array(episodi(S)).fill(v);
  const nn = ordineGiorni(S), u = nn.length ? nn[nn.length - 1] : 0, p = S.giorni[u] || {};
  let data = oggi;
  if (p.data && p.data >= oggi) { const [y, m, d] = p.data.split("-").map(Number), x = new Date(y, m - 1, d + 1); data = isoLocale(x); }
  return { n: u + 1, g: { data, titolo: p.titolo || "", regia: p.regia || "", org: p.org || "", dop: p.dop || "", fonico: p.fonico || "", seg: p.seg || "", conv: "", pausa: p.pausa || "", fine: "", amb: "", loc: "",
    pm: vuoti(""), min: vuoti(""), pi: vuoti(""), inq: vuoti(""), previste: "", girate: "", nongirate: "", att: [], gen: [], fs: [], minori: { t: "", c: "", l: "" }, totale: "",
    nonusati: "", controfigure: "", mezzi: "", effetti: "", fabbisogno: "", animali: "", aggiunti: "", altre: "", note: [] } };
}
const isoLocale = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dataIt = s => (s || "").split("-").reverse().join("-");
const licenziato = (x, g) => x.l || ((x.n || x.t) ? g.fine : "");
if (typeof module !== "undefined") module.exports = { leggiMinuti, scriviMinuti, leggiOra, duePuntiOra, minutiVivi, calcola, giornoNuovo, persone, mmss };

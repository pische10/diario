// Il PDF da consegnare, impaginato come il DDL.
function creaPdf(S, n) {
  const g = S.giorni[n], r = calcola(S, n), doc = new jspdf.jsPDF({ unit: "mm", format: "a4" });
  for (const [f, s] of [["r", "normal"], ["b", "bold"]]) { doc.addFileToVFS(f + ".ttf", CARATTERI[f]); doc.addFont(f + ".ttf", "V", s); }
  const G = [179, 179, 179], X = 11, W = 188;
  const base = { theme: "grid", margin: { left: X, right: X, top: 12, bottom: 12 }, tableWidth: W, styles: { font: "V", fontSize: 8.5, textColor: 0, lineColor: 130, lineWidth: .2, cellPadding: { top: 1.2, bottom: 1.2, left: 1.8, right: 1.8 }, valign: "middle", minCellHeight: 6.7 } };
  const tab = o => { doc.autoTable({ ...base, ...o, styles: { ...base.styles, ...o.styles } }); return doc.lastAutoTable.finalY; };
  const testo = (t, x, y, size, o = {}) => { doc.setFont("V", o.b ? "bold" : "normal"); doc.setFontSize(size); doc.text(t, x, y, { align: o.al || "left" }); };
  testo("DIARIO DI LAVORAZIONE", 105, 17, 17, { b: 1, al: "center" });
  const due = (a, b, c) => [{ content: a, colSpan: 2 }, { content: b, styles: { cellWidth: 27 } }, c];
  const alte = { minCellHeight: 7.5, fontSize: 9 };
  let y = tab({ startY: 20, styles: alte, body: [
    [{ content: "“" + g.titolo + "”", colSpan: 2, styles: { fontSize: 13, fontStyle: "bold", halign: "center" } }, { content: "N°  " + n, colSpan: 2, styles: { fontSize: 13 } }],
    due("Regia: " + g.regia, "Data:", dataIt(g.data)), due("Org.Gen: " + g.org, "Convocazione:", g.conv), due("Dir. Fotografia: " + g.dop, "Pausa:", g.pausa),
    due("Fonico: " + g.fonico, "Fine riprese:", g.fine), due("Seg. Edizione: " + g.seg, "", ""),
    [{ content: "Ambiente:", styles: { halign: "right" } }, { content: g.amb, colSpan: 3 }], [{ content: "Location:", styles: { halign: "right" } }, { content: g.loc, colSpan: 3 }]],
    columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 71 }, 2: { cellWidth: 27 } } });
  const numeri = (titolo, k, ultimo, f) => tab({ startY: y, styles: { ...alte, halign: "center" }, columnStyles: { 0: { fillColor: G, cellWidth: 40 }, 1: { cellWidth: 46 }, 3: { cellWidth: 46 } }, body: [
    [{ content: titolo, colSpan: 4, styles: { fillColor: G, fontStyle: "bold", fontSize: 10.5 } }],
    [{ content: "", styles: { fillColor: 255 } }, ...["Precedente", "Odierno", "Totale episodio"].map(content => ({ content, styles: { fillColor: G, fontStyle: "bold" } }))],
    ...r[k].map((x, i) => [nomeEpisodio(S, i), x.prec ? f(x.prec) : "", k === "min" ? scriviMinuti(leggiMinuti(g.min[i]) || []) : x.oggi || "", x.tot ? f(x.tot) : ""]),
    [{ content: ultimo, styles: { fontStyle: "bold" } }, ...r[k + "Tot"].map(v => v ? f(v) : "")]] });
  y = numeri("MINUTAGGIO", "min", "Minutaggio totale", mmss);
  y = numeri("INQUADRATURE", "inq", "Inquadrature totali", String);
  y = tab({ startY: y + 4, theme: "plain", styles: { fontSize: 10, minCellHeight: 5, lineWidth: 0, cellPadding: { top: .6, bottom: .6, left: 0, right: 0 } }, body: [["Scene previste: " + g.previste], ["Scene girate: " + g.girate], ["Scene non girate/Scene assorbite: " + g.nongirate]] });
  // Pagina 2: attori, generici e il resto
  const att = g.att.filter(x => x.n || x.c || x.l), gen = g.gen.filter(x => x.t || x.c || x.l), fs = g.fs.filter(x => x.t || x.c || x.l), m = g.minori;
  const dx = [...gen.map(x => [x.t, x.c, licenziato(x, g)])];
  while (dx.length < 5) dx.push(["", "", ""]);
  dx.push(["Figurazioni Speciali: " + (r.speciali || ""), "", ""], ...fs.map(x => [x.t, x.c, licenziato(x, g)]));
  while (dx.length < Math.max(12, att.length) - 2) dx.push(["", "", ""]);
  dx.push(["Minori: " + m.t, m.c, m.t ? licenziato(m, g) : ""], ["Totale: " + (g.totale || r.persone || ""), "", ""]);
  const righe = dx.map((d, i) => [i + 1 + ". " + (att[i] ? att[i].n : ""), att[i] ? att[i].c : "", att[i] ? licenziato(att[i], g) : "", ...d]);
  const w = { cellWidth: 21, halign: "center" };
  doc.addPage();
  y = tab({ startY: 12, headStyles: { fillColor: G, textColor: 0, fontStyle: "normal", lineWidth: .2, lineColor: 130 }, head: [["Attori", "Chiamati", "Licenziati", "Generici", "Chiamati", "Licenziati"]], body: righe, columnStyles: { 0: { cellWidth: 52 }, 1: w, 2: w, 3: { cellWidth: 52 }, 4: w, 5: w } });
  y = tab({ startY: y, columnStyles: { 0: { cellWidth: 94 } }, rowPageBreak: "avoid", body: [["Attori convocati e non utilizzati: " + g.nonusati, "Controfigure/acrobati: " + g.controfigure], ["Mezzi di scena: " + g.mezzi, "Effetti speciali: " + g.effetti], ["Fabbisogno tecnico supplementare: " + g.fabbisogno, "Animali: " + g.animali], ["Persona giornaliero/aggiunti: " + g.aggiunti, "Note: " + g.altre]] });
  if (y > 240) { doc.addPage(); y = 4; }
  testo("NOTE DI LAVORAZIONE", 105, y + 14, 15, { al: "center" }); testo(dataIt(g.data), 105, y + 21, 14, { al: "center" });
  tab({ startY: y + 28, theme: "plain", rowPageBreak: "avoid", styles: { fontSize: 10.5, minCellHeight: 5, lineWidth: 0, valign: "top", cellPadding: { top: .5, bottom: .5, left: 0, right: 0 } }, columnStyles: { 0: { cellWidth: 14 } }, body: g.note.filter(x => x.o || x.t).map(x => [x.o, x.t]) });
  return doc.output("blob");
}

/* ====================== OUTILS ====================== */
// Récupère le constructeur jsPDF quelle que soit la manière dont la lib est exposée
function getJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
  if (window.jsPDF) return window.jsPDF;
  return null;
}

// Écrit un bloc de texte long avec retours à la ligne et sauts de page automatiques
function writeBlock(doc, text, x, y, maxWidth, lineHeight) {
  const pageHeight = doc.internal.pageSize.getHeight();
  const bottomMargin = 15;
  const lines = doc.splitTextToSize((text || ""), maxWidth);
  lines.forEach(line => {
    if (y + lineHeight > pageHeight - bottomMargin) {
      doc.addPage();
      y = 20; // marge haute sur la nouvelle page
    }
    doc.text(line, x, y);
    y += lineHeight;
  });
  return y;
}

/* =============== ÉTAT GLOBAL (compteurs dynamiques) =============== */
let acteCount = 0;
let partieCount = 0;

/* ====================== INIT DOM (onglets) ====================== */
document.addEventListener('DOMContentLoaded', () => {
  // Onglets
  const tabs = document.querySelectorAll('.tab');
  const sections = document.querySelectorAll('section');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(btn => btn.classList.remove('active'));
      tab.classList.add('active');
      sections.forEach(sec => sec.classList.remove('active'));
      const target = document.getElementById(tab.dataset.target);
      if (target) target.classList.add('active');
    });
  });

  // Compteurs basés sur le DOM initial
  acteCount = document.querySelectorAll('#actes-container .acte').length || 0;
  partieCount = document.querySelectorAll('#structure-container .partie').length || 0;
});

/* ================== PERSONNAGES (TABLEAU) ================== */
function addPersonnage() {
  const tbody = document.getElementById('personnages-body');
  if (!tbody) return;
  const row = document.createElement('tr');
  row.innerHTML = `
    <td><input type="text" placeholder="Nom"></td>
    <td><input type="text" placeholder="Rôle"></td>
    <td><button type="button" onclick="removeRow(this)" aria-label="Supprimer la ligne">Supprimer</button></td>
  `;
  tbody.appendChild(row);
}
function removeRow(btn) {
  const tr = btn.closest('tr');
  if (tr) tr.remove();
}

/* ====================== ACTES (FILM) ====================== */
function addActe() {
  acteCount += 1;
  const container = document.getElementById('actes-container');
  if (!container) return;
  const div = document.createElement('div');
  div.classList.add('acte');
  div.innerHTML = `
    <label>Acte ${acteCount}</label>
    <textarea></textarea>
    <button type="button" onclick="removeActe(this)">Supprimer cet acte</button>
  `;
  container.appendChild(div);
}
function removeActe(btn) {
  const bloc = btn.parentElement;
  if (bloc) bloc.remove();
}

/* ============== PARTIES MUSICALES (CHANSON) ============== */
function addPartie() {
  partieCount += 1;
  const container = document.getElementById('structure-container');
  if (!container) return;
  const div = document.createElement('div');
  div.classList.add('partie');
  div.innerHTML = `
    <label>Partie ${partieCount}</label>
    <select>
      <option value="Couplet">Couplet</option>
      <option value="Refrain">Refrain</option>
      <option value="Pont">Pont</option>
      <option value="Outro">Outro</option>
    </select>
    <textarea placeholder="Texte..."></textarea>
    <button type="button" onclick="removePartie(this)">Supprimer</button>
  `;
  container.appendChild(div);
}
function removePartie(btn) {
  const bloc = btn.parentElement;
  if (bloc) bloc.remove();
}

/* ===================== EXPORT PDF ENRICHI ===================== */
function exportPDF(type) {
  const JsPDFCtor = getJsPDF();
  if (!JsPDFCtor) {
    alert("La bibliothèque jsPDF n'est pas chargée. Vérifie la balise <script> jspdf.umd.min.js dans index.html (avec 'defer').");
    return;
  }

  const doc = new JsPDFCtor({ unit: 'mm', format: 'a4' });

  // Vérifie la présence d'autotable
  if (typeof doc.autoTable !== 'function') {
    alert("Le plugin 'jspdf-autotable' n'est pas chargé. Ajoute la balise <script> correspondante dans index.html.");
    return;
  }

  // Couleurs charte Non au Harcèlement
  const vert = [0, 169, 157];   // #00A99D
  const jaune = [255, 215, 0];  // #FFD700

  const left = 14;
  let y = 20;

  // === ENTÊTE ===
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...vert);
  const titre = (type === 'film') ? 'Scénario de mini-film' : 'Chanson et clip';
  doc.text(titre, left, y);
  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(0,0,0);

  if (type === 'film') {
    /* ---------- INFORMATIONS GÉNÉRALES ---------- */
    doc.setTextColor(...jaune);
    doc.text("Informations générales", left, y);
    y += 6;

    doc.setTextColor(0,0,0);
    const titreFilm = (document.getElementById('film-title')?.value || '').trim();
    const messageFilm = (document.getElementById('film-message')?.value || '').trim();
    doc.text("Titre : " + (titreFilm || "(non renseigné)"), left, y); y += 6;
    // Message peut être long -> wrap
    y = writeBlock(doc, "Message principal : " + (messageFilm || "(non renseigné)"), left, y, 180, 6);
    y += 4;

    /* ---------- TABLEAU PERSONNAGES ---------- */
    doc.setTextColor(...jaune);
    doc.text("Personnages", left, y);
    y += 4;

    doc.setTextColor(0,0,0);
    const rows = document.querySelectorAll('#personnages-body tr');
    const personnagesData = [];
    rows.forEach(row => {
      const nom = row.querySelector('td:nth-child(1) input')?.value || "";
      const role = row.querySelector('td:nth-child(2) input')?.value || "";
      if (nom || role) personnagesData.push([nom, role]);
    });
    if (personnagesData.length === 0) personnagesData.push(["(aucun)", ""]);

    doc.autoTable({
      startY: y + 2,
      head: [['Nom', 'Rôle']],
      body: personnagesData,
      theme: 'grid',
      headStyles: { fillColor: vert, halign: 'center' },
      styles: { halign: 'center' }
    });
    y = doc.lastAutoTable.finalY + 10;

    /* ---------- TABLEAU ACTES ---------- */
    doc.setTextColor(...jaune);
    doc.text("Actes", left, y);
    y += 4;
    doc.setTextColor(0,0,0);

    const actes = document.querySelectorAll('#actes-container .acte');
    const actesData = [];
    actes.forEach((acte, i) => {
      const texte = (acte.querySelector('textarea')?.value || '').trim();
      actesData.push([`Acte ${i + 1}`, texte || '(vide)']);
    });
    if (actesData.length === 0) actesData.push(["(aucun acte saisi)", ""]);

    doc.autoTable({
      startY: y + 2,
      head: [['Acte', 'Description']],
      body: actesData,
      theme: 'grid',
      headStyles: { fillColor: vert },
      styles: { cellWidth: 'wrap' },
      columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 130 } }
    });
    y = doc.lastAutoTable.finalY + 10;

    /* ---------- DIALOGUES ---------- */
    doc.setTextColor(...jaune);
    doc.text("Dialogues clés", left, y);
    y += 6;
    doc.setTextColor(0,0,0);
    y = writeBlock(doc, (document.getElementById('film-dialogues')?.value || '(non renseigné)'), left, y, 180, 6);
    y += 4;

    /* ---------- CONCLUSION ---------- */
    doc.setTextColor(...jaune);
    doc.text("Conclusion", left, y);
    y += 6;
    doc.setTextColor(0,0,0);
    y = writeBlock(doc, (document.getElementById('film-conclusion')?.value || '(non renseigné)'), left, y, 180, 6);

  } else {
    /* ---------- INFORMATIONS GÉNÉRALES ---------- */
    doc.setTextColor(...jaune);
    doc.text("Informations générales", left, y);
    y += 6;

    doc.setTextColor(0,0,0);
    const titreSong = (document.getElementById('song-title')?.value || '').trim();
    const messageSong = (document.getElementById('song-message')?.value || '').trim();
    doc.text("Titre : " + (titreSong || "(non renseigné)"), left, y); y += 6;
    y = writeBlock(doc, "Message : " + (messageSong || "(non renseigné)"), left, y, 180, 6);
    y += 4;

    /* ---------- TABLEAU STRUCTURE MUSICALE ---------- */
    doc.setTextColor(...jaune);
    doc.text("Structure musicale", left, y);
    y += 4;
    doc.setTextColor(0,0,0);

    const parties = document.querySelectorAll('#structure-container .partie');
    const structureData = [];
    parties.forEach((partie, i) => {
      const typePartie = (partie.querySelector('select')?.value || 'Partie').trim();
      const texte = (partie.querySelector('textarea')?.value || '').trim();
      structureData.push([`${typePartie} ${i + 1}`, texte || '(vide)']);
    });
    if (structureData.length === 0) structureData.push(["(aucune partie saisie)", ""]);

    doc.autoTable({
      startY: y + 2,
      head: [['Partie', 'Texte']],
      body: structureData,
      theme: 'grid',
      headStyles: { fillColor: vert },
      columnStyles: { 0: { cellWidth: 40 }, 1: { cellWidth: 120 } }
    });
    y = doc.lastAutoTable.finalY + 10;

    /* ---------- AMBIANCE ---------- */
    doc.setTextColor(...jaune);
    doc.text("Ambiance musicale", left, y);
    y += 6;
    doc.setTextColor(0,0,0);
    y = writeBlock(doc, (document.getElementById('song-ambiance')?.value || '(non renseigné)'), left, y, 180, 6);
    y += 4;

    /* ---------- CLIP ---------- */
    doc.setTextColor(...jaune);
    doc.text("Mise en scène du clip", left, y);
    y += 6;
    doc.setTextColor(0,0,0);
    y = writeBlock(doc, (document.getElementById('song-clip')?.value || '(non renseigné)'), left, y, 180, 6);
  }

  // === Pied de page : pagination + mention ===
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(10);
    doc.setTextColor(150);
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    doc.text(`Page ${i} / ${pageCount}`, pw - 30, ph - 10);
    doc.text("Concours NON AU HARCÈLEMENT – Année scolaire 2024-2025", left, ph - 10);
  }

  doc.save(type + '_production.pdf');
}

/* ====== Exposer les fonctions pour les attributs onclick dans le HTML ====== */
window.addPersonnage = addPersonnage;
window.removeRow = removeRow;
window.addActe = addActe;
window.removeActe = removeActe;
window.addPartie = addPartie;
window.removePartie = removePartie;
window.exportPDF = exportPDF;

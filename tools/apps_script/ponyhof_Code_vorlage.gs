// ======= Mission Ponyhof – komplettes Apps Script (eine Datei) =======
/**
 * Abenteuerweltchen – MISSION PONYHOF personalisieren (Google Apps Script Web-App)
 * Eigenes Skript nur für dieses Produkt (Aufbau wie „Mission zum Mond“, die anderen Skripte bleiben unverändert).
 *
 *  1. Make schickt die Bestellung (Name, Geschlecht, E-Mail – auch als rohe Etsy-Angaben) an doPost.
 *  2. Das Skript erzeugt einen geheimen Zufallscode (z. B. k7x2m9q4ab3d) – der Name steht NIE in einer Adresse.
 *  3. Es baut die PDF (Name auf Titel und Urkunde, Ausweis, Glückshufeisen-Buchstabe + 17 QR-Codes mit dem Code)
 *     und legt sie in „02 Auslieferungen (automatisch)/<Bestellnr>_<Name>“ (per Link lesbar).
 *  4. Es legt einen PRIVATEN Ordner „Funksprüche (privat)/<Code>“ an und liefert Make die persönlichen
 *     Funkspruch-Sätze (Begrüßung + Abschied je Station). Solange AUDIO_AN = false, ist die Liste leer
 *     (der Player zeigt dann die Text-Vorschau).
 *  5. Der Player (abenteuerweltchen.github.io/ponyhof) ruft doGet mit dem Code auf und bekommt Name + persönliche MP3s.
 *  6. Aufräumen: Bestellungen älter als KEEP_DAYS werden täglich gelöscht (Funktion einrichten einmal ausführen).
 *
 * Dateien im Projekt: Code.gs (diese Datei), ponyhof_core.gs, qrcode.gs.
 * Texte ändern: unten bei TRACKS. {name} = Vorname, {jede_helfer} Jede Stallhelferin/Jeder Stallhelfer,
 * {echte_helfer} eine echte Stallhelferin/ein echter Stallhelfer.
 */
var CONFIG = {
  TOKEN: '__TOKEN__',                                       // geheimer Schlüssel – muss in Make identisch sein
  TEMPLATE_ID: '',                                          // wird von vorlageHolen() automatisch eingetragen (Script-Eigenschaft)
  TEMPLATE_URL: 'https://abenteuerweltchen.github.io/tools/ponyhof_vorlage.bin',
  TEMPLATE_KEY: '__KEY__',                                  // Schlüssel zur verschlüsselten Vorlage
  PRODUCT_FOLDER_ID: '1uEOM7LmuXaSGe_eQP60AMNoMcFgDVtTJ',   // 01 Produkte › Mission Ponyhof
  PRIVATE_FOLDER_ID: '1ljhE7As9A15LjBp1t8izA4gUTQ1RnMuV',   // 01 Produkte › Mission Ponyhof › Funksprüche (privat)
  OUTPUT_FOLDER_ID: '1Afrq-TwLsQ5uvulyVUBl8lFXUSvTvd07',    // 02 Auslieferungen (automatisch)
  PDF_PREFIX: 'Mission-Ponyhof_',
  AUDIO_AN: false,                                          // erst nach der Vertonung auf true
  AUDIO_MODEL: 'eleven_v3',
  VOICES: { leni: '', paula: '', tom: '' },                 // ElevenLabs-Stimmen, kommen mit der Vertonung
  KEEP_DAYS: 400,
};
var GENDER = {
  m: { jede_helfer: 'Jeder Stallhelfer', echte_helfer: 'ein echter Stallhelfer' },
  w: { jede_helfer: 'Jede Stallhelferin', echte_helfer: 'eine echte Stallhelferin' },
};
// [Station, Sprecher, Begrüßung, Abschied]
var TRACKS = [
 [
  "s00",
  "leni",
  "Stallfunk an {name}! Hallo {name}, hier spricht Leni, die Reitlehrerin vom Ponyhof. Schön, dass du da bist!",
  "Bereit, {name}? Dann blättere um zu Seite drei. Dort wartet dein Stall-Ausweis. Leni, Ende."
 ],
 [
  "s01",
  "leni",
  "Stallfunk an {name}! Hier ist Leni. {jede_helfer} braucht einen Ausweis.",
  "Drück jetzt auf Pause und leg los, {name}. Ich bin gespannt auf deinen Ausweis. Leni, Ende."
 ],
 [
  "s02",
  "tom",
  "Stallfunk an {name}! Moin {name}, hier ist Tom, der Stallmeister.",
  "Drück auf Pause und räum auf, {name}. Danke für deine Hilfe! Tom, Ende."
 ],
 [
  "s03",
  "paula",
  "Stallfunk an {name}! Guten Tag {name}, hier spricht Doktor Paula, die Tierärztin.",
  "Drück auf Pause, {name}. Flocke verlässt sich auf dich. Doktor Paula, Ende."
 ],
 [
  "s04",
  "tom",
  "Stallfunk an {name}! Hier ist wieder Tom. Es ist Futterzeit, {name}!",
  "Drück auf Pause und zähl los, {name}. Flocke hat schon Hunger. Tom, Ende."
 ],
 [
  "s05",
  "leni",
  "Stallfunk an {name}! Hier ist Leni. Jetzt wird Flocke geputzt, {name}.",
  "Wenn du etwas vergessen hast, hör einfach noch einmal zu. Drück jetzt auf Pause, {name}. Leni, Ende."
 ],
 [
  "s06",
  "tom",
  "Stallfunk an {name}! Tom hier. Ich brauche deine guten Augen, {name}.",
  "Drück auf Pause und sortiere, {name}. Tom, Ende."
 ],
 [
  "s07",
  "leni",
  "Stallfunk an {name}! Hier ist Leni mit einer Knobel-Aufgabe für dich, {name}.",
  "Drück auf Pause und knoble, {name}. Du schaffst das! Leni, Ende."
 ],
 [
  "s08",
  "leni",
  "Stallfunk an {name}! Hier ist Leni. {name}, bevor man reitet, gibt es eine feste Reihenfolge.",
  "Drück auf Pause und bring die Bilder in die richtige Reihenfolge, {name}. Leni, Ende."
 ],
 [
  "s09",
  "leni",
  "Stallfunk an {name}! Leni hier. Aufstehen, {name}, jetzt wird sich bewegt!",
  "Drück auf Pause und fahr die Spuren nach, {name}. Das hast du toll gemacht. Leni, Ende."
 ],
 [
  "s10",
  "tom",
  "Stallfunk an {name}! Tom hier. Spitz die Ohren, {name}!",
  "Drück auf Pause und verbinde, {name}. Tom, Ende."
 ],
 [
  "s11",
  "leni",
  "Stallfunk an {name}! Hier ist Leni. {name}, Flocke möchte auf die Weide.",
  "Drück auf Pause und führe Flocke, {name}. Leni, Ende."
 ],
 [
  "s12",
  "tom",
  "Stallfunk an {name}! Tom hier. {name}, in meiner Sattelkammer stimmt etwas nicht.",
  "Drück auf Pause und schau genau hin, {name}. Tom, Ende."
 ],
 [
  "s13",
  "paula",
  "Stallfunk an {name}! Doktor Paula hier. {name}, heute sind die Fohlen auf der Weide.",
  "Drück auf Pause und bring die Fohlen zurück, {name}. Doktor Paula, Ende."
 ],
 [
  "s14",
  "tom",
  "Stallfunk an {name}! Tom hier. {name}, ich habe etwas nur für dich geschmiedet.",
  "Drück auf Pause, {name}. Das ist dein eigenes Glückshufeisen. Tom, Ende."
 ],
 [
  "s15",
  "leni",
  "Stallfunk an {name}! Hier ist Leni. {name}, der Tag ist fast vorbei.",
  "Drück auf Pause und räum auf, {name}. Danach wartet eine Überraschung. Leni, Ende."
 ],
 [
  "s16",
  "leni",
  "Stallfunk an {name}! Herzlichen Glückwunsch, {name}!",
  "Zeig deinen Pferdeführerschein deiner Familie, {name}. Du bist jetzt {echte_helfer} vom Ponyhof. Bis bald! Leni, Ende."
 ]
];

// ---------------- Make → neue Bestellung ----------------
function doPost(e) {
  var p = (e && e.parameter) || {};
  return json_(bestellung_(p));
}

function bestellung_(p) {
  var t0 = Date.now(), props = PropertiesService.getScriptProperties();
  try {
    if (p.token !== CONFIG.TOKEN) return { ok: false, error: 'UNAUTHORIZED: falscher Schlüssel' };
    var input = readInput_(p);
    var name = cleanName_(input.name), gender = cleanGender_(input.gender);
    var order = String(p.order_id || ('TEST-' + Date.now()));
    // gleiche Bestellung nochmal (Nachliefern) → gleicher Code, damit die gedruckten QR-Codes gültig bleiben
    var code = props.getProperty('o_' + order) || neuerCode_();
    var r = personalizePony(templateBytes_(), name, gender, code);

    var folderName = safe_(order) + '_' + safe_(r.name);
    var parent = DriveApp.getFolderById(CONFIG.OUTPUT_FOLDER_ID);
    var it = parent.getFoldersByName(folderName);
    var folder = it.hasNext() ? it.next() : parent.createFolder(folderName);
    var files = folder.getFiles();
    while (files.hasNext()) files.next().setTrashed(true);
    var pdfName = CONFIG.PDF_PREFIX + safe_(r.name) + '.pdf';
    var signed = new Array(r.bytes.length);
    for (var i = 0; i < r.bytes.length; i++) signed[i] = r.bytes[i] > 127 ? r.bytes[i] - 256 : r.bytes[i];
    var pdf = folder.createFile(Utilities.newBlob(signed, 'application/pdf', pdfName));
    var shared = true;
    try { folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e2) { shared = false; }

    // privater Ordner für die persönlichen Funksprüche
    var priv = privatOrdner_(code, true);
    var old = priv.getFilesByType('audio/mpeg');
    while (old.hasNext()) old.next().setTrashed(true);
    var info = { name: r.name, g: r.gender, order: order, created: new Date().toISOString() };
    var infos = priv.getFilesByName('info.json');
    while (infos.hasNext()) infos.next().setTrashed(true);
    priv.createFile('info.json', JSON.stringify(info), 'application/json');
    props.setProperty('o_' + order, code);
    props.setProperty('k_' + code, priv.getId());

    var jobs = CONFIG.AUDIO_AN ? audioJobs_(r.name, r.gender) : [];
    return {
      ok: true, order_id: order, name: r.name, gender: r.gender, email: input.email, code: code,
      player_url: PONY_PLAYER_URL + '?s=0&k=' + code,
      folder_id: folder.getId(), folder_url: folder.getUrl(), folder_shared: shared,
      file_id: pdf.getId(), file_name: pdfName,
      audio_folder_id: priv.getId(), audio_jobs: jobs, audio_count: jobs.length,
      audio_chars: jobs.reduce(function (t, j) { return t + j.body.text.length; }, 0),
      size_kb: Math.round(r.bytes.length / 1024), ms: Date.now() - t0,
    };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err), ms: Date.now() - t0 };
  }
}

function audioJobs_(name, gender) {
  var fill = function (t) {
    t = t.replace(/\{name\}/g, name);
    Object.keys(GENDER[gender]).forEach(function (k) { t = t.split('{' + k + '}').join(GENDER[gender][k]); });
    return t;
  };
  var jobs = [];
  TRACKS.forEach(function (tr) {
    [['open', tr[2]], ['close', tr[3]]].forEach(function (x) {
      jobs.push({ key: tr[0] + '_' + x[0], file_name: tr[0] + '_' + x[0] + '.mp3', voice_id: CONFIG.VOICES[tr[1]],
                  body: { text: fill(x[1]), model_id: CONFIG.AUDIO_MODEL, language_code: 'de' } });
    });
  });
  return jobs;
}

// ---------------- Player → Name + persönliche Funksprüche ----------------
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    var k = String(p.k || '').toLowerCase();
    if (!/^[a-z0-9]{6,16}$/.test(k)) return json_({ ok: false, error: 'kein Code' });
    var fid = PropertiesService.getScriptProperties().getProperty('k_' + k);
    if (!fid) return json_({ ok: false, error: 'unbekannt' });
    var folder = DriveApp.getFolderById(fid);
    if (p.s === undefined) {
      var info = JSON.parse(folder.getFilesByName('info.json').next().getBlob().getDataAsString());
      return json_({ ok: true, name: info.name, g: info.g });
    }
    var s = ('0' + parseInt(p.s, 10)).slice(-2), out = { ok: true };
    ['open', 'close'].forEach(function (part) {
      var f = folder.getFilesByName('s' + s + '_' + part + '.mp3');
      out[part] = f.hasNext() ? Utilities.base64Encode(f.next().getBlob().getBytes()) : null;
    });
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: 'Fehler' });
  }
}

// ---------------- Einrichtung (einmal im Editor ausführen) ----------------
/** Holt die (verschlüsselte) Vorlage von GitHub, entschlüsselt sie und legt sie in den Produktordner. Ebenso bei Vorlagen-Updates. */
function vorlageHolen() {
  var enc = UrlFetchApp.fetch(CONFIG.TEMPLATE_URL + '?v=' + Date.now()).getContent();
  var plain = xorStream_(enc, CONFIG.TEMPLATE_KEY);
  var signed = new Array(plain.length);
  for (var i = 0; i < plain.length; i++) signed[i] = plain[i] > 127 ? plain[i] - 256 : plain[i];
  if (String.fromCharCode.apply(null, plain.subarray(0, 5)) !== '%PDF-') throw new Error('Entschlüsselung fehlgeschlagen');
  var folder = DriveApp.getFolderById(CONFIG.PRODUCT_FOLDER_ID);
  var old = folder.getFilesByName('ponyhof_vorlage.pdf');
  while (old.hasNext()) old.next().setTrashed(true);
  var f = folder.createFile(Utilities.newBlob(signed, 'application/pdf', 'ponyhof_vorlage.pdf'));
  PropertiesService.getScriptProperties().setProperty('TEMPLATE_ID', f.getId());
  Logger.log('Vorlage gespeichert: ' + f.getId() + ' (' + plain.length + ' Bytes)');
}
/** Einmal ausführen: täglicher Aufräum-Auftrag (löscht alte Bestellungen nach KEEP_DAYS Tagen). */
function einrichten() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'aufraeumen') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('aufraeumen').timeBased().everyDays(1).atHour(4).create();
  Logger.log('Aufräumen eingerichtet');
}
function aufraeumen() {
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), limit = Date.now() - CONFIG.KEEP_DAYS * 864e5;
  Object.keys(all).forEach(function (key) {
    if (key.indexOf('k_') !== 0) return;
    try {
      var f = DriveApp.getFolderById(all[key]);
      if (f.getDateCreated().getTime() < limit) { f.setTrashed(true); props.deleteProperty(key); }
    } catch (e) { props.deleteProperty(key); }
  });
}
/** Test im Editor: baut eine Beispiel-Bestellung (Emma) – Ergebnis im Protokoll. */
function testlauf() {
  var r = bestellung_({ token: CONFIG.TOKEN, name: 'Emma', gender: 'Mädchen', order_id: 'EDITOR-TEST', email: 'test@example.com' });
  if (r.audio_jobs) r.audio_jobs = r.audio_jobs.length + ' Clips, z. B.: ' + JSON.stringify(r.audio_jobs[5] || null);
  Logger.log(JSON.stringify(r, null, 1));
}

// ---------------- Hilfsfunktionen ----------------
function templateBytes_() {
  var id = PropertiesService.getScriptProperties().getProperty('TEMPLATE_ID') || CONFIG.TEMPLATE_ID;
  if (!id) throw new Error('TEMPLATE: Vorlage fehlt – im Editor einmal vorlageHolen ausführen');
  return DriveApp.getFileById(id).getBlob().getBytes();
}
function privatOrdner_(code, create) {
  var parent = DriveApp.getFolderById(CONFIG.PRIVATE_FOLDER_ID), it = parent.getFoldersByName(code);
  return it.hasNext() ? it.next() : (create ? parent.createFolder(code) : null);
}
function neuerCode_() {
  var abc = 'abcdefghjkmnpqrstuvwxyz23456789', bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now()), s = '';
  for (var i = 0; i < 12; i++) s += abc.charAt((bytes[i] & 255) % abc.length);
  return s;
}
function xorStream_(bytes, keyHex) {
  var u = Uint8Array.from(bytes, function (b) { return b & 255; });
  var a = parseInt(keyHex.slice(0, 8), 16) >>> 0, b = parseInt(keyHex.slice(8, 16), 16) >>> 0,
      c = parseInt(keyHex.slice(16, 24), 16) >>> 0, d = parseInt(keyHex.slice(24, 32), 16) >>> 0;
  for (var i = 0; i < u.length; i += 4) {
    var x = Math.imul(b, 5) >>> 0; x = ((x << 7) | (x >>> 25)) >>> 0; var r = Math.imul(x, 9) >>> 0;
    var t = (b << 9) >>> 0;
    c = (c ^ a) >>> 0; d = (d ^ b) >>> 0; b = (b ^ c) >>> 0; a = (a ^ d) >>> 0; c = (c ^ t) >>> 0; d = ((d << 11) | (d >>> 21)) >>> 0;
    for (var j = 0; j < 4 && i + j < u.length; j++) u[i + j] ^= (r >>> (8 * j)) & 255;
  }
  return u;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function safe_(s) {
  return String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss')
    .replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '') || 'x';
}
function decode_(s) {
  return String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(+d); })
    .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
/** Liest Name, Geschlecht und E-Mail (direkt oder aus den rohen Etsy-Angaben) – wie bei den Schatzsuchen. */
function readInput_(p) {
  var name = p.name || '', gender = p.gender || '', email = p.email || '';
  var EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/;
  var rawN = [], rawV = [];
  for (var k = 1; k <= 10; k++) {
    if (p['var' + k + '_name'] === undefined && p['var' + k + '_value'] === undefined) continue;
    rawN.push(p['var' + k + '_name'] || ''); rawV.push(p['var' + k + '_value'] || '');
  }
  var fields = [];
  for (var i = 0; i < rawN.length; i++) {
    var n0 = decode_(rawN[i]).trim(), v0 = decode_(rawV[i] || '').trim();
    if (!n0 && !v0) continue;
    var pairs = [], re = /(^|\n)\s*([^:\n]{2,60}?)\s*:\s*([^\n]*)/g, m;
    while ((m = re.exec(v0))) pairs.push([m[2], m[3].trim()]);
    if (pairs.length >= 2 && (rawN.length === 1 || /personali/i.test(n0))) pairs.forEach(function (pr) { fields.push(pr); });
    else fields.push([n0, v0]);
  }
  fields.forEach(function (f) {
    var n = f[0].toLowerCase(), v = f[1];
    var mMail = EMAIL_RE.exec(v);
    if (mMail) {
      if (!email) email = mMail[0];
      v = v.replace(mMail[0], '').replace(/(e-?mail(-adresse)?|adresse)\s*[:=\-]?\s*/ig, '').trim();
    }
    if (/mail/.test(n)) return;
    if (/geschlecht|junge|mädchen|maedchen|gender/.test(n)) { if (!gender) gender = v; return; }
    if (/personali|name/.test(n)) {
      if (!v) return;
      var mName = /(?:vor)?name[^:=\n]*[:=]\s*([^\n,;|]+)/i.exec(v);
      var mGen = /\b(junge|mädchen|maedchen)\b/i.exec(v);
      if (!name) name = mName ? mName[1] : (mGen ? v.replace(mGen[0], '') : v).replace(/[,;|]+/g, ' ');
      if (!gender && mGen) gender = mGen[1];
    }
  });
  return { name: String(name).replace(/\s+/g, ' ').trim(), gender: gender, email: email };
}

// ======= ponyhof_core =======
/**
 * Mission Ponyhof – Personalisierung der PDF (reines JavaScript, läuft in Apps Script und lokal in Node).
 * Aufbau wie mond_core.js. Stempelt per PDF-Inkrement auf die neutrale Vorlage:
 *   Titel + Urkunde: Name (Raleway Bold) · Ausweis: Name zum Nachfahren (Einstrich-Schrift) + gepunktet
 *   Glückshufeisen: Anfangsbuchstabe als nummerierte Hufeisen · 17 QR-Codes mit dem persönlichen Code (?s=N&k=CODE)
 */
var PONY_PLAYER_URL = 'https://abenteuerweltchen.github.io/ponyhof/';

function cleanName_(raw) {
  var name = String(raw || '').normalize('NFC').replace(/\([^)]*\)/g, ' ').replace(/[„“"”]/g, '').replace(/\s+/g, ' ').trim();
  if (!name) throw new Error('EMPTY_NAME: Kein Name angegeben');
  if (/[@0-9]/.test(name)) throw new Error('BAD_NAME: Name sieht falsch aus: "' + name + '"');
  if (/\b(und|&|\+)\b|,|\//i.test(name)) throw new Error('BAD_NAME: Mehrere Namen? "' + name + '" – bitte prüfen');
  if (Array.from(name).length > 24) throw new Error('NAME_TOO_LONG: Name zu lang (max. 24 Zeichen): "' + name + '"');
  if (name === name.toLowerCase() || name === name.toUpperCase()) {
    name = name.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, function (_, sep, ch) { return sep + ch.toUpperCase(); });
  }
  return name;
}
function cleanGender_(raw) {
  var g = String(raw || '').trim().toLowerCase();
  if (['mädchen', 'maedchen', 'madchen', 'w', 'weiblich', 'girl', 'f', 'female', 'tochter'].indexOf(g) >= 0) return 'w';
  if (['junge', 'm', 'männlich', 'maennlich', 'mannlich', 'boy', 'male', 'sohn'].indexOf(g) >= 0) return 'm';
  throw new Error('BAD_GENDER: Unbekanntes Geschlecht "' + raw + '" (erwartet Junge oder Mädchen)');
}

function personalizePony(tplBytes, rawName, rawGender, code) {
  var name = cleanName_(rawName), gender = cleanGender_(rawGender);
  if (!/^[a-z0-9]{6,16}$/.test(code)) throw new Error('BAD_CODE');
  var bytes = tplBytes instanceof Uint8Array ? tplBytes : Uint8Array.from(tplBytes, function (b) { return b & 255; });
  var data = readData_(bytes), sp = data.spec;
  var miss = Array.from(name).filter(function (ch) { return !data.font.glyphs[ch] || !data.hershey[ch]; });
  if (miss.length) throw new Error('UNSUPPORTED_CHAR: Zeichen nicht unterstützt: ' + miss.join(' '));
  var ops = {};
  var add = function (page, s) { ops[page] = (ops[page] || '') + s; };
  sp.name_slots.forEach(function (sl) { add(sl.page, textOps_(data.font, name, sl)); });
  sp.qr.forEach(function (q) { add(q.page, qrOps_(PONY_PLAYER_URL + '?s=' + q.s + '&k=' + code, q)); });
  add(sp.ausweis.page, ausweisOps_(data.hershey, name, sp.ausweis));
  add(sp.hufeisen.page, hufeisenOps_(data, firstLetter_(name), sp.hufeisen));

  var tail = asciiSlice_(bytes, Math.max(0, bytes.length - 2048), bytes.length);
  var prev = parseInt(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(tail)[1], 10);
  var size = parseInt(/\/Size\s+(\d+)/.exec(tail.slice(tail.lastIndexOf('trailer')))[1], 10);
  var infoM = /\/Info\s+(\d+)\s+0\s+R/.exec(tail.slice(tail.lastIndexOf('trailer')));
  var objs = [], next = size;
  var qObj = next++, QObj = next++;
  objs.push([qObj, stream_('q')], [QObj, stream_('Q')]);
  data.pages.forEach(function (pg, idx) {
    var contents = pg.contents;
    if (ops[idx + 1]) {
      var o = next++;
      objs.push([o, stream_('q\n' + ops[idx + 1] + 'Q')]);
      contents = qObj + ' 0 R ' + contents + ' ' + QObj + ' 0 R ' + o + ' 0 R';
    }
    objs.push([pg.obj, pg.dict.replace('__PARENT__', data.root + ' 0 R').replace('__CONTENTS__', '[' + contents + ']')]);
  });
  objs.push([data.root, '<</Type/Pages/Kids[' + data.pages.map(function (p) { return p.obj + ' 0 R'; }).join(' ') + ']/Count ' + data.pages.length + '>>']);
  if (infoM) objs.push([parseInt(infoM[1], 10), '<</Title' + pdfText_('Mission Ponyhof – Pferdeführerschein für ' + name) + '/Producer(Abenteuerweltchen)>>']);
  var parts = ['\n'], offset = bytes.length + 1, xref = [];
  objs.forEach(function (o) {
    var txt = o[0] + ' 0 obj\n' + o[1] + '\nendobj\n';
    xref.push([o[0], offset]); parts.push(txt); offset += txt.length;
  });
  xref.sort(function (a, b) { return a[0] - b[0]; });
  var xs = 'xref\n0 1\n0000000000 65535 f \n';
  xref.forEach(function (e) { xs += e[0] + ' 1\n' + ('0000000000' + e[1]).slice(-10) + ' 00000 n \n'; });
  xs += 'trailer\n<</Size ' + next + '/Root ' + data.catalog + ' 0 R' + (infoM ? '/Info ' + infoM[1] + ' 0 R' : '') + '/Prev ' + prev + '>>\nstartxref\n' + offset + '\n%%EOF\n';
  parts.push(xs);
  var addStr = parts.join('');
  var out = new Uint8Array(bytes.length + addStr.length);
  out.set(bytes, 0);
  for (var i = 0; i < addStr.length; i++) out[bytes.length + i] = addStr.charCodeAt(i) & 255;
  return { bytes: out, name: name, gender: gender };
}

function firstLetter_(name) {
  var c = Array.from(name)[0].toUpperCase();
  var map = { 'É': 'E', 'È': 'E', 'Ê': 'E', 'Á': 'A', 'À': 'A', 'Â': 'A', 'Ó': 'O', 'Ò': 'O', 'Ô': 'O', 'Ú': 'U', 'Ù': 'U', 'Û': 'U', 'Í': 'I', 'Ì': 'I', 'Î': 'I', 'Ç': 'C', 'Ñ': 'N' };
  return map[c] || c;
}
function rgb_(hex, op) {
  var n = parseInt(hex.slice(1), 16);
  return fmt_(((n >> 16) & 255) / 255) + ' ' + fmt_(((n >> 8) & 255) / 255) + ' ' + fmt_((n & 255) / 255) + ' ' + op + '\n';
}

/** Name als Text, mittig, bei Bedarf kleiner (max_width). */
function textOps_(font, name, sl) {
  var width = function (size) { return layout_(font, name, size, sl.tracking).width; };
  var size = sl.size * Math.min(1, sl.max_width / width(sl.size));
  var l = layout_(font, name, size, sl.tracking), k = size / font.upem, x = sl.cx - l.width / 2, s = rgb_(sl.color, 'rg');
  l.items.forEach(function (it) { if (it.path) s += svgToPdf_(it.path, x + it.x, sl.base, k) + 'f\n'; });
  return s;
}

/** QR-Code als Vektor (weißer Grund, 2 Module Rand). */
function qrOps_(url, q) {
  var qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  var n = qr.getModuleCount(), m = q.size / (n + 4), s = '1 1 1 rg\n' + fmt_(q.x) + ' ' + fmt_(q.y) + ' ' + fmt_(q.size) + ' ' + fmt_(q.size) + ' re f\n0.11 0.13 0.18 rg\n';
  for (var r = 0; r < n; r++) {
    var c = 0;
    while (c < n) {
      if (!qr.isDark(r, c)) { c++; continue; }
      var c0 = c; while (c < n && qr.isDark(r, c)) c++;
      s += fmt_(q.x + (c0 + 2) * m) + ' ' + fmt_(q.y + q.size - (r + 3) * m) + ' ' + fmt_((c - c0) * m + 0.02) + ' ' + fmt_(m + 0.02) + ' re\n';
    }
  }
  return s + 'f\n';
}

/** Ausweis: Name groß hell zum Nachfahren + darunter gepunktet (keine Startpunkte). Koordinaten im Ausweis-Raster 1003×560. */
function ausweisOps_(H, name, a) {
  var X = function (px) { return fmt_(a.x0 + px * a.sc); }, Y = function (py) { return fmt_(a.ytop - py * a.sc); };
  var word = function () {
    var x = 0, res = [];
    Array.from(name).forEach(function (ch) {
      var g = H[ch];
      g.p.forEach(function (p) { res.push(p.map(function (pt) { return [pt[0] + x, pt[1]]; })); });
      x += g.w + 6;
    });
    return { paths: res, w: x - 6 };
  }();
  var place = function (base, cap) {
    var k = cap / 21;
    if (word.w * k > 903) k = 903 / word.w;
    return { k: k, paths: word.paths.map(function (p) { return p.map(function (pt) { return [501.5 - word.w * k / 2 + pt[0] * k, base + (pt[1] - 9) * k]; }); }) };
  };
  var line = function (p) {
    var s = X(p[0][0]) + ' ' + Y(p[0][1]) + ' m\n';
    for (var i = 1; i < p.length; i++) s += X(p[i][0]) + ' ' + Y(p[i][1]) + ' l\n';
    if (p.length === 1) s += X(p[0][0] + 0.01) + ' ' + Y(p[0][1]) + ' l\n';
    return s + 'S\n';
  };
  var big = place(258, 140), shrink = Math.min(1, big.k / (140 / 21));
  var s = '1 J 1 j\n' + rgb_('#d6dee8', 'RG') + fmt_(Math.max(8, 14 * shrink) * a.sc) + ' w\n';
  big.paths.forEach(function (p) { s += line(p); });
  s += rgb_('#98a3ae', 'RG') + fmt_(4.6 * a.sc) + ' w [0 ' + fmt_(9.5 * a.sc) + '] 0 d\n';
  place(392, 86).paths.forEach(function (p) { s += line(p); });
  return s + '[] 0 d\n';
}

/** Hufeisen-Mittellinie (40er-Raster, Mitte 20/18) + Nagellöcher. */
var SHOE_ = [[11, 5], [4, 13, 3, 25, 11, 31.5], [16.5, 35.5, 23.5, 35.5, 29, 31.5], [37, 25, 36, 13, 29, 5]];
var SHOE_HOLES_ = [[6.4, 13.5], [5.9, 20.5], [8.6, 27.2], [31.4, 27.2], [34.1, 20.5], [33.6, 13.5]];
function shoeOps_(X, Y, cx, cy, scale, rot, col, sc) {
  var a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  var T = function (x, y) { x = (x - 20) * scale; y = (y - 18) * scale; return [cx + x * ca - y * sa, cy + x * sa + y * ca]; };
  var path = function () {
    var p0 = T(SHOE_[0][0], SHOE_[0][1]), s = fmt_(X(p0[0])) + ' ' + fmt_(Y(p0[1])) + ' m\n';
    for (var i = 1; i < SHOE_.length; i++) {
      var c = SHOE_[i], q1 = T(c[0], c[1]), q2 = T(c[2], c[3]), q3 = T(c[4], c[5]);
      s += [q1, q2, q3].map(function (q) { return fmt_(X(q[0])) + ' ' + fmt_(Y(q[1])); }).join(' ') + ' c\n';
    }
    return s;
  };
  var w = scale * sc, mix = function (hex) {   // Rille: Farbe 40 % deckend auf Weiß
    var n = parseInt(hex.slice(1), 16), f = function (v) { return fmt_((255 - (255 - v) * 0.4) / 255); };
    return f((n >> 16) & 255) + ' ' + f((n >> 8) & 255) + ' ' + f(n & 255) + ' RG\n';
  };
  var s = '0 J 1 j\n' + rgb_(col, 'RG') + fmt_(10 * w) + ' w\n' + path() + 'S\n';
  s += '1 1 1 RG ' + fmt_(7.4 * w) + ' w\n' + path() + 'S\n';
  s += mix(col) + fmt_(0.45 * w) + ' w [' + fmt_(1.2 * w) + ' ' + fmt_(1.6 * w) + '] 0 d\n' + path() + 'S\n[] 0 d\n';
  s += rgb_(col, 'rg');
  SHOE_HOLES_.forEach(function (h) { var p = T(h[0], h[1]); s += circle_(X(p[0]), Y(p[1]), 1.05 * w) + 'f\n'; });
  return s;
}

/** Glückshufeisen-Seite: Rahmen, kleine Hintergrund-Hufeisen, nummerierte Hufeisen des Anfangsbuchstabens. Raster 1003×534. */
function hufeisenOps_(data, letter, b) {
  var X = function (px) { return b.x0 + px * b.sc; }, Y = function (py) { return b.ytop - py * b.sc; };
  var SB = data.letters, strokes = SB.letters[letter] || SB.letters['M'];
  var uml = SB.umlaut.indexOf(letter) >= 0;
  var x0 = 260, x1 = 740, y0 = uml ? 130 : 80, y1 = 460;
  if (['I', 'J', 'L'].indexOf(letter) >= 0) { x0 = 380; x1 = 620; }
  var pts = [], hints = [];
  strokes.forEach(function (st) {
    var first = pts.length, prev = null;
    st.forEach(function (pt, i) {
      var idx;
      if (typeof pt === 'string') idx = parseInt(pt.slice(1), 10);
      else if (i === st.length - 1 && i > 0 && pt[0] === st[0][0] && pt[1] === st[0][1]) { hints.push([prev, first]); return; }
      else { pts.push([x0 + (x1 - x0) * pt[0], y0 + (y1 - y0) * pt[1]]); idx = pts.length - 1; }
      if (prev !== null && typeof pt === 'string') hints.push([prev, idx]);
      prev = idx;
    });
  });
  var s = '1 J 1 j\n';
  s += '1 1 1 rg ' + rgb_('#23345c', 'RG') + fmt_(3 * b.sc) + ' w\n' + rrect_(X(2), Y(532), 999 * b.sc, 530 * b.sc, 26 * b.sc) + 'B\n';
  var seed = letter.charCodeAt(0) * 9973, rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  var deco = [];
  for (var t = 0; t < 400 && deco.length < 30; t++) {
    var x = 40 + rnd() * 923, y = 30 + rnd() * 474, r = -25 + rnd() * 50;
    var free = pts.every(function (p) { return Math.hypot(x - p[0], y - p[1]) > 80; }) &&
               deco.every(function (p) { return Math.hypot(x - p[0], y - p[1]) > 40; }) && !(uml && y < 120 && x > 330 && x < 670);
    if (free) deco.push([x, y, r]);
  }
  deco.forEach(function (d) { s += shoeOps_(X, Y, d[0], d[1], 0.55, d[2], '#cdd6e2', b.sc); });
  if (hints.length) {
    s += '1 J ' + rgb_('#cdd6e2', 'RG') + fmt_(3 * b.sc) + ' w [0 ' + fmt_(10 * b.sc) + '] 0 d\n';
    hints.forEach(function (h) { s += fmt_(X(pts[h[0]][0])) + ' ' + fmt_(Y(pts[h[0]][1])) + ' m ' + fmt_(X(pts[h[1]][0])) + ' ' + fmt_(Y(pts[h[1]][1])) + ' l S\n'; });
    s += '[] 0 d\n';
  }
  if (uml) [395, 605].forEach(function (x) { s += shoeOps_(X, Y, x, 78, 1.1, 0, '#4c677c', b.sc); });
  var D = data.digits, k = 24 / D.upem * b.sc;
  pts.forEach(function (p, i) {
    s += shoeOps_(X, Y, p[0], p[1], 2.1, 0, '#4c677c', b.sc);
    var cx = p[0] + 46, cy = p[1] - 34;
    s += rgb_('#23345c', 'rg') + circle_(X(cx), Y(cy), 19 * b.sc) + 'f\n1 1 1 rg\n';
    var txt = String(i + 1), gl = txt.split('').map(function (c) { return D.glyphs[c]; });
    var w = gl.reduce(function (t, g) { return t + g[0]; }, 0);
    var top = Math.min.apply(null, gl.map(function (g) { return g[2][1]; })), bot = Math.max.apply(null, gl.map(function (g) { return g[2][3]; }));
    var gx = X(cx) - w * k / 2, base = Y(cy) + ((top + bot) / 2) * k;
    gl.forEach(function (g) { s += svgToPdf_(g[1], gx, base, k) + 'f\n'; gx += g[0] * k; });
  });
  return s;
}
function circle_(cx, cy, r) {
  var c = 0.5523 * r;
  return fmt_(cx + r) + ' ' + fmt_(cy) + ' m\n' +
    fmt_(cx + r) + ' ' + fmt_(cy + c) + ' ' + fmt_(cx + c) + ' ' + fmt_(cy + r) + ' ' + fmt_(cx) + ' ' + fmt_(cy + r) + ' c\n' +
    fmt_(cx - c) + ' ' + fmt_(cy + r) + ' ' + fmt_(cx - r) + ' ' + fmt_(cy + c) + ' ' + fmt_(cx - r) + ' ' + fmt_(cy) + ' c\n' +
    fmt_(cx - r) + ' ' + fmt_(cy - c) + ' ' + fmt_(cx - c) + ' ' + fmt_(cy - r) + ' ' + fmt_(cx) + ' ' + fmt_(cy - r) + ' c\n' +
    fmt_(cx + c) + ' ' + fmt_(cy - r) + ' ' + fmt_(cx + r) + ' ' + fmt_(cy - c) + ' ' + fmt_(cx + r) + ' ' + fmt_(cy) + ' c\nh\n';
}
function rrect_(x, y, w, h, r) {
  var c = 0.5523 * r;
  return fmt_(x + r) + ' ' + fmt_(y) + ' m ' + fmt_(x + w - r) + ' ' + fmt_(y) + ' l ' +
    fmt_(x + w - r + c) + ' ' + fmt_(y) + ' ' + fmt_(x + w) + ' ' + fmt_(y + r - c) + ' ' + fmt_(x + w) + ' ' + fmt_(y + r) + ' c ' +
    fmt_(x + w) + ' ' + fmt_(y + h - r) + ' l ' +
    fmt_(x + w) + ' ' + fmt_(y + h - r + c) + ' ' + fmt_(x + w - r + c) + ' ' + fmt_(y + h) + ' ' + fmt_(x + w - r) + ' ' + fmt_(y + h) + ' c ' +
    fmt_(x + r) + ' ' + fmt_(y + h) + ' l ' +
    fmt_(x + r - c) + ' ' + fmt_(y + h) + ' ' + fmt_(x) + ' ' + fmt_(y + h - r + c) + ' ' + fmt_(x) + ' ' + fmt_(y + h - r) + ' c ' +
    fmt_(x) + ' ' + fmt_(y + r) + ' l ' +
    fmt_(x) + ' ' + fmt_(y + r - c) + ' ' + fmt_(x + r - c) + ' ' + fmt_(y) + ' ' + fmt_(x + r) + ' ' + fmt_(y) + ' c h\n';
}

// ---------- Hilfsfunktionen (wie bei der Mondmission) ----------
function readData_(bytes) {
  var start = indexOf_(bytes, '%%AWDATA-BEGIN%%'), end = indexOf_(bytes, '%%AWDATA-END%%', start);
  if (start < 0 || end < 0) throw new Error('TEMPLATE: Vorlage ohne Layoutdaten (falsche Datei?)');
  return JSON.parse(asciiSlice_(bytes, start + 16, end));
}
function indexOf_(bytes, ascii, from) {
  var first = ascii.charCodeAt(0), n = ascii.length;
  outer: for (var i = from || 0; i <= bytes.length - n; i++) {
    if (bytes[i] !== first) continue;
    for (var j = 1; j < n; j++) if (bytes[i + j] !== ascii.charCodeAt(j)) continue outer;
    return i;
  }
  return -1;
}
function asciiSlice_(bytes, a, b) {
  var s = '', CH = 8192;
  for (var i = a; i < b; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(b, i + CH)));
  return s;
}
function layout_(font, text, size, tracking) {
  var s = size / font.upem, items = [], x = 0;
  Array.from(text).forEach(function (ch) {
    var gl = font.glyphs[ch];
    items.push({ x: x, path: gl[1] });
    x += gl[0] * s + tracking * size;
  });
  return { items: items, width: x - tracking * size };
}
function svgToPdf_(d, ox, oy, k) {
  var t = d.match(/[MLHVQCZmlhvqcz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [], i = 0, cmd = '', cx = 0, cy = 0, sx = 0, sy = 0, out = '';
  var X = function (v) { return fmt_(ox + v * k); }, Y = function (v) { return fmt_(oy - v * k); };
  var num = function () { return parseFloat(t[i++]); };
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) cmd = t[i++];
    if (cmd === 'M') { cx = num(); cy = num(); sx = cx; sy = cy; out += X(cx) + ' ' + Y(cy) + ' m\n'; cmd = 'L'; }
    else if (cmd === 'L') { cx = num(); cy = num(); out += X(cx) + ' ' + Y(cy) + ' l\n'; }
    else if (cmd === 'H') { cx = num(); out += X(cx) + ' ' + Y(cy) + ' l\n'; }
    else if (cmd === 'V') { cy = num(); out += X(cx) + ' ' + Y(cy) + ' l\n'; }
    else if (cmd === 'Q') {
      var qx = num(), qy = num(), x = num(), y = num();
      out += X(cx + 2 / 3 * (qx - cx)) + ' ' + Y(cy + 2 / 3 * (qy - cy)) + ' ' + X(x + 2 / 3 * (qx - x)) + ' ' + Y(y + 2 / 3 * (qy - y)) + ' ' + X(x) + ' ' + Y(y) + ' c\n';
      cx = x; cy = y;
    } else if (cmd === 'C') {
      var a = num(), b = num(), c = num(), e = num(); cx = num(); cy = num();
      out += X(a) + ' ' + Y(b) + ' ' + X(c) + ' ' + Y(e) + ' ' + X(cx) + ' ' + Y(cy) + ' c\n';
    } else if (cmd === 'Z' || cmd === 'z') { out += 'h\n'; cx = sx; cy = sy; cmd = ''; }
    else throw new Error('Unbekannter Pfadbefehl: ' + cmd);
  }
  return out;
}
function fmt_(v) { return (Math.round(v * 1000) / 1000).toString(); }
function stream_(s) { return '<</Length ' + s.length + '>>\nstream\n' + s + '\nendstream'; }
function pdfText_(s) {
  var h = '<FEFF';
  for (var i = 0; i < s.length; i++) h += ('000' + s.charCodeAt(i).toString(16)).slice(-4);
  return h + '>';
}

// ======= qrcode =======
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

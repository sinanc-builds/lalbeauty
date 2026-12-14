// Build der statischen Website: content/site.json + src/img → site/
// Aufruf:  node scripts/build.ts            baut HTML und Bildvarianten
//          node scripts/build.ts --pruefen  baut nur im Speicher und prüft, ob site/ aktuell ist (für CI)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dirname, '..');
const SITE = join(ROOT, 'site');
const QUELLE_BILDER = join(ROOT, 'src', 'img');
const ZIEL_BILDER = join(SITE, 'assets', 'img', 'web');
const URL_BILDER = '/assets/img/web';
const PRUEFEN = process.argv.includes('--pruefen');

const site = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8'));

// ---------- Hilfen ----------

/** Text für HTML maskieren (alle Inhalte aus site.json gehen hier durch). */
const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const kurzHash = (daten: string | Buffer): string => createHash('sha256').update(daten).digest('hex').slice(0, 10);

const chf = (l: { chf: number; ab: boolean }): string => `${l.ab ? 'ab ' : ''}CHF ${l.chf.toFixed(2)}`;

/** Alle «_offen»-Felder einsammeln, damit offene Punkte beim Build sichtbar werden. */
function offenePunkte(wert: unknown, pfad = ''): string[] {
  if (Array.isArray(wert)) return wert.flatMap((v, i) => offenePunkte(v, `${pfad}[${i}]`));
  if (wert && typeof wert === 'object') {
    return Object.entries(wert).flatMap(([k, v]) =>
      k.startsWith('_offen') ? [`${pfad || '/'}: ${v}`] : offenePunkte(v, pfad ? `${pfad}.${k}` : k),
    );
  }
  return [];
}

// ---------- Bilder ----------

// Breiten je Einsatz; nie grösser als das Quellbild
const ROLLEN = {
  hero: { breiten: [800, 1280, 1920], sizes: '100vw' },
  karte: { breiten: [480, 800, 1200], sizes: '(max-width: 860px) calc(100vw - 44px), 572px' },
  portraet: { breiten: [600, 900, 1200], sizes: '(max-width: 860px) calc(100vw - 44px), 520px' },
  galerieGross: { breiten: [600, 1000, 1500], sizes: '(max-width: 860px) calc(100vw - 44px), 480px' },
  galerie: { breiten: [400, 800], sizes: '(max-width: 860px) calc(50vw - 30px), 340px' },
} as const;
type Rolle = keyof typeof ROLLEN;

const QUALITAET = { webp: 78, jpg: 80 };

type Variante = { datei: string; breite: number; hoehe: number; format: 'webp' | 'jpg'; quelle: string };
const varianten = new Map<string, Variante>();

/** Kennzeichnung nach Dateiname (E-0048, E-0050): hängt am Bild, nicht am Platz auf der Seite. */
function kennzeichnung(name: string): string | null {
  if (name.startsWith('symbolbild-')) return 'Symbolbild';
  if (name.includes('visualisierung')) return 'Visualisierung';
  return null;
}

/** Quellbild prüfen: keine GPS-Daten (EXIF-Tag 0x8825 im IFD0). */
function pruefeKeinGps(name: string, exif: Buffer | undefined): void {
  if (!exif) return;
  const t = exif.indexOf('MM') >= 0 && exif.indexOf('MM') < 8 ? exif.indexOf('MM') : exif.indexOf('II');
  if (t < 0) return;
  const le = exif.toString('latin1', t, t + 2) === 'II';
  const u16 = (o: number) => (le ? exif.readUInt16LE(t + o) : exif.readUInt16BE(t + o));
  const u32 = (o: number) => (le ? exif.readUInt32LE(t + o) : exif.readUInt32BE(t + o));
  const ifd = u32(4);
  const anzahl = u16(ifd);
  for (let i = 0; i < anzahl; i++) {
    if (u16(ifd + 2 + i * 12) === 0x8825) throw new Error(`${name}: Quellbild enthält GPS-Daten – Abbruch`);
  }
}

const metaCache = new Map<string, { w: number; h: number; daten: Buffer }>();
async function quelle(name: string) {
  if (!metaCache.has(name)) {
    const pfad = join(QUELLE_BILDER, `${name}.jpg`);
    if (!existsSync(pfad)) throw new Error(`Bild fehlt: src/img/${name}.jpg`);
    const daten = readFileSync(pfad);
    const m = await sharp(daten).metadata();
    pruefeKeinGps(name, m.exif);
    metaCache.set(name, { w: m.width!, h: m.height!, daten });
  }
  return metaCache.get(name)!;
}

/** <picture> mit WebP und JPG in mehreren Breiten. */
async function bild(name: string, rolle: Rolle, alt: string, opt: { eager?: boolean; klasse?: string } = {}) {
  const q = await quelle(name);
  const { breiten, sizes } = ROLLEN[rolle];
  const ws = [...new Set(breiten.map((b) => Math.min(b, q.w)))];
  const hash = kurzHash(Buffer.concat([q.daten, Buffer.from(JSON.stringify(QUALITAET))]));
  const set = (format: 'webp' | 'jpg') =>
    ws
      .map((w) => {
        const datei = `${name}-${w}.${hash}.${format}`;
        varianten.set(datei, { datei, breite: w, hoehe: Math.round((q.h * w) / q.w), format, quelle: name });
        return `${URL_BILDER}/${datei} ${w}w`;
      })
      .join(', ');
  const webp = set('webp');
  const jpg = set('jpg');
  const groesste = ws[ws.length - 1];
  const label = kennzeichnung(name);
  const altText = label ? `${alt} (${label})` : alt;
  const laden = opt.eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return {
    html:
      `<div class="bild${opt.klasse ? ' ' + opt.klasse : ''}">` +
      `<picture><source type="image/webp" srcset="${webp}" sizes="${sizes}">` +
      `<img src="${URL_BILDER}/${name}-${ws[0]}.${hash}.jpg" srcset="${jpg}" sizes="${sizes}" ` +
      `width="${groesste}" height="${Math.round((q.h * groesste) / q.w)}" alt="${esc(altText)}" ${laden} decoding="async"></picture>` +
      (label ? `<span class="kennz" aria-hidden="true">${label}</span>` : '') +
      `</div>`,
    preload: `<link rel="preload" as="image" type="image/webp" imagesrcset="${webp}" imagesizes="${sizes}" fetchpriority="high">`,
  };
}

async function bilderSchreiben(): Promise<void> {
  mkdirSync(ZIEL_BILDER, { recursive: true });
  const gewollt = new Set(varianten.keys());
  // Veraltete Varianten entfernen (generierter Ordner, keine Quelldateien)
  for (const f of readdirSync(ZIEL_BILDER)) if (!gewollt.has(f)) rmSync(join(ZIEL_BILDER, f));
  let neu = 0;
  for (const v of varianten.values()) {
    const ziel = join(ZIEL_BILDER, v.datei);
    if (existsSync(ziel)) continue; // Name enthält Hash der Quelle → unverändert
    const s = sharp(metaCache.get(v.quelle)!.daten).resize(v.breite); // Metadaten werden nicht übernommen
    await (v.format === 'webp'
      ? s.webp({ quality: QUALITAET.webp })
      : s.jpeg({ quality: QUALITAET.jpg, mozjpeg: true, progressive: true })
    ).toFile(ziel);
    neu++;
  }
  console.log(`Bilder: ${varianten.size} Varianten, ${neu} neu erzeugt`);
}

// ---------- Seitenteile ----------

const s = site.studio;
const telHref = `tel:${s.telefon_link}`;
// WhatsApp nur als einfacher Link (kein Skript, kein Widget, nichts von Meta eingebunden)
if (!/^\d{8,15}$/.test(s.whatsapp_nummer)) throw new Error('studio.whatsapp_nummer: nur Ziffern im internationalen Format, z. B. 41796729955');
const waHref = `https://wa.me/${s.whatsapp_nummer}`;
const cssVersion = kurzHash(readFileSync(join(SITE, 'assets', 'css', 'main.css')));

function kopf(titel: string, beschreibung: string, extra = ''): string {
  const robots = site.seo.indexieren ? 'index, follow' : 'noindex, nofollow';
  return `<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Generiert aus content/site.json (scripts/build.ts) – nicht von Hand ändern -->
<meta name="robots" content="${robots}">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(beschreibung)}">
<meta name="theme-color" content="#F8F5F0">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/bodoni-moda-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
${extra}<link rel="stylesheet" href="/assets/css/main.css?v=${cssVersion}">
</head>`;
}

function kopfzeile(): string {
  const nav = site.navigation.map((n: any) => `<a href="/${esc(n.ziel)}">${esc(n.text)}</a>`).join('');
  return `<a class="skip" href="#inhalt">Zum Inhalt</a>
<header class="kopf"><div class="wrap">
<a class="marke" href="/"><img src="/assets/img/logo.svg" alt="${esc(s.name)} – zur Startseite" width="1000" height="659"></a>
<nav aria-label="Hauptnavigation">${nav}<a class="btn sm" href="${telHref}">${esc(s.telefon)}</a></nav>
</div></header>`;
}

function fusszeile(): string {
  const f = site.fuss;
  const zeiten = site.arbeitszeiten.map((z: any) => `${esc(z.tag)} ${z.zeiten.map(esc).join(' · ')}`).join('<br>');
  const park = s.parkplaetze.sichtbar ? `<br>${esc(s.parkplaetze.text)}` : '';
  return `<footer class="fuss" id="kontakt"><div class="wrap">
<div class="raster">
<div><img class="fusslogo" src="/assets/img/logo.svg" alt="${esc(s.name)}" width="1000" height="659" loading="lazy"></div>
<div><h2>${esc(f.studio)}</h2><p>${esc(s.strasse)}<br>${esc(s.plz_ort)}<br><a href="${esc(s.maps_url)}" rel="noopener">${esc(f.maps)}</a>${park}</p></div>
<div><h2>${esc(f.termine)}</h2><p>${zeiten}</p></div>
<div><h2>${esc(f.kontakt)}</h2><p><a href="${telHref}">${esc(s.telefon)}</a><br><a href="${waHref}" rel="noopener">WhatsApp</a><br><a href="mailto:${esc(s.email)}">${esc(s.email)}</a><br><a href="${esc(s.instagram_url)}" rel="noopener">Instagram @${esc(s.instagram)}</a></p></div>
</div>
<div class="recht"><span>${esc(site.regeln.absage_text)}</span><span><a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a> · © ${esc(f.jahr)} ${esc(s.name)}</span></div>
</div></footer>`;
}

function handyleiste(): string {
  const a = site.aktionen;
  return `<div class="handyleiste"><a class="btn" href="${telHref}">${esc(a.termin)}</a><a class="btn hell" href="${waHref}" rel="noopener">${esc(a.whatsapp)}</a></div>`;
}

const seite = (kopfHtml: string, inhalt: string): string =>
  `${kopfHtml}
<body>
${kopfzeile()}
${inhalt}
${fusszeile()}
${handyleiste()}
</body>
</html>
`;

// ---------- Startseite ----------

async function startseite(): Promise<string> {
  const a = site.aktionen;
  const h = site.hero;
  const hero = await bild(h.bild, 'hero', h.alt, { eager: true, klasse: 'hero-bild' });

  const vertrauen = site.vertrauen.map((v: any) => `<li><b>${esc(v.gross)}</b>${esc(v.klein)}</li>`).join('');

  const sig = site.signature;
  const leitsatz = sig.leitsatz.sichtbar
    ? `<p><strong>${esc(sig.leitsatz.satz)}</strong> ${esc(sig.leitsatz.text)}</p>`
    : '';
  const karten = (
    await Promise.all(
      sig.karten.map(async (k: any) => {
        const b = await bild(k.bild, 'karte', k.alt);
        return `<article class="karte">${b.html}<div class="kt"><p class="kick">${esc(k.kick)}</p><h3>${esc(k.titel)}</h3><p>${esc(k.text)}</p><a class="link" href="#${esc(k.ziel)}">${esc(sig.link_text)} <span aria-hidden="true">→</span></a></div></article>`;
      }),
    )
  ).join('\n');

  const ahu = site.ahu;
  const portraet = await bild(ahu.bild, 'portraet', ahu.alt, { klasse: 'portraet' });
  const zitat = ahu.zitat.sichtbar ? `<blockquote>${esc(ahu.zitat.text)}</blockquote>` : '';

  const p = site.preise;
  const kategorien = p.kategorien
    .map((k: any) => {
      const zeilen = k.leistungen
        .map(
          (l: any) =>
            `<li class="zeile"><div><span class="zn">${esc(l.name)}</span>${l.text ? `<span class="zt">${esc(l.text)}</span>` : ''}</div><span class="zd">${esc(l.min)} Min.</span><span class="zp">${esc(chf(l))}</span></li>`,
        )
        .join('');
      // id am Inhalt: Browser klappen <details> beim Sprung auf ein Ziel darin selbst auf (ohne JavaScript)
      return `<details${k.offen ? ' open' : ''}><summary><h3>${esc(k.name)}</h3><span class="plus" aria-hidden="true">+</span></summary><ul class="zeilen" id="${esc(k.id)}">${zeilen}</ul></details>`;
    })
    .join('\n');

  const g = site.galerie;
  const galerie = (
    await Promise.all(
      g.bilder.map((b: any, i: number) =>
        bild(b.bild, i === 0 ? 'galerieGross' : 'galerie', b.alt, { klasse: i === 0 ? 'gross' : '' }).then((x) => x.html),
      ),
    )
  ).join('');
  const galerieText = g.text.sichtbar ? `<p>${esc(g.text.text)}</p>` : '';

  const c = site.aufruf;
  const faq = site.faq.sichtbar
    ? `<section class="abschnitt"><div class="wrap"><div class="titelzeile"><div><p class="kick">${esc(site.faq.kick)}</p><h2>${esc(site.faq.titel)}</h2></div></div><div class="faq">${site.faq.fragen.map((f: any) => `<details><summary><h3>${esc(f.frage)}</h3><span class="plus" aria-hidden="true">+</span></summary><p>${esc(f.antwort)}</p></details>`).join('')}</div></div></section>`
    : '';

  const inhalt = `<main id="inhalt">
<section class="hero">${hero.html}
<div class="wrap hero-in"><div class="hero-text"><p class="ort">${esc(h.ort)}</p><h1>${esc(h.titel)}</h1><p class="lead">${esc(h.text)}</p></div>
<div class="hero-aktionen"><a class="btn" href="${telHref}">${esc(a.termin)}</a><a class="btn rand-hell" href="${esc(s.instagram_url)}" rel="noopener">${esc(a.instagram)}</a></div></div>
</section>
<ul class="vertrauen">${vertrauen}</ul>

<section class="abschnitt" id="treatments"><div class="wrap">
<div class="titelzeile"><div><p class="kick">${esc(sig.kick)}</p><h2>${sig.titel.map(esc).join('<br>')}</h2></div><div class="titeltext">${leitsatz}<p>${esc(sig.text)}</p></div></div>
<div class="karten">
${karten}
</div></div></section>

<section class="abschnitt ahu" id="ahu"><div class="wrap">
${portraet.html}
<div><p class="kick">${esc(ahu.kick)}</p><h2>${esc(ahu.titel)}</h2>${zitat}${ahu.absaetze.map((t: string) => `<p>${esc(t)}</p>`).join('')}
<ul class="ausbildungen">${ahu.ausbildungen.map((t: string) => `<li>${esc(t)}</li>`).join('')}</ul>
<p class="unterschrift">${esc(ahu.unterschrift)}</p></div>
</div></section>

<section class="abschnitt" id="preise"><div class="wrap">
<div class="titelzeile"><div><p class="kick">${esc(p.kick)}</p><h2>${esc(p.titel)}</h2></div><div class="titeltext"><p>${esc(p.text)}</p></div></div>
<div class="liste">
${kategorien}
</div></div></section>

<section class="abschnitt oben-null" id="studio"><div class="wrap">
<div class="titelzeile"><div><p class="kick">${esc(g.kick)}</p><h2>${esc(g.titel)}</h2></div>${galerieText ? `<div class="titeltext">${galerieText}</div>` : ''}</div>
<div class="galerie">${galerie}</div>
</div></section>

<section class="aufruf"><div class="wrap">
<p class="kick">${esc(c.kick)}</p><h2>${c.titel.map(esc).join('<br>')}</h2><p>${esc(c.text)}</p>
<p class="aktionen"><a class="btn hell" href="${telHref}">${esc(a.anrufen)} ${esc(s.telefon)}</a><a class="btn rand-hell" href="${waHref}" rel="noopener">${esc(a.whatsapp)}</a><a class="btn rand-hell" href="${esc(s.instagram_url)}" rel="noopener">${esc(a.instagram)}</a></p>
<p class="klein">${esc(a.hinweis_buchung)}</p>
</div></section>
${faq}
</main>`;

  return seite(kopf(site.seo.titel, site.seo.beschreibung, hero.preload + '\n'), inhalt);
}

function textseite(datei: string, titel: string): string {
  const fragment = readFileSync(join(ROOT, 'content', 'seiten', `${datei}.html`), 'utf8').trim();
  const inhalt = `<main id="inhalt" class="textseite"><div class="wrap">
${fragment}
<p><a class="zurueck" href="/">← Zur Startseite</a></p>
</div></main>`;
  return seite(kopf(`${titel} – ${s.name}`, `${titel} von ${s.name}, Weiningen ZH.`), inhalt);
}

// ---------- Ablauf ----------

const dateien: Record<string, string> = { 'index.html': await startseite() };
for (const sz of site.seiten) dateien[`${sz.datei}.html`] = textseite(sz.datei, sz.titel);

if (PRUEFEN) {
  const fehler: string[] = [];
  for (const [name, html] of Object.entries(dateien)) {
    const pfad = join(SITE, name);
    if (!existsSync(pfad) || readFileSync(pfad, 'utf8') !== html) fehler.push(`site/${name} passt nicht zu content/site.json`);
  }
  for (const v of varianten.keys()) if (!existsSync(join(ZIEL_BILDER, v))) fehler.push(`Bildvariante fehlt: ${v}`);
  if (fehler.length) {
    console.error(`Nicht aktuell – bitte «npm run build» ausführen und committen:\n- ${fehler.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`site/ ist aktuell (${Object.keys(dateien).length} Seiten, ${varianten.size} Bildvarianten)`);
} else {
  for (const [name, html] of Object.entries(dateien)) writeFileSync(join(SITE, name), html);
  await bilderSchreiben();
  console.log(`Seiten: ${Object.keys(dateien).join(', ')}`);
}

const offen = offenePunkte(site);
if (offen.length) console.log(`\nOffene Punkte (⚠, nicht auf der Seite):\n- ${offen.join('\n- ')}`);

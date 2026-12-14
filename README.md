# lalbeauty.ch

Website von L’AL Beauty, Beauty-Studio in Weiningen ZH. Statische Seite, ausgeliefert von nginx in Docker hinter Traefik.

**Stand:** Phase 2, Startseite nach Mockup v3, weiterhin `noindex`. Termine per Telefon und Instagram, Online-Buchung folgt.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `content/site.json` | einzige Inhaltsdatei: Texte, Leistungen, Preise, Zeiten, Bildzuordnung |
| `content/seiten/` | Text von Impressum und Datenschutz |
| `src/img/` | Quellbilder (Kopie aus Vault `Assets/Fotos/Web`, nur genutzte) |
| `scripts/build.ts` | baut `site/*.html` und Bildvarianten (WebP + JPG) |
| `site/` | ausgelieferte Dateien; HTML und `assets/img/web/` sind generiert, CSS von Hand |
| `deploy/docker-compose.yml` | Docker-Projekt `lalbeauty-web` (fetch + web) |
| `deploy/nginx/` | nginx-Konfiguration und Security-Header |
| `scripts/test-lokal.sh` | lokaler Test mit nginx für Windows |

## Inhalte ändern

1. `content/site.json` bearbeiten (bzw. Bild in `src/img/` ersetzen)
2. `npm ci --ignore-scripts` (einmalig), dann `npm run build`
3. `site/` mitcommitten. Die GitHub Action prüft mit `npm run pruefen`, dass `site/` zu `site.json` passt.

- Felder `_offen` (⚠) erscheinen nicht auf der Seite; der Build listet sie am Schluss auf.
- `sichtbar: false` blendet einen Abschnitt aus (Resultate, Stimmen, FAQ, Zitat, Leitsatz …).
- Kennzeichnung hängt am Dateinamen: `symbolbild-*` → «Symbolbild», `*visualisierung*` → «Visualisierung» (E-0048, E-0050).

## Betrieb

- `fetch` läuft dauerhaft (nicht als root): holt `main` beim Start und danach stündlich und kopiert `site/` sowie `deploy/nginx/` nur bei neuem Commit in die Volumes; `web` liefert read-only aus.
- Inhalte gehen nach einem Push innert einer Stunde live. Geänderte nginx-Konfiguration braucht einen Neustart von `web`.
- Nach einem Neustart des VPS füllt `fetch` die tmpfs-Volumes neu (einige Sekunden ohne Inhalt).
- TLS über Let’s Encrypt (Traefik), `www` leitet per 301 auf `lalbeauty.ch` um.

## Go-live-Checkliste (noindex aufheben)

- `X-Robots-Tag` in `deploy/nginx/headers.inc` entfernen
- `seo.indexieren` in `content/site.json` auf `true`, neu bauen
- `site/robots.txt` auf `Allow` + Sitemap umstellen
- alle mit ⚠ markierten Platzhalter ersetzen

## Lizenzen

Schriften Bodoni Moda und Jost: SIL Open Font License 1.1 (`site/assets/fonts/OFL-*.txt`). Logo und Inhalte: © L’AL Beauty, nicht zur Weiterverwendung.

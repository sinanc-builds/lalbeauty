# lalbeauty.ch

Website von L’AL Beauty, Beauty-Studio in Weiningen ZH. Statische Seite, ausgeliefert von nginx in Docker hinter Traefik.

**Stand:** Phase 1, Platzhalterseite mit `noindex`.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `site/` | ausgelieferte Dateien (HTML, CSS, Schriften, Bilder) |
| `content/site.json` | einzige Inhaltsdatei (Studio-Angaben, später Leistungen und Preise) |
| `deploy/docker-compose.yml` | Docker-Projekt `lalbeauty-web` (fetch + web) |
| `deploy/nginx/` | nginx-Konfiguration und Security-Header |
| `scripts/test-lokal.sh` | lokaler Test mit nginx für Windows |

## Betrieb

- `fetch` läuft dauerhaft (nicht als root): holt `main` beim Start und danach stündlich und kopiert `site/` sowie `deploy/nginx/` nur bei neuem Commit in die Volumes; `web` liefert read-only aus.
- Inhalte gehen nach einem Push innert einer Stunde live. Geänderte nginx-Konfiguration braucht einen Neustart von `web`.
- Nach einem Neustart des VPS füllt `fetch` die tmpfs-Volumes neu (einige Sekunden ohne Inhalt).
- TLS über Let’s Encrypt (Traefik), `www` leitet per 301 auf `lalbeauty.ch` um.

## Go-live-Checkliste (noindex aufheben)

- `X-Robots-Tag` in `deploy/nginx/headers.inc` entfernen
- `<meta name="robots">` in allen HTML-Seiten entfernen
- `site/robots.txt` auf `Allow` + Sitemap umstellen
- alle mit ⚠ markierten Platzhalter ersetzen

## Lizenzen

Schriften Bodoni Moda und Jost: SIL Open Font License 1.1 (`site/assets/fonts/OFL-*.txt`). Logo und Inhalte: © L’AL Beauty, nicht zur Weiterverwendung.

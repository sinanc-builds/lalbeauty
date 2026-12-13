# lalbeauty – Projektregeln

Projektwissen, Entscheide und Phasenplan liegen im Vault: `C:\vault-arbeit\75_LALBEAUTY` (Basisdokument `LALBEAUTY.md`, Plan `Wissen/W-0010`, Übergabe `Wissen/W-0011`). Aktive Entscheide gehen vor.

- Repo ist **öffentlich**: keine Zugangsdaten, keine Kundendaten, keine Testdaten mit echten Personen.
- Inhalte nur in `content/site.json`; Platzhalter mit ⚠ und sichtbar mit `.ph` kennzeichnen.
- Farben nur über CSS-Variablen in `site/assets/css/main.css` (Mockup v3). Schriften selbst gehostet, keine externen Abrufe (CSP nur `self`).
- Bis Go-live: `noindex` (Meta, `X-Robots-Tag`, robots.txt) – Checkliste im README.
- Bilder nur aus Vault `Assets/Fotos/Web/`; Symbolbilder als «Symbolbild», Hero als «Visualisierung» kennzeichnen.
- VPS 1620696: nur Projekt `lalbeauty-web` anfassen, Deploy nur mit Sinans OK. Traefik läuft im Host-Netz (Entrypoint `websecure`, Resolver `letsencrypt`).
- Hostinger-Compose-API kann kein `build:` – nur fertige Images.
- Lokaler Test: `scripts/test-lokal.sh` (nginx für Windows, kein Docker auf dem PC).

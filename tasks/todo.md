# Phase 1 – Repo, Gerüst, Platzhalterseite

Quelle: Vault `75_LALBEAUTY/Wissen/W-0011` (inkl. «Sicherheit in Phase 1»), E-0032, E-0033.

- [x] Traefik-Namen auf dem VPS lesend geprüft (Entrypoint `websecure`, Resolver `letsencrypt`, Traefik im Host-Netz)
- [x] Git-Repo lokal, Branch `main`, noreply-Mail, gitleaks-Pre-commit-Hook
- [x] `.gitignore` (`.env`, `.env.local`), `.env.example`, README, CLAUDE.md
- [x] Schriften Bodoni Moda + Jost als woff2 (OFL) selbst gehostet
- [x] Logo in Soft Black, Platzhalterseite (noindex), robots.txt Disallow
- [x] Kurzes Impressum + Datenschutz (Platzhalter markiert)
- [x] `content/site.json` (Studio-Angaben)
- [x] nginx-Konfiguration mit Security-Headern (HSTS, CSP nur `self`, XCTO, Referrer, Permissions) und X-Robots-Tag
- [x] docker-compose `lalbeauty-web`: fetch + web, read_only, no-new-privileges, cap_drop ALL, nicht root, Log-Rotation, Traefik-Labels, 301 www → lalbeauty.ch
- [x] Lokaler Test mit nginx 1.28.3 (Windows): Konfiguration startet, Header, 404, robots.txt, 301 www geprüft; Screenshots Desktop + iPhone
- [x] gitleaks über ganzes Repo, erster Commit
- [x] GitHub-Repo öffentlich, Secret Scanning + Push Protection, Dependabot-Alerts, Branch-Schutz `main`
- [x] Deploy auf VPS (Projekt `lalbeauty-web`), DNS unverändert korrekt, Let’s-Encrypt-Zertifikat, Abnahme per curl
- [x] Log im Vault nachtragen

# Phase 2 – Startseite nach Mockup v3

Quelle: Mockup v3 (Stand 13.12., 23:22), W-0012, W-0013, E-0039, E-0044, E-0048, E-0050. Freigabe Sinan 14.12.2026.

- [x] Build: `scripts/build.ts` (Node 24, sharp) liest `content/site.json`, schreibt `site/*.html` und Bildvarianten
- [x] Bilder aus Vault `Assets/Fotos/Web` nach `src/img/` (nur genutzte), Prüfung auf GPS, WebP + JPG, srcset, lazy
- [x] Kennzeichnung «Visualisierung» (Hero) und «Symbolbild» (symbolbild-*) dezent, auch im alt-Text
- [x] Inhalte: Texte W-0013, 25 Leistungen mit Dauer aus W-0012, PMU vor Brows, Lashes-Karte mit symbolbild-lashes-werkzeug
- [x] Ausgeblendet: Results, Stimmen, Zitat, Leitsatz, Studio-Satz, FAQ, Parkplätze
- [x] Buttons nur Telefon und Instagram, kein «Buchen» pro Zeile, kein WhatsApp
- [x] Impressum + Datenschutz über dasselbe Gerüst
- [x] GitHub Action: prüft, dass `site/` zu `site.json` passt
- [x] Lokaler Test (nginx), Header, keine Fremdanfragen, Screenshots Desktop + iPhone
- [x] Abnahme Sinan (14.12., mit WhatsApp-Ergänzung)
- [x] E-0048 im Vault nachführen
- [x] Push, Live-Prüfung (curl + iPhone), Log im Vault, A-0010, I-0009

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

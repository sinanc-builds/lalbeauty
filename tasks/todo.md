# Phase 1 – Repo, Gerüst, Platzhalterseite

Quelle: Vault `75_LALBEAUTY/Wissen/W-0011` (inkl. «Sicherheit in Phase 1»), E-0032, E-0033.

- [x] Traefik-Namen auf dem VPS lesend geprüft (Entrypoint `websecure`, Resolver `letsencrypt`, Traefik im Host-Netz)
- [x] Git-Repo lokal, Branch `main`, noreply-Mail, gitleaks-Pre-commit-Hook
- [ ] `.gitignore` (`.env`, `.env.local`), `.env.example`, README, CLAUDE.md
- [ ] Schriften Bodoni Moda + Jost als woff2 (OFL) selbst gehostet
- [ ] Logo in Soft Black, Platzhalterseite (noindex), robots.txt Disallow
- [ ] Kurzes Impressum + Datenschutz (Platzhalter markiert)
- [ ] `content/site.json` (Studio-Angaben)
- [ ] nginx-Konfiguration mit Security-Headern (HSTS, CSP nur `self`, XCTO, Referrer, Permissions) und X-Robots-Tag
- [ ] docker-compose `lalbeauty-web`: fetch + web, read_only, no-new-privileges, cap_drop ALL, nicht root, Log-Rotation, Traefik-Labels, 301 www → lalbeauty.ch
- [ ] Lokaler Test: nginx-Konfiguration mit `nginx -t`, curl auf Header, Screenshots Desktop + iPhone
- [ ] gitleaks über ganzes Repo, erster Commit
- [ ] Nach OK Sinan: GitHub-Repo öffentlich, Secret Scanning + Push Protection, Dependabot-Alerts, Branch-Schutz `main`
- [ ] Nach OK Sinan: Deploy auf VPS, DNS/Zertifikat prüfen
- [ ] Log im Vault nachtragen

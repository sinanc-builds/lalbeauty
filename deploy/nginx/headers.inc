# Security-Header (W-0011 «Sicherheit in Phase 1»).
# Wird in jedem server- und location-Block eingebunden, da add_header sonst nicht vererbt wird.
add_header Strict-Transport-Security "max-age=31536000" always;
add_header Content-Security-Policy "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
# Bis zum Go-live: Suchmaschinen aussperren. Beim Go-live diese Zeile entfernen.
add_header X-Robots-Tag "noindex, nofollow" always;

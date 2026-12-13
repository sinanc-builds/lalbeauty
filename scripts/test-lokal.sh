#!/usr/bin/env bash
# Lokaler Test der Website mit nginx für Windows (gleiche Version wie im Container: 1.28).
# Verwendet deploy/nginx/default.conf + headers.inc unverändert, nur Pfade und Hosts werden angepasst.
# Aufruf:  scripts/test-lokal.sh [arbeitsordner]      → http://localhost:8080
# Stoppen: scripts/test-lokal.sh [arbeitsordner] stop
set -euo pipefail

VERSION=1.28.3
# nginx.exe braucht Windows-Pfade (C:/…), daher cygpath -m
winpfad() { cygpath -m "$1" 2>/dev/null || echo "$1"; }
REPO="$(winpfad "$(cd "$(dirname "$0")/.." && pwd)")"
WORK="$(winpfad "${1:-${TEMP:-/tmp}/lalbeauty-nginx}")"
NGX="$WORK/nginx-$VERSION"
PREFIX="$WORK/prefix"

if [ "${2:-}" = "stop" ]; then
  (cd "$NGX" && ./nginx.exe -p "$PREFIX/" -c conf/nginx.conf -s stop)
  echo "nginx gestoppt"; exit 0
fi

mkdir -p "$WORK"
if [ ! -x "$NGX/nginx.exe" ]; then
  echo "Lade nginx $VERSION für Windows …"
  curl -fsSL "https://nginx.org/download/nginx-$VERSION.zip" -o "$WORK/nginx.zip"
  unzip -q -o "$WORK/nginx.zip" -d "$WORK"
fi

mkdir -p "$PREFIX/conf" "$PREFIX/logs" "$PREFIX/temp"
cp "$NGX/conf/mime.types" "$PREFIX/conf/"
cp "$REPO/deploy/nginx/headers.inc" "$PREFIX/conf/"

# Container-Pfade auf lokale Pfade umbiegen; Hostnamen auf localhost (www → www.localhost)
sed -e "s#/etc/nginx/conf.d/headers.inc#$PREFIX/conf/headers.inc#g" \
    -e "s#/usr/share/nginx/html#$REPO/site#g" \
    -e "s#server_name www.lalbeauty.ch;#server_name www.localhost;#" \
    -e "s#server_name lalbeauty.ch;#server_name localhost;#" \
    "$REPO/deploy/nginx/default.conf" > "$PREFIX/conf/default.conf"

cat > "$PREFIX/conf/nginx.conf" <<EOF
worker_processes 1;
events { worker_connections 64; }
http {
    include mime.types;
    default_type application/octet-stream;
    sendfile on;
    include $PREFIX/conf/default.conf;
}
EOF

cd "$NGX"
./nginx.exe -p "$PREFIX/" -c conf/nginx.conf -t
# Ausgabe lösen, sonst hält nginx eine Pipe (z. B. «| tail») offen
./nginx.exe -p "$PREFIX/" -c conf/nginx.conf >/dev/null 2>&1 &
sleep 1
echo "läuft: http://localhost:8080"
echo "www-Test: curl -I -H 'Host: www.localhost' http://localhost:8080/"
echo "stoppen:  $0 \"$WORK\" stop"

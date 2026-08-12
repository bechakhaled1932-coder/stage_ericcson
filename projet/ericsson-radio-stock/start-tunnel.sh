#!/bin/bash
# start-tunnel.sh


pkill cloudflared 2>/dev/null
sleep 1
API_FILE="$HOME/Desktop/stage/projet/ericsson-radio-stock-mobile/services/api.js"
LOG_FILE="/tmp/cloudflared.log"

echo "Démarrage du tunnel Cloudflare..."

cloudflared tunnel --url http://localhost:8081 > "$LOG_FILE" 2>&1 &
CLOUDFLARED_PID=$!

echo "En attente de l'URL du tunnel (PID: $CLOUDFLARED_PID)..."

URL=""
for i in $(seq 1 30); do
  URL=$(grep -o 'https://[a-zA-Z0-9.-]*\.trycloudflare\.com' "$LOG_FILE" | head -n 1)
  if [ -n "$URL" ]; then
    break
  fi
  sleep 1
done

if [ -z "$URL" ]; then
  echo "Erreur: impossible de récupérer l'URL du tunnel."
  kill $CLOUDFLARED_PID
  exit 1
fi

echo "URL détectée: $URL"

sed -i "s|const TUNNEL_URL = '.*';|const TUNNEL_URL = '${URL}/api';|" "$API_FILE"

echo "api.js mis à jour: ${URL}/api"
echo "Tunnel actif (PID: $CLOUDFLARED_PID). Ctrl+C pour l'arrêter."

wait $CLOUDFLARED_PID
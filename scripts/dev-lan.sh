#!/usr/bin/env bash

set -euo pipefail

USE_HTTPS=0
case "${1:-}" in
  --https) USE_HTTPS=1 ;;
  '' ) ;;
  *) echo "unknown argument: $1 (expected --https or nothing)" >&2; exit 2 ;;
esac

PORT="${LAN_PORT:-3000}"
ENV_FILE="${ENV_FILE:-./env/local-real.env}"

detect_lan_ip() {
  if [[ -n "${LAN_IP:-}" ]]; then
    echo "${LAN_IP}"
    return
  fi
  if ip="$(ipconfig getifaddr en0 2>/dev/null)" && [[ -n "${ip}" ]]; then
    echo "${ip}"
    return
  fi
  if ip="$(ipconfig getifaddr en1 2>/dev/null)" && [[ -n "${ip}" ]]; then
    echo "${ip}"
    return
  fi
  if command -v hostname >/dev/null 2>&1; then
    if ip="$(hostname -I 2>/dev/null | awk '{print $1}')" && [[ -n "${ip}" ]]; then
      echo "${ip}"
      return
    fi
  fi
  echo ""
}

LAN_IP="$(detect_lan_ip)"
if [[ -z "${LAN_IP}" ]]; then
  echo "Could not auto-detect LAN IP. Re-run with LAN_IP=192.168.x.x pnpm run dev:lan" >&2
  exit 1
fi

CERT_DIR="certificates"
CERT_FILE="${CERT_DIR}/localhost.pem"
KEY_FILE="${CERT_DIR}/localhost-key.pem"
HOSTS_FILE="${CERT_DIR}/.hosts"

if [[ "${USE_HTTPS}" -eq 1 ]]; then
  if ! command -v mkcert >/dev/null 2>&1; then
    cat >&2 <<EOM
mkcert is not installed.

  brew install mkcert    # macOS
  # see https://github.com/FiloSottile/mkcert for other platforms

Then run once per machine:

  mkcert -install

After that, this script will mint a cert covering localhost + your
LAN IP and start the dev server over HTTPS.
EOM
    exit 1
  fi

  HOSTS="localhost 127.0.0.1 ::1 ${LAN_IP}"
  WANT_HASH="$(printf '%s' "${HOSTS}" | shasum -a 256 | awk '{print $1}')"

  mkdir -p "${CERT_DIR}"
  NEED_REGEN=1
  if [[ -f "${CERT_FILE}" && -f "${KEY_FILE}" && -f "${HOSTS_FILE}" ]]; then
    if [[ "$(cat "${HOSTS_FILE}")" == "${WANT_HASH}" ]]; then
      NEED_REGEN=0
    fi
  fi

  if [[ "${NEED_REGEN}" -eq 1 ]]; then
    echo ">> minting cert for: ${HOSTS}"
    # shellcheck disable=SC2086
    mkcert -cert-file "${CERT_FILE}" -key-file "${KEY_FILE}" ${HOSTS}
    printf '%s' "${WANT_HASH}" > "${HOSTS_FILE}"
  fi
fi

SCHEME="http"
if [[ "${USE_HTTPS}" -eq 1 ]]; then
  SCHEME="https"
fi

export PACT_AUTH_DEFAULT_RETURN_TO="${SCHEME}://${LAN_IP}:${PORT}/dashboard"

CURL_FLAGS=""
if [[ "${USE_HTTPS}" -eq 1 ]]; then
  CURL_FLAGS=" -k"
fi

cat <<EOM
────────────────────────────────────────────────────────────────────
  Open these on each device:

    On this machine     →  ${SCHEME}://localhost:${PORT}
    On phones / others  →  ${SCHEME}://${LAN_IP}:${PORT}

  Verify-email links will resolve to ${SCHEME}://${LAN_IP}:${PORT}/…
  regardless of which URL you registered from. (Override:
  PACT_AUTH_DEFAULT_RETURN_TO=… before the pnpm command.)

  Quick reachability check from another device:
    curl${CURL_FLAGS} ${SCHEME}://${LAN_IP}:${PORT}/api/health

  If the phone says "site can't be reached":
    1. Same Wi-Fi as the laptop?  (yes? continue)
    2. macOS firewall: System Settings → Network → Firewall. Either
       turn it off, or open it and allow incoming for 'node'.
    3. VPN on the laptop rewriting routes? Disconnect it.
EOM

if [[ "${USE_HTTPS}" -eq 1 ]]; then
  cat <<EOM

  If the phone says "not secure" / cert warning:
    Install the mkcert CA on the phone (mkcert -CAROOT → AirDrop).
EOM
else
  cat <<EOM

  Passkeys WILL NOT work over plain HTTP on a LAN IP - use
  pnpm run dev:https:lan for that.
EOM
fi
echo "────────────────────────────────────────────────────────────────────"

if [[ "${USE_HTTPS}" -eq 1 ]]; then
  exec env-cmd -f "${ENV_FILE}" next dev --turbopack \
    --experimental-https \
    --experimental-https-cert "${CERT_FILE}" \
    --experimental-https-key "${KEY_FILE}" \
    -H 0.0.0.0 \
    -p "${PORT}"
fi

exec env-cmd -f "${ENV_FILE}" next dev --turbopack \
  -H 0.0.0.0 \
  -p "${PORT}"

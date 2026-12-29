#!/bin/sh
# Upload key for Google Play. It is not the app signing key, which Google holds. See docs/android-signing.md.
set -eu

TFW_KEYSTORE="${TFW_KEYSTORE:-$HOME/.tapforwords/signing/upload-keystore.p12}"
TFW_KEY_ALIAS="${TFW_KEY_ALIAS:-upload}"
SERVICE=app.tapforwords.upload-key
KEYTOOL="${KEYTOOL:-/opt/homebrew/opt/openjdk@21/bin/keytool}"
CERTIFICATE="$(dirname "$TFW_KEYSTORE")/upload-certificate.pem"

fail() { echo "$1" >&2; exit 1; }

in_keychain() { security find-generic-password -s "$SERVICE" >/dev/null 2>&1; }

load() {
  if [ -z "${TFW_KEYSTORE_PASSWORD:-}" ]; then
    TFW_KEYSTORE_PASSWORD=$(security find-generic-password -s "$SERVICE" -w) || fail "No password in the Keychain (service $SERVICE)."
  fi
  # A PKCS12 store has one password for the store and the key.
  TFW_KEY_PASSWORD=$TFW_KEYSTORE_PASSWORD
  export TFW_KEYSTORE TFW_KEYSTORE_PASSWORD TFW_KEY_ALIAS TFW_KEY_PASSWORD
}

fingerprint() {
  [ -f "$TFW_KEYSTORE" ] || fail "No keystore at $TFW_KEYSTORE."
  load
  sha=$("$KEYTOOL" -list -v -keystore "$TFW_KEYSTORE" -alias "$TFW_KEY_ALIAS" -storepass:env TFW_KEYSTORE_PASSWORD | grep 'SHA256:') || fail "Could not read the certificate."
  echo "UPLOAD key certificate (not the app signing key):"
  echo "$sha"
}

create() {
  [ ! -e "$TFW_KEYSTORE" ] || fail "$TFW_KEYSTORE already exists. It is never overwritten."
  if [ -z "${TFW_KEYSTORE_PASSWORD:-}" ] && ! in_keychain; then
    echo "Create a password of at least 20 characters in your password manager, then paste it twice."
    security add-generic-password -a "$USER" -s "$SERVICE" -l "Tap for Words Android upload key" -w
  fi
  load
  if [ "${#TFW_KEYSTORE_PASSWORD}" -lt 20 ]; then
    fail "The password is shorter than 20 characters. Remove it with: security delete-generic-password -s $SERVICE"
  fi
  umask 077
  mkdir -p "$(dirname "$TFW_KEYSTORE")"
  "$KEYTOOL" -genkeypair -storetype PKCS12 -keystore "$TFW_KEYSTORE" -alias "$TFW_KEY_ALIAS" -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Tap for Words upload key" -storepass:env TFW_KEYSTORE_PASSWORD
  "$KEYTOOL" -exportcert -rfc -keystore "$TFW_KEYSTORE" -alias "$TFW_KEY_ALIAS" -storepass:env TFW_KEYSTORE_PASSWORD -file "$CERTIFICATE"
  echo "Keystore: $TFW_KEYSTORE"
  echo "Public certificate: $CERTIFICATE"
  fingerprint
  echo "Now back up the keystore file and the password as described in docs/android-signing.md."
}

case "${1:-}" in
  create) create ;;
  fingerprint) fingerprint ;;
  run) shift; [ $# -gt 0 ] || fail "Nothing to run."; [ -f "$TFW_KEYSTORE" ] || fail "No keystore at $TFW_KEYSTORE."; load; exec "$@" ;;
  *) fail "Usage: scripts/android-signing.sh create | fingerprint | run <command...>" ;;
esac

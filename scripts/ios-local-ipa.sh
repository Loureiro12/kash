#!/usr/bin/env bash
# Gera o .ipa de produção do iPhone no próprio Mac, sem o EAS (ex.: cota de builds esgotada).
#
# Uso:  scripts/ios-local-ipa.sh <número do build>      ex.: scripts/ios-local-ipa.sh 21
#
# Precisa de: Xcode com a conta Apple do time G58V8BP6VH em Xcode › Settings › Accounts,
# apps/mobile/.env.prod (Supabase de produção) e os arquivos do Firebase em apps/mobile.
# No fim, envie o .ipa pelo app Transporter (Mac App Store) para o App Store Connect.
set -euo pipefail

# CocoaPods do Homebrew primeiro: um `pod` antigo instalado como gem (de outra versão do Ruby)
# pode estar antes no PATH e quebrado depois de uma atualização do Ruby
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

build="${1:-}"
if [[ ! "$build" =~ ^[0-9]+$ ]]; then
  echo "Informe o número do build (maior que o último enviado à Apple): scripts/ios-local-ipa.sh 21" >&2
  exit 1
fi

root="$(cd "$(dirname "$0")/.." && pwd)"
app="$root/apps/mobile"
cd "$app"

[[ -f .env.prod ]] || { echo "Falta apps/mobile/.env.prod (Supabase de produção)." >&2; exit 1; }
for f in GoogleService-Info.plist google-services.json; do
  [[ -f "$f" ]] || { echo "Falta apps/mobile/$f (Firebase)." >&2; exit 1; }
done
command -v xcodebuild >/dev/null || { echo "Xcode não encontrado." >&2; exit 1; }
pod --version >/dev/null 2>&1 || { echo "CocoaPods não funciona. Instale com: brew install cocoapods" >&2; exit 1; }

version="$(node -p "require('./app.json').expo.version")"
out="$HOME/Downloads/kash-ios-$version-$build"
archive="$out/Kash.xcarchive"
mkdir -p "$out"
echo "▶ Kash $version ($build) → $out"

# 1. variáveis de PRODUÇÃO (o .env aponta para o Supabase local): exportadas, valem para o bundle JS
set -a
# shellcheck disable=SC1091
source .env.prod
set +a
export EXPO_PUBLIC_LOG_REQUESTS=0
export GOOGLE_SERVICES_PLIST="$app/GoogleService-Info.plist"
export GOOGLE_SERVICES_JSON="$app/google-services.json"
export NODE_ENV=production
[[ "$EXPO_PUBLIC_SUPABASE_URL" == https://*.supabase.co ]] || { echo "EXPO_PUBLIC_SUPABASE_URL do .env.prod não é de produção: $EXPO_PUBLIC_SUPABASE_URL" >&2; exit 1; }

# 2. projeto iOS do zero (pasta ios/ é gerada; nunca editada à mão)
echo "▶ prebuild"
npx expo prebuild -p ios --clean --no-install >"$out/prebuild.log" 2>&1 || { tail -20 "$out/prebuild.log"; exit 1; }
echo "▶ pod install"
(cd ios && pod install >"$out/pods.log" 2>&1) || { tail -20 "$out/pods.log"; echo "Log completo: $out/pods.log" >&2; exit 1; }
[[ -d ios/Kash.xcworkspace ]] || { echo "O pod install não gerou ios/Kash.xcworkspace. Veja $out/pods.log" >&2; exit 1; }

# 3. número do build igual no app e no widget (a Apple exige)
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $build" ios/Kash/Info.plist

# 4. arquivar (assinatura automática: o Xcode cria/atualiza os perfis, inclusive o App Group do widget)
echo "▶ archive (10–20 min)"
xcodebuild -workspace ios/Kash.xcworkspace -scheme Kash -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$archive" \
  -allowProvisioningUpdates CURRENT_PROJECT_VERSION="$build" \
  archive >"$out/archive.log" 2>&1 || { grep -E "error:|❌" "$out/archive.log" | head -20; echo "Log completo: $out/archive.log" >&2; exit 1; }

# 5. conferir que o app empacotado fala com a PRODUÇÃO (e não com o 127.0.0.1)
bundle="$archive/Products/Applications/Kash.app/main.jsbundle"
if grep -q "127.0.0.1:54321" "$bundle"; then
  echo "O bundle aponta para o Supabase LOCAL. Não envie este build." >&2
  exit 1
fi
grep -q "$EXPO_PUBLIC_SUPABASE_URL" "$bundle" || { echo "Não achei a URL de produção no bundle. Confira o .env.prod." >&2; exit 1; }
echo "✔ bundle aponta para $EXPO_PUBLIC_SUPABASE_URL"

# 6. exportar o .ipa para a App Store
cat >"$out/ExportOptions.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>export</string>
  <key>teamID</key><string>G58V8BP6VH</string>
  <key>signingStyle</key><string>automatic</string>
  <key>uploadSymbols</key><true/>
</dict>
</plist>
PLIST
echo "▶ export"
xcodebuild -exportArchive -archivePath "$archive" -exportPath "$out" \
  -exportOptionsPlist "$out/ExportOptions.plist" -allowProvisioningUpdates >"$out/export.log" 2>&1 \
  || { grep -E "error" "$out/export.log" | head -20; echo "Log completo: $out/export.log" >&2; exit 1; }

ipa="$(ls "$out"/*.ipa | head -1)"
echo
echo "✔ Pronto: $ipa"
echo "  Envie pelo app Transporter (arraste o .ipa e toque em Entregar)."
echo "  Lembrete: o próximo build pelo EAS precisa de número maior que $build:"
echo "  cd apps/mobile && eas build:version:set -p ios   (informe $((build + 1)) ou mais)"

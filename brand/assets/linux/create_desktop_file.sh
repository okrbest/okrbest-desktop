#!/bin/sh
set -e
WORKING_DIR=$(pwd)
THIS_PATH=$(readlink -f "$0")
cd "$(dirname "$THIS_PATH")"
FULL_PATH=$(pwd)
cd "$WORKING_DIR"

ESCAPED_PATH=$(printf '%s' "$FULL_PATH" | sed 's/\\/\\\\\\\\/g; s/["$`]/\\\\&/g')

cat <<EOS > com.okrbest.otalk.desktop.desktop
[Desktop Entry]
Name=O'talk
Comment=O'talk Desktop application for Linux
Exec="${ESCAPED_PATH}/com.okrbest.otalk.desktop" %U
Terminal=false
Type=Application
MimeType=x-scheme-handler/otalk;x-scheme-handler/mattermost;
Icon="${FULL_PATH}/app_icon.png"
Categories=Network;InstantMessaging;
StartupWMClass=com.okrbest.otalk.desktop
EOS
chmod +x com.okrbest.otalk.desktop.desktop

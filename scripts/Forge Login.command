#!/bin/zsh
cd "${0:A:h:h}" || exit 1
python3 scripts/forge-login.py
forge_login_exit=$?
read -r "?Press Return to close this window. "
exit "$forge_login_exit"

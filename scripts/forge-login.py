#!/usr/bin/env python3
"""Send a locally entered credential to Forge's supported stdin login."""
import getpass
from pathlib import Path
import subprocess
import warnings


def main():
    project = Path(__file__).resolve().parent.parent
    try:
        warnings.simplefilter("error", getpass.GetPassWarning)
        forge_token = getpass.getpass("Paste your Forge API token (hidden): ").strip()
    except (getpass.GetPassWarning, OSError):
        print("A secure token prompt is unavailable. Open Forge Login.command in Terminal.")
        return 1
    except (EOFError, KeyboardInterrupt):
        print("\nSign-in cancelled.")
        return 1
    if not forge_token:
        print("No token entered; nothing was sent.")
        return 1
    try:
        result = subprocess.run(
            ["npm", "run", "forge", "--", "login", "--email",
             "hossain6944@gmail.com", "--read-token", "--non-interactive"],
            cwd=project,
            input=forge_token + "\n",
            text=True,
            check=False,
        )
    except OSError:
        print("Could not start npm. Check that Node.js and the project dependencies are installed.")
        return 1
    finally:
        forge_token = None
    if result.returncode == 0:
        print("\nForge sign-in complete. Return to Codex and reply: signed in")
    else:
        print("\nForge did not authenticate. Share only the error above, never the token.")
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())

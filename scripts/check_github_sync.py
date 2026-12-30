import argparse
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT_DIR / ".env"
MASTER_FILE = ROOT_DIR / "data" / "github-profile.json"
CONFIG_FILE = ROOT_DIR / "data" / "portfolio-config.json"
USERNAME = "asad-ali-sajjad"
SSL_CTX = ssl.create_default_context()


def parse_dotenv(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k:
            values[k] = v
    return values


def mask_token(token: str) -> str:
    if not token:
        return "<none>"
    if len(token) <= 12:
        return f"{token[:3]}... (len={len(token)})"
    return f"{token[:10]}...{token[-4:]} (len={len(token)})"


def http_get_json(url: str, token: str | None) -> tuple[int, dict, dict]:
    headers = {
        "User-Agent": f"{USERNAME}-portfolio-preflight",
        "Accept": "application/vnd.github+json",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15, context=SSL_CTX) as resp:
            hdrs = {k.lower(): v for k, v in resp.headers.items()}
            body = json.loads(resp.read().decode("utf-8"))
            return resp.status, hdrs, body
    except urllib.error.HTTPError as err:
        hdrs = {k.lower(): v for k, v in err.headers.items()} if err.headers else {}
        try:
            body = json.loads(err.read().decode("utf-8"))
        except Exception:
            body = {"message": str(err.reason)}
        return err.code, hdrs, body


def main() -> int:
    parser = argparse.ArgumentParser(description="Preflight diagnostic for sync_github.py")
    parser.add_argument("--user", default=USERNAME, help="GitHub username to verify")
    args = parser.parse_args()

    dotenv_vals = parse_dotenv(ENV_FILE)
    env_gh = os.environ.get("GITHUB_TOKEN", "").strip()
    env_gh_alt = os.environ.get("GH_TOKEN", "").strip()
    dotenv_gh = (dotenv_vals.get("GITHUB_TOKEN") or dotenv_vals.get("GH_TOKEN") or "").strip()

    if env_gh:
        active_token, active_source = env_gh, "env:GITHUB_TOKEN"
    elif env_gh_alt:
        active_token, active_source = env_gh_alt, "env:GH_TOKEN"
    elif dotenv_gh:
        active_token, active_source = dotenv_gh, ".env"
    else:
        active_token, active_source = "", "none"

    print("\n  GITHUB SYNC PREFLIGHT")
    print("  " + "═" * 64)
    print(f"  Repo root:        {ROOT_DIR}")
    print(f"  .env present:     {'yes' if ENV_FILE.is_file() else 'no'}")
    print(f"  Active auth:      {active_source}  ({mask_token(active_token)})")

    shadowed = False
    if dotenv_gh and (env_gh or env_gh_alt) and dotenv_gh != active_token:
        shadowed = True
        print("  WARN shadowing:   Shell env token differs from .env token (shell wins).")
    if env_gh and env_gh_alt and env_gh != env_gh_alt:
        shadowed = True
        print("  WARN conflict:    GITHUB_TOKEN and GH_TOKEN differ (GITHUB_TOKEN wins).")

    for label, path in [("Master JSON", MASTER_FILE), ("Config JSON", CONFIG_FILE)]:
        status = "OK" if path.is_file() else "MISSING"
        print(f"  {label:<16} {status}")

    failures = 0

    if not active_token:
        print("  FAIL token:       No token found in env or .env. Set GITHUB_TOKEN in .env.")
        failures += 1
    else:
        if active_token != active_token.strip() or any(c.isspace() for c in active_token):
            print("  WARN format:      Token contains whitespace/newlines.")
        if not (active_token.startswith("github_pat_") or active_token.startswith("ghp_") or active_token.startswith("gho_")):
            print("  WARN prefix:      Unexpected PAT prefix; verify you pasted the full token.")

        try:
            code, hdrs, body = http_get_json("https://api.github.com/user", active_token)
        except Exception as exc:
            print(f"  FAIL /user:       Network/TLS error: {exc}")
            failures += 1
            code, hdrs, body = 0, {}, {}

        if code == 200:
            login = body.get("login", "unknown")
            exp = hdrs.get("github-authentication-token-expiration", "n/a")
            rem = hdrs.get("x-ratelimit-remaining", "?")
            lim = hdrs.get("x-ratelimit-limit", "?")
            reset_ts = hdrs.get("x-ratelimit-reset")
            reset_str = ""
            if reset_ts and reset_ts.isdigit():
                reset_str = datetime.fromtimestamp(int(reset_ts), tz=timezone.utc).astimezone().strftime("%H:%M:%S")
            print(f"  OK /user:         Authenticated as @{login}")
            print(f"  Token expiry:     {exp}")
            print(f"  Rate quota:       {rem}/{lim}" + (f" (resets {reset_str})" if reset_str else ""))
        elif code in (401, 403):
            msg = body.get("message", "Unauthorized")
            print(f"  FAIL /user:       HTTP {code} ({msg}) — token expired, revoked, or lacks SSO/access.")
            failures += 1
        elif code:
            print(f"  FAIL /user:       HTTP {code} ({body.get('message', '')})")
            failures += 1

    try:
        u_code, _, u_body = http_get_json(f"https://api.github.com/users/{args.user}", active_token or None)
        if u_code == 200:
            print(f"  OK target user:   @{args.user} (public_repos={u_body.get('public_repos', '?')})")
        else:
            print(f"  FAIL target user: HTTP {u_code} for @{args.user}")
            failures += 1
    except Exception as exc:
        print(f"  FAIL target user: {exc}")
        failures += 1

    print("  " + "═" * 64)
    if failures:
        print("  RESULT: NOT READY — fix FAIL items above before running sync_github.py.\n")
        return 1
    if shadowed:
        print("  RESULT: READY WITH WARNINGS (env shadowing detected).\n")
        return 0
    print("  RESULT: READY — all checks passed.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
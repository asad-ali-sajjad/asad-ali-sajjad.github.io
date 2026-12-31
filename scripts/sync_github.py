import argparse
import json
import os
import socket
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parent.parent
USERNAME = "asad-ali-sajjad"
SCHEMA_VERSION = "2.2.0"

ENV_FILE = ROOT_DIR / ".env"
MASTER_FILE = ROOT_DIR / "data" / "github-profile.json"
CONFIG_FILE = ROOT_DIR / "data" / "portfolio-config.json"
INDIVIDUAL_DIR = ROOT_DIR / "data" / "individual-repos"
PORTFOLIO_JS_OUT = ROOT_DIR / "js" / "data" / "portfolio-data.js"

# Reuse a single SSL context so Windows certificate stores aren't reloaded per request
SHARED_SSL_CONTEXT = ssl.create_default_context()

# Fallback aliases used when bootstrapping portfolio-config.json
DEFAULT_REPO_ALIASES = {
    "cs-mcq-hub": "reviseloop",
}

DEFAULT_ROLES = [
    "Full-Stack Web Developer",
    "AI & Machine Learning Builder",
    "C++ & Database Engineer",
    "Open-Source Problem Solver",
]

LANG_COLORS = {
    "TypeScript": "#3178c6",
    "JavaScript": "#f1e05a",
    "Python": "#3572A5",
    "Jupyter Notebook": "#da5b0b",
    "HTML": "#e34c26",
    "HTML / JS": "#e34c26",
    "CSS": "#563d7c",
    "PHP": "#4F5D95",
    "C++": "#f34b7d",
    "TSQL": "#e38c00",
    "T-SQL": "#e38c00",
    "Java": "#b07219",
    "Markdown": "#083fa1",
}

DEFAULT_PORTFOLIO_PRESETS = {
    "mediai-care": {
        "featured": True,
        "order": 1,
        "badge": "Pinned",
        "category": "ai",
        "language": "TypeScript",
        "langColor": "#3178c6",
        "tags": ["Next.js", "PostgreSQL", "AI Screening", "RAG"],
    },
    "plant-disease-diagnostic-system": {
        "featured": True,
        "order": 2,
        "badge": "Pinned",
        "category": "ai",
        "language": "Jupyter Notebook",
        "langColor": "#da5b0b",
        "tags": ["PyTorch", "Streamlit", "Deep Learning", "Computer Vision"],
    },
    "reviseloop": {
        "featured": True,
        "order": 3,
        "badge": "Featured",
        "category": "web",
        "language": "HTML / JS",
        "langColor": "#e34c26",
        "tags": ["Computer Science", "Interactive Quiz", "Study Guide"],
    },
    "clinic-appointment-system": {
        "featured": True,
        "order": 4,
        "badge": "Pinned",
        "category": "web",
        "language": "PHP",
        "langColor": "#4F5D95",
        "tags": ["PHP", "MySQL", "Healthcare", "Booking"],
    },
    "bank-management-system": {
        "featured": True,
        "order": 5,
        "badge": "Pinned",
        "category": "systems",
        "language": "C++",
        "langColor": "#f34b7d",
        "tags": ["C++", "Data Structures", "CLI", "RBAC"],
    },
    "library-management-system-sql": {
        "featured": True,
        "order": 6,
        "badge": "Pinned",
        "category": "systems",
        "language": "TSQL",
        "langColor": "#e38c00",
        "tags": ["MS SQL Server", "T-SQL", "Triggers", "Stored Procedures"],
    },
    "glimpse": {
        "featured": True,
        "order": 7,
        "badge": "Full-Stack",
        "category": "web",
        "language": "JavaScript",
        "langColor": "#f1e05a",
        "tags": ["Next.js", "Supabase", "Social App"],
    },
    "business-nexus-frontend": {
        "featured": True,
        "order": 8,
        "badge": "Full-Stack",
        "category": "web",
        "language": "JavaScript",
        "langColor": "#f1e05a",
        "tags": ["Frontend", "Dashboards", "Real-Time Chat"],
    },
    "business-nexus-backend": {
        "featured": True,
        "order": 9,
        "badge": "Backend API",
        "category": "web",
        "language": "JavaScript",
        "langColor": "#f1e05a",
        "tags": ["Express.js", "MongoDB", "REST API"],
    },
}

# Lightweight session telemetry for GitHub API calls and rate-limit headers
API_METRICS = {
    "calls": 0,
    "retries": 0,
    "rate_limit_remaining": None,
    "rate_limit_limit": None,
    "token_expires_at": None,
}


class RateLimitError(Exception):
    def __init__(self, reset_time: str | None = None):
        self.reset_time = reset_time
        msg = "GitHub API rate limit exceeded"
        if reset_time:
            msg += f" (resets at {reset_time})"
        super().__init__(msg)


class AuthError(Exception):
    def __init__(self, status_code: int, message: str, token_source: str):
        self.status_code = status_code
        self.message = message
        self.token_source = token_source
        super().__init__(f"HTTP {status_code}: {message} (source: {token_source})")


def load_dotenv_tokens(env_path: Path) -> dict[str, str]:
    tokens: dict[str, str] = {}
    if not env_path.is_file():
        return tokens
    try:
        for line in env_path.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            key, val = stripped.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key in ("GITHUB_TOKEN", "GH_TOKEN") and val:
                tokens[key] = val
    except OSError:
        pass
    return tokens


def resolve_github_token() -> tuple[str, str, list[str]]:
    """
    Single-source-friendly token resolver:
    1. Prefer repo-root .env so local edits are immediate.
    2. Fall back to process env vars (GITHUB_TOKEN, GH_TOKEN).
    3. Fall back to GitHub CLI (`gh auth token`).
    Emits shadowing notes if shell env vars override a different .env token.
    """
    notes: list[str] = []
    dotenv_tokens = load_dotenv_tokens(ENV_FILE)
    dotenv_token = dotenv_tokens.get("GITHUB_TOKEN") or dotenv_tokens.get("GH_TOKEN") or ""
    dotenv_key = "GITHUB_TOKEN" if dotenv_tokens.get("GITHUB_TOKEN") else ("GH_TOKEN" if dotenv_tokens.get("GH_TOKEN") else "")

    env_github = os.environ.get("GITHUB_TOKEN", "").strip()
    env_gh = os.environ.get("GH_TOKEN", "").strip()
    env_token = env_github or env_gh
    env_key = "env:GITHUB_TOKEN" if env_github else ("env:GH_TOKEN" if env_gh else "")

    if dotenv_token:
        if env_token and env_token != dotenv_token:
            notes.append(f"{env_key} differs from .env ({dotenv_key}); using .env as single source of truth.")
        return dotenv_token, f".env ({dotenv_key})", notes

    if env_token:
        notes.append(f"Using {env_key} (no token found in .env).")
        return env_token, env_key, notes

    try:
        proc = subprocess.run(
            ["gh", "auth", "token"],
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
        token = proc.stdout.strip()
        if proc.returncode == 0 and token:
            return token, "gh CLI", notes
    except (OSError, subprocess.SubprocessError):
        pass

    return "", "unauthenticated", notes


def build_headers(token: str) -> dict:
    headers = {
        "User-Agent": f"{USERNAME}-portfolio-sync",
        "Accept": "application/vnd.github+json",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def format_reset_timestamp(reset_header: str | None) -> str | None:
    if not reset_header or not reset_header.isdigit():
        return None
    dt = datetime.fromtimestamp(int(reset_header), tz=timezone.utc).astimezone()
    return dt.strftime("%I:%M:%S %p")


def parse_api_error_message(err: urllib.error.HTTPError) -> str:
    try:
        raw = err.read().decode("utf-8", errors="replace")
        data = json.loads(raw)
        if isinstance(data, dict) and data.get("message"):
            return str(data["message"])
    except Exception:
        pass
    return str(err.reason or "Unauthorized")


def fetch_json(
    url: str,
    token: str,
    token_source: str,
    allow_not_found: bool = False,
    retries: int = 2,
):
    """Fetch JSON from GitHub API with explicit auth/rate-limit diagnostics and transient retries."""
    last_err = None
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, headers=build_headers(token))
        API_METRICS["calls"] += 1
        try:
            with urllib.request.urlopen(req, timeout=20, context=SHARED_SSL_CONTEXT) as response:
                rem = response.headers.get("X-RateLimit-Remaining")
                lim = response.headers.get("X-RateLimit-Limit")
                exp = response.headers.get("github-authentication-token-expiration")
                if rem and rem.isdigit():
                    API_METRICS["rate_limit_remaining"] = int(rem)
                if lim and lim.isdigit():
                    API_METRICS["rate_limit_limit"] = int(lim)
                if exp:
                    API_METRICS["token_expires_at"] = exp
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            headers = err.headers
            rem = headers.get("X-RateLimit-Remaining", "") if headers else ""
            if rem.isdigit():
                API_METRICS["rate_limit_remaining"] = int(rem)
            if allow_not_found and err.code == 404:
                return None

            message = parse_api_error_message(err)
            if err.code == 401:
                raise AuthError(401, message, token_source) from err
            if err.code in (403, 429):
                reset_header = headers.get("X-RateLimit-Reset") if headers else None
                if rem == "0" or "rate limit" in message.lower() or "rate limit" in str(err.reason).lower():
                    reset_str = format_reset_timestamp(reset_header)
                    raise RateLimitError(reset_str) from err
                if err.code == 403 and token:
                    raise AuthError(403, message, token_source) from err

            if err.code in (500, 502, 503, 504) and attempt < retries:
                last_err = err
                API_METRICS["retries"] += 1
                time.sleep(0.8 * (attempt + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError, ssl.SSLError) as err:
            last_err = err
            if attempt < retries:
                API_METRICS["retries"] += 1
                time.sleep(0.8 * (attempt + 1))
                continue
            raise last_err


def write_json_atomic(path: Path, payload: dict):
    """Write JSON atomically via a temporary file to prevent corruption on interruption."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp_path, path)


def format_file_size(path: Path) -> str:
    """Return human-readable KB/MB size for a file."""
    if not path.is_file():
        return "0 KB"
    size_bytes = path.stat().st_size
    if size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    return f"{size_bytes / (1024 * 1024):.2f} MB"


def infer_category(repo: dict) -> str:
    text = " ".join([
        repo.get("name", ""),
        repo.get("category", ""),
        repo.get("overview", {}).get("description", ""),
        " ".join(repo.get("github_metadata", {}).get("topics", [])),
    ]).lower()

    if any(k in text for k in ("ai", "computer-vision", "computer vision", "deep-learning", "deep learning", "pytorch", "ml")):
        return "ai"
    if any(k in text for k in ("cli", "database", "c++", "sql", "tsql", "systems", "data-structures")):
        return "systems"
    return "web"


def compute_lifecycle(created_iso: str | None, pushed_iso: str | None, is_fork: bool, is_archived: bool, is_template: bool) -> dict:
    now = datetime.now(timezone.utc)
    age_days = None
    days_since_push = None

    if created_iso:
        try:
            created_dt = datetime.fromisoformat(created_iso.replace("Z", "+00:00"))
            age_days = max(0, (now - created_dt).days)
        except ValueError:
            pass

    if pushed_iso:
        try:
            pushed_dt = datetime.fromisoformat(pushed_iso.replace("Z", "+00:00"))
            days_since_push = max(0, (now - pushed_dt).days)
        except ValueError:
            pass

    if is_archived:
        status = "archived"
    elif days_since_push is None:
        status = "unknown"
    elif days_since_push <= 45:
        status = "active"
    elif days_since_push <= 180:
        status = "maintained"
    else:
        status = "dormant"

    return {
        "is_fork": is_fork,
        "is_archived": is_archived,
        "is_template": is_template,
        "age_days": age_days,
        "days_since_push": days_since_push,
        "status": status,
    }


def format_language_breakdown(raw_bytes: dict | None) -> dict:
    if not raw_bytes or not isinstance(raw_bytes, dict):
        return {}
    total = sum(v for v in raw_bytes.values() if isinstance(v, (int, float)) and v > 0)
    if total <= 0:
        return {}
    breakdown = {}
    for lang, byte_count in sorted(raw_bytes.items(), key=lambda item: item[1], reverse=True):
        breakdown[lang] = {
            "bytes": int(byte_count),
            "pct": round((byte_count / total) * 100, 1),
        }
    return breakdown


def ensure_uniform_repo_schema(repo: dict) -> dict:
    """Guarantee every repo (including auto-discovered ones) shares the exact master schema."""
    name = repo["name"]
    primary_lang = repo.get("tech_stack", {}).get("primary_language") or "JavaScript"

    repo.setdefault("full_name", f"{USERNAME}/{name}")
    repo.setdefault("owner", USERNAME)
    repo.setdefault("visibility", "public")
    repo.setdefault("is_pinned", False)
    repo.setdefault("status", "wip")
    repo.setdefault("category", primary_lang)

    links = repo.setdefault("links", {})
    links.setdefault("repo_url", f"https://github.com/{USERNAME}/{name}")
    links.setdefault("live_demo_url", None)
    links.setdefault("docs_url", f"https://github.com/{USERNAME}/{name}#readme")
    links.setdefault("clone_url", f"https://github.com/{USERNAME}/{name}.git")
    links.setdefault("has_pages", False)

    overview = repo.setdefault("overview", {})
    overview.setdefault("tagline", "")
    overview.setdefault("description", "")
    overview.setdefault("problem_solved", "")
    overview.setdefault("target_users", "")

    tech = repo.setdefault("tech_stack", {})
    tech.setdefault("primary_language", primary_lang)
    tech.setdefault("languages", [primary_lang] if primary_lang else [])
    tech.setdefault("frameworks_and_libraries", [])
    tech.setdefault("databases_and_storage", [])
    tech.setdefault("apis_and_services", [])
    tech.setdefault("tools_and_deployment", ["Git"])
    tech.setdefault("language_breakdown", {})

    repo.setdefault("key_features", [])

    arch = repo.setdefault("architecture", {})
    arch.setdefault("pattern", "")
    arch.setdefault("folder_structure", [])
    arch.setdefault("entry_points", [])
    arch.setdefault("database_models_or_schema", [])

    setup = repo.setdefault("setup_and_usage", {})
    setup.setdefault("prerequisites", [])
    setup.setdefault("env_variables", [])
    setup.setdefault("install_commands", [f"git clone https://github.com/{USERNAME}/{name}.git"])
    setup.setdefault("run_commands", [])

    meta = repo.setdefault("github_metadata", {})
    meta.setdefault("default_branch", "main")
    meta.setdefault("topics", [])
    meta.setdefault("license", None)
    meta.setdefault("stars", 0)
    meta.setdefault("forks", 0)
    meta.setdefault("watchers", 0)
    meta.setdefault("open_issues", 0)
    meta.setdefault("size_kb", 0)
    meta.setdefault("aliases", [])
    meta.setdefault("full_name", f"{USERNAME}/{name}")
    meta.setdefault("latest_release", None)

    highlights = repo.setdefault("portfolio_highlights", {})
    highlights.setdefault("challenges_solved", [])
    highlights.setdefault("resume_bullets", [])

    if "portfolio" not in repo:
        if name in DEFAULT_PORTFOLIO_PRESETS:
            repo["portfolio"] = DEFAULT_PORTFOLIO_PRESETS[name].copy()
        else:
            repo["portfolio"] = {
                "featured": False,
                "order": 99,
                "badge": "Pinned" if repo.get("is_pinned") else "Project",
                "category": infer_category(repo),
                "language": primary_lang,
                "langColor": LANG_COLORS.get(primary_lang, "#38bdf8"),
                "tags": tech.get("frameworks_and_libraries", [])[:4],
            }

    return repo


def reorder_repo_keys(repo: dict) -> dict:
    """Place identity & portfolio controls at the very top of each repo object for easy reading."""
    priority_keys = [
        "name",
        "status",
        "is_pinned",
        "portfolio",
        "full_name",
        "owner",
        "visibility",
        "category",
        "links",
        "overview",
        "tech_stack",
        "key_features",
        "architecture",
        "setup_and_usage",
        "github_metadata",
        "portfolio_highlights",
        "lifecycle",
    ]
    ordered = {}
    for k in priority_keys:
        if k in repo:
            ordered[k] = repo[k]
    for k, v in repo.items():
        if k not in ordered:
            ordered[k] = v
    return ordered


def make_repo_config_entry(repo: dict) -> dict:
    """Extract compact control fields for a single repository (featured & order live in featured_order)."""
    p = repo.get("portfolio", {})
    primary_lang = repo.get("tech_stack", {}).get("primary_language") or "JavaScript"
    return {
        "status": repo.get("status", "wip"),
        "is_pinned": bool(repo.get("is_pinned", False)),
        "badge": p.get("badge") or ("Pinned" if repo.get("is_pinned") else "Project"),
        "category": p.get("category") or infer_category(repo),
        "language": p.get("language") or primary_lang,
        "tags": p.get("tags", []),
        "live_demo_url": repo.get("links", {}).get("live_demo_url"),
    }


def load_or_bootstrap_config(profile_data: dict) -> tuple[dict, bool]:
    """Load portfolio-config.json or bootstrap it from existing github-profile.json."""
    if CONFIG_FILE.is_file():
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            cfg = json.load(f)
        cfg.setdefault("summary", {})
        cfg.setdefault("profile", {})
        cfg["profile"].setdefault("email", profile_data.get("profile", {}).get("links", {}).get("email", "imasad789@gmail.com"))
        cfg["profile"].setdefault("roles", profile_data.get("profile", {}).get("roles", DEFAULT_ROLES))
        cfg.setdefault("aliases", DEFAULT_REPO_ALIASES.copy())
        cfg.setdefault("featured_order", [])
        cfg.setdefault("repositories", {})

        if not cfg["featured_order"]:
            migrated = []
            for slug, entry in cfg["repositories"].items():
                if isinstance(entry, dict) and entry.get("featured") is True:
                    ord_val = entry.get("order") if isinstance(entry.get("order"), int) else 999
                    migrated.append((ord_val, slug))
            migrated.sort(key=lambda item: (item[0], item[1]))
            cfg["featured_order"] = [slug for _, slug in migrated]

        for entry in cfg["repositories"].values():
            if isinstance(entry, dict):
                entry.pop("featured", None)
                entry.pop("order", None)

        return cfg, False

    repos = profile_data.get("repositories", [])
    featured = [r for r in repos if r.get("portfolio", {}).get("featured") is True]
    featured.sort(key=lambda r: r.get("portfolio", {}).get("order", 999))
    featured_order = [r["name"] for r in featured]

    featured_rank = {slug: idx for idx, slug in enumerate(featured_order)}
    sorted_repos = sorted(
        repos,
        key=lambda r: (0, featured_rank[r["name"]]) if r["name"] in featured_rank else (1, r["name"]),
    )

    repo_controls = {}
    for r in sorted_repos:
        ensure_uniform_repo_schema(r)
        repo_controls[r["name"]] = make_repo_config_entry(r)

    profile = profile_data.get("profile", {})
    cfg = {
        "_comment": "Single source of truth for portfolio curation. Reorder `featured_order` or edit repository controls here, then run `python scripts/sync_github.py --offline`.",
        "summary": {},
        "featured_order": featured_order,
        "profile": {
            "email": profile.get("links", {}).get("email", "imasad789@gmail.com"),
            "roles": profile.get("roles", DEFAULT_ROLES),
        },
        "aliases": DEFAULT_REPO_ALIASES.copy(),
        "repositories": repo_controls,
    }
    return cfg, True


def apply_config_to_repo(
    repo: dict,
    cfg: dict,
    featured_rank: dict[str, int],
    *,
    live_synced: bool = False,
    deep_mode: bool = False,
    url_updates: list[str] | None = None,
):
    """
    Apply portfolio-config.json settings onto a repository record, and keep
    config's live_demo_url aligned with the reconciled master repo record.
    """
    name = repo["name"]
    repo_cfg = cfg["repositories"].get(name)
    if repo_cfg is None:
        repo_cfg = make_repo_config_entry(repo)
        cfg["repositories"][name] = repo_cfg

    if "status" in repo_cfg and repo_cfg["status"]:
        repo["status"] = repo_cfg["status"]

    if "is_pinned" in repo_cfg:
        repo["is_pinned"] = bool(repo_cfg["is_pinned"])

    links = repo.setdefault("links", {})
    master_url = links.get("live_demo_url") or None
    cfg_url = repo_cfg.get("live_demo_url") or None

    if live_synced:
        # GitHub-synced master URL takes precedence over stale config URLs
        if master_url != cfg_url:
            repo_cfg["live_demo_url"] = master_url
            if url_updates is not None:
                url_updates.append(f"{name}: {cfg_url or 'none'} -> {master_url or 'none'}")
    else:
        # Offline / fallback: honor explicit non-empty config URL if present;
        # if config explicitly cleared it in deep_mode, reflect that too.
        if cfg_url is not None:
            links["live_demo_url"] = cfg_url
        elif deep_mode and "live_demo_url" in repo_cfg and repo_cfg["live_demo_url"] is None:
            links["live_demo_url"] = None
        else:
            repo_cfg["live_demo_url"] = master_url

    p = repo.setdefault("portfolio", {})
    is_featured = name in featured_rank
    p["featured"] = is_featured
    p["order"] = featured_rank[name] + 1 if is_featured else 99

    if repo.get("is_pinned"):
        p["badge"] = "Pinned"
    elif repo_cfg.get("badge"):
        p["badge"] = repo_cfg["badge"]

    if repo_cfg.get("category"):
        p["category"] = repo_cfg["category"]

    display_lang = repo_cfg.get("language") or repo.get("tech_stack", {}).get("primary_language") or "JavaScript"
    p["language"] = display_lang
    p["langColor"] = LANG_COLORS.get(display_lang, p.get("langColor", "#38bdf8"))

    if "tags" in repo_cfg and isinstance(repo_cfg["tags"], list):
        p["tags"] = repo_cfg["tags"]


def build_new_repo_record(live: dict) -> dict:
    name = live["name"]
    primary_lang = live.get("language") or "JavaScript"
    license_info = live.get("license") or {}
    license_spdx = license_info.get("spdx_id") if license_info.get("spdx_id") not in (None, "NOASSERTION") else None

    record = {
        "name": name,
        "full_name": live.get("full_name") or f"{USERNAME}/{name}",
        "owner": USERNAME,
        "visibility": "private" if live.get("private") else "public",
        "is_pinned": False,
        "status": "wip",
        "category": primary_lang,
        "links": {
            "repo_url": live.get("html_url") or f"https://github.com/{USERNAME}/{name}",
            "live_demo_url": (live.get("homepage") or "").strip() or None,
            "docs_url": f"https://github.com/{USERNAME}/{name}#readme",
            "clone_url": live.get("clone_url") or f"https://github.com/{USERNAME}/{name}.git",
            "has_pages": bool(live.get("has_pages", False)),
        },
        "overview": {
            "tagline": "",
            "description": live.get("description") or "",
            "problem_solved": "",
            "target_users": "",
        },
        "tech_stack": {
            "primary_language": primary_lang,
            "languages": [primary_lang],
            "frameworks_and_libraries": live.get("topics", [])[:6],
            "databases_and_storage": [],
            "apis_and_services": [],
            "tools_and_deployment": ["Git"],
            "language_breakdown": {},
        },
        "github_metadata": {
            "github_id": live.get("id"),
            "node_id": live.get("node_id"),
            "full_name": live.get("full_name") or f"{USERNAME}/{name}",
            "aliases": [],
            "default_branch": live.get("default_branch", "main"),
            "topics": live.get("topics", []),
            "stars": live.get("stargazers_count", 0),
            "forks": live.get("forks_count", 0),
            "watchers": live.get("watchers_count", 0),
            "open_issues": live.get("open_issues_count", 0),
            "size_kb": live.get("size", 0),
            "license": license_spdx,
            "latest_release": None,
            "created_at": (live.get("created_at") or "")[:10] or None,
            "last_updated": (live.get("pushed_at") or "")[:10] or None,
        },
        "lifecycle": compute_lifecycle(
            live.get("created_at"),
            live.get("pushed_at"),
            bool(live.get("fork", False)),
            bool(live.get("archived", False)),
            bool(live.get("is_template", False)),
        ),
    }

    return ensure_uniform_repo_schema(record)


def build_tech_summary(repos: list[dict]) -> dict:
    lang_bytes_totals = {}
    lang_repo_counts = {}
    category_counts = {"ai": 0, "web": 0, "systems": 0}

    for repo in repos:
        p_cat = (repo.get("portfolio", {}).get("category") or infer_category(repo)).lower()
        if p_cat in category_counts:
            category_counts[p_cat] += 1

        breakdown = repo.get("tech_stack", {}).get("language_breakdown") or {}
        if breakdown:
            for lang, stats in breakdown.items():
                lang_bytes_totals[lang] = lang_bytes_totals.get(lang, 0) + stats.get("bytes", 0)
        else:
            primary = repo.get("tech_stack", {}).get("primary_language")
            if primary:
                lang_repo_counts[primary] = lang_repo_counts.get(primary, 0) + 1

    languages = []
    if lang_bytes_totals:
        grand_total = sum(lang_bytes_totals.values())
        for lang, b_count in sorted(lang_bytes_totals.items(), key=lambda x: x[1], reverse=True):
            languages.append({
                "name": lang,
                "color": LANG_COLORS.get(lang, "#38bdf8"),
                "bytes": b_count,
                "pct": round((b_count / grand_total) * 100, 1) if grand_total else 0,
            })
    else:
        total_repos = sum(lang_repo_counts.values())
        for lang, r_count in sorted(lang_repo_counts.items(), key=lambda x: x[1], reverse=True):
            languages.append({
                "name": lang,
                "color": LANG_COLORS.get(lang, "#38bdf8"),
                "repoCount": r_count,
                "pct": round((r_count / total_repos) * 100, 1) if total_repos else 0,
            })

    return {
        "byCategory": category_counts,
        "byLanguage": languages,
    }


def generate_portfolio_js(profile_data: dict, out_path: Path):
    profile = profile_data.get("profile", {})
    links = profile.get("links", {})
    stats = profile.get("stats", {})
    email = links.get("email", "imasad789@gmail.com")
    roles = profile.get("roles", DEFAULT_ROLES)

    repos = profile_data.get("repositories", [])
    featured_repos = [
        r for r in repos
        if r.get("portfolio", {}).get("featured") is True
    ]
    featured_repos.sort(key=lambda r: r.get("portfolio", {}).get("order", 999))

    total_stars = sum(r.get("github_metadata", {}).get("stars", 0) for r in repos)
    total_forks = sum(r.get("github_metadata", {}).get("forks", 0) for r in repos)
    active_count = sum(1 for r in repos if r.get("lifecycle", {}).get("status") == "active")

    profile_meta = {
        "schemaVersion": SCHEMA_VERSION,
        "username": USERNAME,
        "bio": profile.get("bio", ""),
        "location": profile.get("location", ""),
        "followers": stats.get("followers", 0),
        "publicRepos": stats.get("public_repos", len(repos)),
        "trackedRepos": len(repos),
        "featuredCount": len(featured_repos),
        "activeRepos": active_count,
        "totalStars": total_stars,
        "totalForks": total_forks,
        "lastSynced": profile_data.get("last_synced", datetime.now().strftime("%Y-%m-%d")),
    }

    tech_summary = build_tech_summary(repos)

    def serialize_project(repo: dict) -> dict:
        p = repo.get("portfolio", {})
        meta = repo.get("github_metadata", {})
        overview = repo.get("overview", {})
        lifecycle = repo.get("lifecycle", {})
        tech = repo.get("tech_stack", {})
        p_highlights = repo.get("portfolio_highlights", {})
        primary_lang = p.get("language") or tech.get("primary_language", "JavaScript")
        lang_color = p.get("langColor") or LANG_COLORS.get(primary_lang, "#38bdf8")
        badge = "Pinned" if repo.get("is_pinned") else p.get("badge", "Featured")

        return {
            "id": meta.get("github_id"),
            "slug": repo["name"],
            "title": repo["name"],
            "aliases": meta.get("aliases", []),
            "badge": badge,
            "projectStatus": repo.get("status", "completed"),
            "category": (p.get("category") or infer_category(repo)).lower(),
            "language": primary_lang,
            "langColor": lang_color,
            "languageBreakdown": tech.get("language_breakdown", {}),
            "tagline": overview.get("tagline", ""),
            "description": p.get("description") or overview.get("description", ""),
            "problemSolved": overview.get("problem_solved", ""),
            "keyFeatures": repo.get("key_features", []),
            "challengesSolved": p_highlights.get("challenges_solved", []),
            "resumeBullets": p_highlights.get("resume_bullets", []),
            "tags": p.get("tags", []),
            "repoUrl": repo.get("links", {}).get("repo_url"),
            "demoUrl": repo.get("links", {}).get("live_demo_url"),
            "stars": meta.get("stars", 0),
            "forks": meta.get("forks", 0),
            "license": meta.get("license"),
            "latestRelease": meta.get("latest_release"),
            "createdAt": meta.get("created_at"),
            "updatedAt": meta.get("last_updated"),
            "activityStatus": lifecycle.get("status", "maintained"),
        }

    project_entries = [serialize_project(r) for r in featured_repos]

    all_repos_index = [
        {
            "slug": r["name"],
            "featured": bool(r.get("portfolio", {}).get("featured")),
            "projectStatus": r.get("status", "wip"),
            "category": (r.get("portfolio", {}).get("category") or infer_category(r)).lower(),
            "language": r.get("tech_stack", {}).get("primary_language"),
            "tagline": r.get("overview", {}).get("tagline", ""),
            "description": r.get("overview", {}).get("description", ""),
            "stars": r.get("github_metadata", {}).get("stars", 0),
            "updatedAt": r.get("github_metadata", {}).get("last_updated"),
            "activityStatus": r.get("lifecycle", {}).get("status", "maintained"),
            "repoUrl": r.get("links", {}).get("repo_url"),
            "demoUrl": r.get("links", {}).get("live_demo_url"),
        }
        for r in sorted(
            repos,
            key=lambda x: x.get("github_metadata", {}).get("last_updated") or "",
            reverse=True,
        )
    ]

    lines = [
        "// AUTO-GENERATED BY sync_github.py FROM github-profile.json & portfolio-config.json — DO NOT EDIT MANUALLY",
        f"export const CONTACT_EMAIL = {json.dumps(email)};",
        "",
        f"export const PROFILE_META = {json.dumps(profile_meta, indent=2, ensure_ascii=False)};",
        "",
        f"export const TECH_SUMMARY = {json.dumps(tech_summary, indent=2, ensure_ascii=False)};",
        "",
        f"export const ROLES = {json.dumps(roles, indent=2)};",
        "",
        f"export const PROJECTS = {json.dumps(project_entries, indent=2, ensure_ascii=False)};",
        "",
        f"export const ALL_REPOS = {json.dumps(all_repos_index, indent=2, ensure_ascii=False)};",
        "",
    ]

    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = out_path.with_suffix(out_path.suffix + ".tmp")
    tmp_out.write_text("\n".join(lines), encoding="utf-8")
    os.replace(tmp_out, out_path)


def format_delta(val: int) -> str:
    if val > 0:
        return f"+{val}"
    if val < 0:
        return str(val)
    return "0"


def build_quota_bar(remaining: int | None, limit: int | None, width: int = 12) -> str:
    if remaining is None or not limit or limit <= 0:
        return ""
    ratio = max(0.0, min(1.0, remaining / limit))
    filled = round(ratio * width)
    bar = "█" * filled + "░" * (width - filled)
    return f"[{bar}] {remaining}/{limit}"


def print_repo_table(repos: list[dict], use_color: bool):
    BOLD    = "\033[1m"  if use_color else ""
    DIM     = "\033[2m"  if use_color else ""
    GREEN   = "\033[92m" if use_color else ""
    YELLOW  = "\033[93m" if use_color else ""
    CYAN    = "\033[96m" if use_color else ""
    MAGENTA = "\033[95m" if use_color else ""
    RESET   = "\033[0m"  if use_color else ""

    print(f"  {BOLD}All Tracked Repositories ({len(repos)} total){RESET}")
    print(f"  {DIM}{'─' * 76}{RESET}")
    print(f"  {DIM}{'#':<4} {'Repository':<33} {'Status':<11} {'Badge':<13} {'Cat':<7} {'★':>3}{RESET}")
    print(f"  {DIM}{'─' * 76}{RESET}")

    for r in repos:
        p = r.get("portfolio", {})
        is_feat = p.get("featured") is True
        order_str = f"{p.get('order', 99):02d}" if is_feat else "--"
        status = r.get("status", "wip")
        status_col = GREEN if status == "completed" else YELLOW
        badge = "Pinned" if r.get("is_pinned") else p.get("badge", "Project")
        cat = (p.get("category") or "web").lower()
        stars = r.get("github_metadata", {}).get("stars", 0)

        name_txt = r["name"][:31] + ".." if len(r["name"]) > 33 else r["name"]
        name_styled = f"{CYAN}{name_txt}{RESET}" if is_feat else f"{DIM}{name_txt}{RESET}"
        pad = 33 + (len(CYAN) + len(RESET) if is_feat else len(DIM) + len(RESET))

        cat_styled = f"{MAGENTA}{cat:<7}{RESET}" if cat == "ai" else f"{cat:<7}"
        print(f"  {order_str:<4} {name_styled:<{pad}} {status_col}{status:<11}{RESET} {badge:<13} {cat_styled} {stars:>3}")

    print(f"  {DIM}{'─' * 76}{RESET}")


def apply_cli_mutation(cfg: dict, args) -> list[str]:
    """Apply --set <repo> CLI flags directly into portfolio-config.json."""
    target = args.set_repo
    if not target:
        return []

    target = cfg.get("aliases", {}).get(target, target)
    repo_cfg = cfg["repositories"].setdefault(
        target,
        {
            "status": "wip",
            "is_pinned": False,
            "badge": "Project",
            "category": "web",
            "language": None,
            "tags": [],
            "live_demo_url": None,
        },
    )

    changes = []
    if args.status:
        repo_cfg["status"] = args.status
        changes.append(f"status={args.status}")
    if args.badge:
        repo_cfg["badge"] = args.badge
        changes.append(f"badge={args.badge}")
    if args.category:
        repo_cfg["category"] = args.category
        changes.append(f"category={args.category}")
    if args.pin is not None:
        repo_cfg["is_pinned"] = args.pin
        changes.append(f"is_pinned={args.pin}")

    featured_order: list[str] = cfg.setdefault("featured_order", [])
    if args.unfeature:
        if target in featured_order:
            featured_order.remove(target)
        changes.append("featured=False")
    elif args.order is not None:
        if target in featured_order:
            featured_order.remove(target)
        idx = max(0, min(args.order - 1, len(featured_order)))
        featured_order.insert(idx, target)
        changes.append(f"order=#{idx + 1}")
    elif args.feature:
        if target not in featured_order:
            featured_order.append(target)
            changes.append(f"order=#{len(featured_order)}")

    return changes


def main():
    start_perf = time.perf_counter()

    parser = argparse.ArgumentParser(description="Sync GitHub metadata and regenerate structured portfolio data")
    mode_group = parser.add_mutually_exclusive_group()
    mode_group.add_argument(
        "--offline",
        action="store_true",
        help="Skip GitHub API network requests and regenerate files from local config + github-profile.json",
    )
    mode_group.add_argument(
        "--standard",
        action="store_true",
        help="Default online sync (2 core API requests: user profile + repo list, updating GitHub fields & URLs)",
    )
    mode_group.add_argument(
        "--deep",
        action="store_true",
        help="Full online sync including per-repo language breakdowns, latest releases, and homepage URL clears",
    )
    parser.add_argument(
        "--strict-auth",
        action="store_true",
        help="Fail immediately (exit 1) on GitHub auth errors (401/403) instead of falling back to offline mode",
    )
    parser.add_argument(
        "--include-forks",
        action="store_true",
        help="Auto-discover forked repositories in addition to original repositories",
    )
    parser.add_argument(
        "--list",
        action="store_true",
        help="Print a full table of all tracked repositories (featured + non-featured)",
    )
    parser.add_argument(
        "--set",
        dest="set_repo",
        metavar="REPO",
        help="Update a repository in portfolio-config.json (combine with --order, --status, --badge, --category, --pin/--unpin, --feature/--unfeature)",
    )
    parser.add_argument("--order", type=int, help="Set 1-based featured display position for --set REPO")
    parser.add_argument("--status", type=str, help="Set project status (e.g. completed, wip) for --set REPO")
    parser.add_argument("--badge", type=str, help="Set badge label for --set REPO")
    parser.add_argument("--category", choices=["ai", "web", "systems"], help="Set portfolio category for --set REPO")
    parser.add_argument("--pin", dest="pin", action="store_true", default=None, help="Pin --set REPO")
    parser.add_argument("--unpin", dest="pin", action="store_false", help="Unpin --set REPO")
    parser.add_argument("--feature", action="store_true", help="Add --set REPO to featured_order")
    parser.add_argument("--unfeature", action="store_true", help="Remove --set REPO from featured_order")
    args = parser.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    use_color = sys.stdout.isatty() and not os.environ.get("NO_COLOR")
    BOLD   = "\033[1m"  if use_color else ""
    DIM    = "\033[2m"  if use_color else ""
    GREEN  = "\033[92m" if use_color else ""
    YELLOW = "\033[93m" if use_color else ""
    RED    = "\033[91m" if use_color else ""
    CYAN   = "\033[96m" if use_color else ""
    RESET  = "\033[0m"  if use_color else ""

    if not MASTER_FILE.is_file():
        print(f"{RED}✖ Master file not found:{RESET} {MASTER_FILE}")
        sys.exit(1)

    with open(MASTER_FILE, "r", encoding="utf-8") as f:
        profile_data = json.load(f)

    cfg, config_bootstrapped = load_or_bootstrap_config(profile_data)
    cli_changes = apply_cli_mutation(cfg, args)

    if (args.set_repo or args.list) and not (args.offline or args.standard or args.deep):
        args.offline = True

    repo_aliases: dict[str, str] = cfg.get("aliases", {})

    token_notes: list[str] = []
    if args.offline:
        token, token_source = "", "offline"
    else:
        token, token_source, token_notes = resolve_github_token()

    offline_mode = args.offline
    # Default online mode is --standard unless --deep is explicitly requested
    deep_mode = False if offline_mode else bool(args.deep)
    warnings: list[str] = []

    for note in token_notes:
        print(f"{DIM}  ℹ {note}{RESET}")

    profile_data["schema_version"] = SCHEMA_VERSION
    profile = profile_data.setdefault("profile", {})
    profile["roles"] = cfg.get("profile", {}).get("roles", DEFAULT_ROLES)
    if cfg.get("profile", {}).get("email"):
        profile.setdefault("links", {})["email"] = cfg["profile"]["email"]

    prev_stars_total = sum(
        r.get("github_metadata", {}).get("stars", 0)
        for r in profile_data.get("repositories", [])
    )
    prev_forks_total = sum(
        r.get("github_metadata", {}).get("forks", 0)
        for r in profile_data.get("repositories", [])
    )

    live_by_name = {}
    live_by_id = {}
    live_user = None
    auth_failed = False

    if not offline_mode:
        try:
            live_user = fetch_json(f"https://api.github.com/users/{USERNAME}", token, token_source)
            live_repos = fetch_json(
                f"https://api.github.com/users/{USERNAME}/repos?per_page=100",
                token,
                token_source,
            )
            live_by_name = {repo["name"]: repo for repo in live_repos}
            live_by_id = {repo["id"]: repo for repo in live_repos if "id" in repo}
        except AuthError as err:
            auth_failed = True
            warnings.append(str(err))
            print(f"{RED}✖ Auth error ({err.status_code}):{RESET} {err.message} [{token_source}]")
            print(f"{DIM}  Fix: Update GITHUB_TOKEN in .env (or check terminal env shadowing) and run `python scripts/check_github_sync.py`.{RESET}")
            if args.strict_auth:
                sys.exit(1)
            print(f"{YELLOW}⚠ Falling back to offline mode ({MASTER_FILE.name}).{RESET}")
            offline_mode = True
            deep_mode = False
        except RateLimitError as err:
            warnings.append(str(err))
            print(f"{YELLOW}⚠ {err}.{RESET} Falling back to offline mode ({MASTER_FILE.name}).")
            if not token:
                print(f"{DIM}  Tip: Add GITHUB_TOKEN=... to .env for 5,000 req/hr.{RESET}")
            offline_mode = True
            deep_mode = False
        except (urllib.error.URLError, TimeoutError, ssl.SSLError) as err:
            warnings.append(f"Network error: {err}")
            print(f"{YELLOW}⚠ Network error ({err}).{RESET} Falling back to offline mode.")
            offline_mode = True
            deep_mode = False

    matched_live_ids = set()
    live_synced_names = set()
    updated_count = 0
    renamed_repos = []
    added_repos = []
    pushed_repos = []
    unmatched_local = []
    url_updates = []

    for repo in profile_data.get("repositories", []):
        old_name = repo["name"]
        ensure_uniform_repo_schema(repo)
        meta = repo["github_metadata"]
        links = repo["links"]
        tech = repo["tech_stack"]
        prev_last_updated = meta.get("last_updated")

        live = None
        if not offline_mode:
            stored_id = meta.get("github_id")
            if stored_id and stored_id in live_by_id:
                live = live_by_id[stored_id]
            else:
                canonical_name = repo_aliases.get(old_name, old_name)
                live = live_by_name.get(canonical_name)

            if live:
                if "id" in live:
                    matched_live_ids.add(live["id"])
                if live["name"] != old_name:
                    if old_name not in meta["aliases"]:
                        meta["aliases"].append(old_name)
                    repo["name"] = live["name"]
                    repo["full_name"] = live.get("full_name") or f"{USERNAME}/{live['name']}"
                    renamed_repos.append(f"{old_name} -> {live['name']}")
            else:
                unmatched_local.append(old_name)
        elif old_name in repo_aliases:
            new_name = repo_aliases[old_name]
            if old_name not in meta["aliases"]:
                meta["aliases"].append(old_name)
            repo["name"] = new_name
            repo["full_name"] = f"{USERNAME}/{new_name}"
            renamed_repos.append(f"{old_name} -> {new_name}")

        name = repo["name"]

        if name != old_name:
            if old_name in cfg["repositories"] and name not in cfg["repositories"]:
                cfg["repositories"][name] = cfg["repositories"].pop(old_name)
            if old_name in cfg["featured_order"]:
                idx = cfg["featured_order"].index(old_name)
                cfg["featured_order"][idx] = name

        if live:
            live_synced_names.add(name)
            meta["github_id"] = live.get("id")
            meta["node_id"] = live.get("node_id")
            meta["full_name"] = live.get("full_name") or f"{USERNAME}/{name}"
            repo["full_name"] = meta["full_name"]
            repo["visibility"] = "private" if live.get("private") else "public"

            if live.get("html_url"):
                links["repo_url"] = live["html_url"]
            homepage = (live.get("homepage") or "").strip() or None
            if homepage is not None:
                links["live_demo_url"] = homepage
            elif deep_mode:
                links["live_demo_url"] = None
            if live.get("clone_url"):
                links["clone_url"] = live["clone_url"]
            links["has_pages"] = bool(live.get("has_pages", False))

            meta["default_branch"] = live.get("default_branch", meta.get("default_branch"))
            meta["topics"] = live.get("topics", meta.get("topics", []))
            meta["stars"] = live.get("stargazers_count", 0)
            meta["forks"] = live.get("forks_count", 0)
            meta["watchers"] = live.get("watchers_count", 0)
            meta["open_issues"] = live.get("open_issues_count", 0)
            meta["size_kb"] = live.get("size", 0)
            if live.get("created_at"):
                meta["created_at"] = live["created_at"][:10]
            if live.get("pushed_at"):
                new_pushed = live["pushed_at"][:10]
                if prev_last_updated and new_pushed != prev_last_updated:
                    pushed_repos.append(name)
                meta["last_updated"] = new_pushed

            license_info = live.get("license")
            if license_info and license_info.get("spdx_id") not in (None, "NOASSERTION"):
                meta["license"] = license_info["spdx_id"]

            repo["lifecycle"] = compute_lifecycle(
                live.get("created_at"),
                live.get("pushed_at"),
                bool(live.get("fork", False)),
                bool(live.get("archived", False)),
                bool(live.get("is_template", False)),
            )

            if deep_mode:
                try:
                    raw_langs = fetch_json(
                        f"https://api.github.com/repos/{USERNAME}/{name}/languages",
                        token,
                        token_source,
                        allow_not_found=True,
                    )
                    if raw_langs is not None:
                        tech["language_breakdown"] = format_language_breakdown(raw_langs)

                    latest_rel = fetch_json(
                        f"https://api.github.com/repos/{USERNAME}/{name}/releases/latest",
                        token,
                        token_source,
                        allow_not_found=True,
                    )
                    meta["latest_release"] = (
                        {
                            "tag": latest_rel.get("tag_name"),
                            "published_at": (latest_rel.get("published_at") or "")[:10] or None,
                            "url": latest_rel.get("html_url"),
                        }
                        if latest_rel
                        else None
                    )
                except (AuthError, RateLimitError, urllib.error.URLError, TimeoutError, ssl.SSLError) as err:
                    warnings.append(f"Deep enrichment paused at {name}: {err}")
                    print(f"{YELLOW}⚠ Deep enrichment paused ({err});{RESET} keeping core repo sync.")
                    deep_mode = False
                except urllib.error.HTTPError as err:
                    warnings.append(f"HTTP {err.code} enriching {name}")

            updated_count += 1
        elif name != old_name:
            links["repo_url"] = f"https://github.com/{USERNAME}/{name}"

    if not offline_mode and live_by_name:
        existing_names = {r["name"] for r in profile_data.get("repositories", [])}
        for live_name, live in sorted(live_by_name.items()):
            if live.get("id") in matched_live_ids or live_name in existing_names:
                continue
            if live.get("fork") and not args.include_forks:
                continue

            new_record = build_new_repo_record(live)
            if deep_mode:
                try:
                    raw_langs = fetch_json(
                        f"https://api.github.com/repos/{USERNAME}/{live_name}/languages",
                        token,
                        token_source,
                        allow_not_found=True,
                    )
                    if raw_langs is not None:
                        new_record["tech_stack"]["language_breakdown"] = format_language_breakdown(raw_langs)
                except (AuthError, RateLimitError, urllib.error.URLError, TimeoutError, ssl.SSLError):
                    deep_mode = False
                except urllib.error.HTTPError as err:
                    warnings.append(f"HTTP {err.code} enriching new repo {live_name}")

            profile_data["repositories"].append(new_record)
            live_synced_names.add(live_name)
            added_repos.append(live_name)

    seen_featured = set()
    clean_featured_order = []
    for slug in cfg.get("featured_order", []):
        if slug not in seen_featured:
            seen_featured.add(slug)
            clean_featured_order.append(slug)
    cfg["featured_order"] = clean_featured_order

    featured_rank = {slug: idx for idx, slug in enumerate(clean_featured_order)}
    normalized_repos = []
    for repo in profile_data.get("repositories", []):
        apply_config_to_repo(
            repo,
            cfg,
            featured_rank,
            live_synced=(not offline_mode and repo["name"] in live_synced_names),
            deep_mode=deep_mode,
            url_updates=url_updates,
        )
        normalized_repos.append(reorder_repo_keys(repo))

    normalized_repos.sort(
        key=lambda r: (
            0 if r.get("portfolio", {}).get("featured") else 1,
            r.get("portfolio", {}).get("order", 999),
            r["name"],
        )
    )
    profile_data["repositories"] = normalized_repos

    sorted_cfg_repos = {}
    for r in normalized_repos:
        slug = r["name"]
        if slug in cfg["repositories"]:
            sorted_cfg_repos[slug] = cfg["repositories"][slug]
    for slug, val in cfg["repositories"].items():
        if slug not in sorted_cfg_repos:
            sorted_cfg_repos[slug] = val
    cfg["repositories"] = sorted_cfg_repos

    now_local = datetime.now().astimezone()
    today_iso = now_local.strftime("%Y-%m-%d")
    time_str = now_local.strftime("%H:%M:%S")
    day_name = now_local.strftime("%A")
    timestamp_iso = now_local.isoformat(timespec="seconds")

    profile_data["last_synced"] = today_iso
    profile_data["last_synced_at"] = timestamp_iso
    stats = profile.setdefault("stats", {})

    if live_user:
        if live_user.get("bio") is not None:
            profile["bio"] = live_user["bio"]
        if live_user.get("location") is not None:
            profile["location"] = live_user["location"]
        if live_user.get("company") is not None:
            profile["company"] = live_user["company"]
        if isinstance(live_user.get("followers"), int):
            stats["followers"] = live_user["followers"]
        if isinstance(live_user.get("following"), int):
            stats["following"] = live_user["following"]
        if isinstance(live_user.get("public_repos"), int):
            stats["public_repos"] = live_user["public_repos"]

    all_repos = profile_data.get("repositories", [])
    featured_count = sum(1 for r in all_repos if r.get("portfolio", {}).get("featured"))
    completed_count = sum(1 for r in all_repos if r.get("status") == "completed")
    new_stars_total = sum(r.get("github_metadata", {}).get("stars", 0) for r in all_repos)
    new_forks_total = sum(r.get("github_metadata", {}).get("forks", 0) for r in all_repos)
    active_repos_count = sum(1 for r in all_repos if r.get("lifecycle", {}).get("status") == "active")
    maintained_count = sum(1 for r in all_repos if r.get("lifecycle", {}).get("status") == "maintained")
    dormant_count = sum(1 for r in all_repos if r.get("lifecycle", {}).get("status") == "dormant")

    cat_ai = sum(1 for r in all_repos if (r.get("portfolio", {}).get("category") or "").lower() == "ai")
    cat_web = sum(1 for r in all_repos if (r.get("portfolio", {}).get("category") or "").lower() == "web")
    cat_sys = sum(1 for r in all_repos if (r.get("portfolio", {}).get("category") or "").lower() == "systems")

    cfg["summary"] = {
        "last_updated": timestamp_iso,
        "total_repos": len(all_repos),
        "featured_count": featured_count,
        "completed_count": completed_count,
        "total_stars": new_stars_total,
        "total_forks": new_forks_total,
        "by_category": {
            "ai": cat_ai,
            "web": cat_web,
            "systems": cat_sys,
        },
        "by_activity": {
            "active": active_repos_count,
            "maintained": maintained_count,
            "dormant": dormant_count,
        },
    }

    ordered_cfg = {
        "_comment": cfg.get("_comment", ""),
        "summary": cfg["summary"],
        "featured_order": cfg["featured_order"],
        "profile": cfg["profile"],
        "aliases": cfg["aliases"],
        "repositories": cfg["repositories"],
    }
    write_json_atomic(CONFIG_FILE, ordered_cfg)

    stats["extracted_repositories_count"] = len(all_repos)
    stats["active_repositories_count"] = active_repos_count
    stats["total_stars"] = new_stars_total
    stats["total_forks"] = new_forks_total
    profile["repository_index"] = [r["name"] for r in all_repos]

    INDIVIDUAL_DIR.mkdir(parents=True, exist_ok=True)
    active_filenames = set()
    for repo in all_repos:
        filename = f"{repo['name']}.json"
        active_filenames.add(filename)
        write_json_atomic(INDIVIDUAL_DIR / filename, repo)

    removed_orphans = []
    for existing_file in INDIVIDUAL_DIR.glob("*.json"):
        if existing_file.name not in active_filenames:
            existing_file.unlink()
            removed_orphans.append(existing_file.stem)

    duration_sec = round(time.perf_counter() - start_perf, 2)
    run_status = "auth_fallback_offline" if auth_failed else ("offline" if offline_mode else ("partial" if warnings else "success"))
    trigger_env = "github_actions" if os.environ.get("GITHUB_ACTIONS") == "true" else "manual"
    sync_mode = "offline" if offline_mode else ("deep" if deep_mode else "standard")

    history = profile_data.setdefault("sync_history", [])
    history.insert(
        0,
        {
            "timestamp": timestamp_iso,
            "date": today_iso,
            "time": time_str,
            "day": day_name,
            "status": run_status,
            "mode": sync_mode,
            "auth": token_source,
            "token_expires_at": API_METRICS["token_expires_at"],
            "trigger": trigger_env,
            "host": socket.gethostname(),
            "duration_sec": duration_sec,
            "api_calls": API_METRICS["calls"],
            "api_retries": API_METRICS["retries"],
            "rate_limit_remaining": API_METRICS["rate_limit_remaining"],
            "tracked_repos": len(all_repos),
            "featured_repos": featured_count,
            "active_repos": active_repos_count,
            "total_stars": new_stars_total,
            "star_delta": new_stars_total - prev_stars_total,
            "total_forks": new_forks_total,
            "fork_delta": new_forks_total - prev_forks_total,
            "added": added_repos,
            "renamed": renamed_repos,
            "updated_repos": pushed_repos,
            "url_updates": url_updates,
            "removed_orphans": removed_orphans,
            "unmatched_local": unmatched_local,
            "warnings": warnings,
        },
    )
    del history[10:]

    write_json_atomic(MASTER_FILE, profile_data)
    generate_portfolio_js(profile_data, PORTFOLIO_JS_OUT)

    config_rel = CONFIG_FILE.relative_to(ROOT_DIR).as_posix()
    master_rel = MASTER_FILE.relative_to(ROOT_DIR).as_posix()
    exports_rel = INDIVIDUAL_DIR.relative_to(ROOT_DIR).as_posix()
    bundle_rel = PORTFOLIO_JS_OUT.relative_to(ROOT_DIR).as_posix()
    star_delta = new_stars_total - prev_stars_total
    fork_delta = new_forks_total - prev_forks_total

    status_pill = (
        f"{RED}[AUTH-OFFLINE]{RESET}"
        if auth_failed
        else (
            f"{YELLOW}[OFFLINE]{RESET}"
            if offline_mode
            else (f"{YELLOW}[PARTIAL]{RESET}" if warnings else f"{GREEN}[SYNCED]{RESET}")
        )
    )

    print(f"\n  {BOLD}PORTFOLIO SYNC{RESET} {status_pill}  {DIM}{day_name}, {today_iso} • {time_str} ({duration_sec}s){RESET}")
    print(f"  {DIM}{'═' * 76}{RESET}")

    if offline_mode:
        mode_detail = f"{YELLOW}Offline regeneration{RESET} {DIM}(no GitHub API requests; auth={token_source}){RESET}"
    else:
        quota_bar = build_quota_bar(API_METRICS["rate_limit_remaining"], API_METRICS["rate_limit_limit"])
        quota_txt = f"  {DIM}Quota:{RESET} {quota_bar}" if quota_bar else ""
        retry_txt = f", {API_METRICS['retries']} retries" if API_METRICS["retries"] else ""
        mode_detail = (
            f"{CYAN}{sync_mode.capitalize()}{RESET} • {BOLD}{updated_count}{RESET} live repos "
            f"{DIM}({token_source}, {API_METRICS['calls']} reqs{retry_txt}){RESET}{quota_txt}"
        )
    print(f"  {DIM}Pipeline:{RESET}   {mode_detail}")

    if config_bootstrapped:
        cfg_detail = f"{GREEN}Bootstrapped{RESET} → {CYAN}{config_rel}{RESET}"
    elif cli_changes:
        cfg_detail = f"{GREEN}Updated {args.set_repo}{RESET} ({', '.join(cli_changes)}) → {CYAN}{config_rel}{RESET}"
    else:
        cfg_detail = f"Applied {CYAN}{config_rel}{RESET} {DIM}({featured_count} featured){RESET}"
    print(f"  {DIM}Control:{RESET}    {cfg_detail}")

    print(
        f"  {DIM}Deltas:{RESET}     "
        f"{GREEN}+{len(added_repos)} added{RESET}  "
        f"{DIM}•{RESET}  {CYAN}{len(pushed_repos)} pushed{RESET}  "
        f"{DIM}•{RESET}  {YELLOW}{len(renamed_repos)} renamed{RESET}  "
        f"{DIM}•{RESET}  {len(removed_orphans)} cleaned  "
        f"{DIM}│{RESET}  ★ {format_delta(star_delta)}  "
        f"{DIM}•{RESET}  ⑂ {format_delta(fork_delta)}"
    )
    if added_repos:
        print(f"  {DIM}Added:{RESET}      {GREEN}{', '.join(added_repos)}{RESET}")
    if renamed_repos:
        print(f"  {DIM}Renamed:{RESET}    {YELLOW}{', '.join(renamed_repos)}{RESET}")
    if pushed_repos:
        print(f"  {DIM}Pushed:{RESET}     {CYAN}{', '.join(pushed_repos)}{RESET}")
    if url_updates:
        print(f"  {DIM}URLs:{RESET}       {CYAN}{', '.join(url_updates)}{RESET}")
    if unmatched_local:
        print(f"  {DIM}Unmatched:{RESET}  {YELLOW}{', '.join(unmatched_local)}{RESET} {DIM}(missing on GitHub){RESET}")
    if warnings:
        print(f"  {DIM}Warnings:{RESET}   {YELLOW}{len(warnings)} issue(s) recorded in sync_history{RESET}")

    total_indiv_bytes = sum(f.stat().st_size for f in INDIVIDUAL_DIR.glob("*.json"))
    indiv_size_str = f"{total_indiv_bytes / 1024:.1f} KB"
    print(f"  {DIM}{'─' * 76}{RESET}")
    print(f"  {BOLD}Artifacts{RESET}   {DIM}schema v{SCHEMA_VERSION}{RESET}")
    print(f"    ✅  {CYAN}{config_rel:<30}{RESET} {DIM}({format_file_size(CONFIG_FILE):>8})  ├─ Curation control & summary{RESET}")
    print(f"    ✅  {CYAN}{master_rel:<30}{RESET} {DIM}({format_file_size(MASTER_FILE):>8})  ├─ Master profile & audit log{RESET}")
    print(f"    ✅  {CYAN}{exports_rel + '/':<30}{RESET} {DIM}({indiv_size_str:>8})  ├─ {len(active_filenames)} individual repo JSONs{RESET}")
    print(f"    ✅  {CYAN}{bundle_rel:<30}{RESET} {DIM}({format_file_size(PORTFOLIO_JS_OUT):>8})  └─ ES module website bundle{RESET}")
    print(f"  {DIM}{'═' * 76}{RESET}")

    if args.list:
        print_repo_table(all_repos, use_color)
    print()


if __name__ == "__main__":
    main()
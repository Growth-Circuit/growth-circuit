#!/usr/bin/env python3
"""Sync Profound citation counts for Growth Circuit /q/ pages into src/data/citations.json.

The Astro site imports that file at build time. The Worker never calls Profound
and never sees PROFOUND_API_KEY.

Usage:
    python3 scripts/sync-citations.py
    python3 scripts/sync-citations.py --dry-run
    python3 scripts/sync-citations.py --window-days 30 --threshold 1
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = REPO_ROOT / "src" / "data" / "citations.json"

API_URL = "https://api.tryprofound.com/v1/reports/citations"
USER_AGENT = "growthcircuit-citation-sync/1.0"
CATEGORY_ID = "05b91c89-0c9e-4e5e-bcd3-c9d2003097f2"
CATEGORY_NAME = "NYC Marketing Events"
HOSTNAME = "growthcircuit.club"
DEFAULT_WINDOW_DAYS = 180
DEFAULT_THRESHOLD = 1
PAGE_LIMIT = 1000

# Question pages only. /q, /q/index.json and .md copies do not match.
QUESTION_PATH_RE = re.compile(r"^/q/[a-z0-9]+(?:-[a-z0-9]+)*$")


def date_range(window_days: int, today: datetime | None = None) -> tuple[str, str]:
    """UTC YYYY-MM-DD window covering window_days and ending today."""
    end = (today or datetime.now(timezone.utc)).date()
    start = end - timedelta(days=window_days)
    return start.isoformat(), end.isoformat()


def request_body(start: str, end: str, offset: int = 0) -> dict[str, Any]:
    pagination: dict[str, Any] = {"limit": PAGE_LIMIT}
    if offset:
        pagination["offset"] = offset
    return {
        "category_id": CATEGORY_ID,
        "start_date": start,
        "end_date": end,
        "metrics": ["count"],
        "dimensions": ["url", "hostname", "model"],
        "filters": [{"field": "hostname", "operator": "is", "value": HOSTNAME}],
        "order_by": {"count": "desc"},
        "pagination": pagination,
    }


def api_post(body: dict[str, Any], api_key: str) -> dict[str, Any]:
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "X-API-Key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:500]
        raise RuntimeError(f"POST {API_URL} failed with {error.code}: {detail}") from error


def fetch_rows(api_key: str, start: str, end: str) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    offset = 0
    while True:
        payload = api_post(request_body(start, end, offset), api_key)
        batch = payload.get("data") or []
        if not isinstance(batch, list):
            raise RuntimeError("Profound citations response did not include a data list.")
        rows.extend(batch)
        if len(batch) < PAGE_LIMIT:
            break
        offset += PAGE_LIMIT
    return rows


def strip_hostname(raw_url: str) -> str:
    """Drop scheme and hostname, with or without a scheme on the input."""
    value = raw_url.strip()
    if value.startswith("/"):
        return value
    if "://" not in value:
        value = "https://" + value
    parts = urlsplit(value)
    host = (parts.hostname or "").lower()
    if host in {HOSTNAME, f"www.{HOSTNAME}"}:
        return parts.path or "/"
    return parts.path or value


def normalize_path(raw_url: str) -> str:
    """Lowercase path with query, fragment, hostname and trailing slash removed."""
    path = strip_hostname(raw_url)
    path = path.split("?", 1)[0].split("#", 1)[0]
    if not path.startswith("/"):
        path = "/" + path
    path = path.lower()
    if path != "/":
        path = path.rstrip("/")
    return path or "/"


def is_question_path(path: str) -> bool:
    return bool(QUESTION_PATH_RE.match(path))


def parse_row(row: dict[str, Any]) -> tuple[str, str, int] | None:
    """Read one Profound row. Dimensions come back alphabetically: hostname, model, url."""
    dims = row.get("dimensions") or []
    metrics = row.get("metrics") or []
    if len(dims) < 3 or len(metrics) < 1:
        return None
    hostname, model, url = dims[0], dims[1], dims[2]
    if not isinstance(url, str) or not isinstance(model, str):
        return None
    if isinstance(hostname, str) and hostname.lower() not in {HOSTNAME, f"www.{HOSTNAME}"}:
        return None
    try:
        count = int(metrics[0])
    except (TypeError, ValueError):
        return None
    return url, model, count


def format_count(value: int) -> str:
    return f"{value:,}"


def aggregate(rows: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    by_path: dict[str, dict[str, Any]] = {}
    for row in rows:
        parsed = parse_row(row)
        if parsed is None:
            continue
        url, model, count = parsed
        path = normalize_path(url)
        if not is_question_path(path):
            continue
        bucket = by_path.setdefault(path, {"total": 0, "by_engine": {}})
        bucket["total"] += count
        bucket["by_engine"][model] = bucket["by_engine"].get(model, 0) + count

    for bucket in by_path.values():
        sorted_engines = sorted(bucket["by_engine"].items(), key=lambda item: (-item[1], item[0]))
        bucket["by_engine"] = dict(sorted_engines)
        bucket["total_formatted"] = format_count(bucket["total"])
        bucket["top_engine"] = sorted_engines[0][0] if sorted_engines else ""
        bucket["top_engines_formatted"] = " · ".join(
            f"{name} {format_count(count)}" for name, count in sorted_engines[:3]
        )
    return by_path


def apply_threshold(by_path: dict[str, dict[str, Any]], threshold: int) -> dict[str, dict[str, Any]]:
    kept = {path: record for path, record in by_path.items() if record["total"] >= threshold}
    return dict(sorted(kept.items(), key=lambda item: (-item[1]["total"], item[0])))


def build_data_file(
    pages: dict[str, dict[str, Any]],
    start: str,
    end: str,
    window_days: int,
    threshold: int,
    synced_at: str | None = None,
) -> dict[str, Any]:
    return {
        "_meta": {
            "synced_at": synced_at or datetime.now(timezone.utc).isoformat(),
            "window_days": window_days,
            "window_start": start,
            "window_end": end,
            "category_id": CATEGORY_ID,
            "category": CATEGORY_NAME,
            "hostname": HOSTNAME,
            "threshold": threshold,
            "url_count": len(pages),
            "total_citations": sum(record["total"] for record in pages.values()),
        },
        "pages": pages,
    }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Sync Profound citation counts for /q/ pages.")
    parser.add_argument("--window-days", type=int, default=DEFAULT_WINDOW_DAYS)
    parser.add_argument("--threshold", type=int, default=DEFAULT_THRESHOLD)
    parser.add_argument("--dry-run", action="store_true")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    api_key = os.environ.get("PROFOUND_API_KEY", "").strip()
    if not api_key:
        print("ERROR: PROFOUND_API_KEY is not set.", file=sys.stderr)
        return 2

    start, end = date_range(args.window_days)
    print(f"Window: {start} to {end} ({args.window_days} days)")
    print(f"Threshold: {args.threshold}")
    print("Fetching citation rows from Profound.")

    try:
        rows = fetch_rows(api_key, start, end)
    except Exception as error:  # noqa: BLE001
        print(f"ERROR: {error}", file=sys.stderr)
        return 1

    print(f"  returned {len(rows)} row(s)")
    pages = apply_threshold(aggregate(rows), args.threshold)
    print(f"  {len(pages)} /q/ page(s) kept")

    data_file = build_data_file(pages, start, end, args.window_days, args.threshold)
    for path, record in list(pages.items())[:10]:
        print(f"  {path}: {record['total']} ({record['top_engines_formatted']})")

    if args.dry_run:
        print("Dry run: not writing src/data/citations.json.")
        return 0

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(data_file, indent=2) + "\n")
    print(f"Wrote {DATA_FILE.relative_to(REPO_ROOT)} ({len(pages)} pages).")
    return 0


if __name__ == "__main__":
    sys.exit(main())

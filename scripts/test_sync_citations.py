#!/usr/bin/env python3
"""Unit tests for scripts/sync-citations.py."""
from __future__ import annotations

import importlib.util
import io
import os
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parent / "sync-citations.py"


def load_sync():
    spec = importlib.util.spec_from_file_location("sync_citations", SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load {SCRIPT}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sync = load_sync()


def row(hostname: str, model: str, url: str, count: int) -> dict:
    # Profound returns dimensions alphabetically, not in request order.
    return {"dimensions": [hostname, model, url], "metrics": [count]}


class DimensionParsingTest(unittest.TestCase):
    def test_reads_alphabetical_hostname_model_url(self) -> None:
        parsed = sync.parse_row(
            row("growthcircuit.club", "ChatGPT", "https://growthcircuit.club/q/free-vs-paid-decision-models", 8)
        )
        self.assertEqual(
            parsed,
            ("https://growthcircuit.club/q/free-vs-paid-decision-models", "ChatGPT", 8),
        )

    def test_request_order_would_misread_the_url(self) -> None:
        # If a caller treated dims as [url, hostname, model], the URL would be the hostname.
        dims = ["growthcircuit.club", "Perplexity", "https://growthcircuit.club/q/marketing-engineer-salary"]
        parsed = sync.parse_row({"dimensions": dims, "metrics": [4]})
        self.assertIsNotNone(parsed)
        assert parsed is not None
        self.assertEqual(parsed[0], "https://growthcircuit.club/q/marketing-engineer-salary")
        self.assertNotEqual(parsed[0], "growthcircuit.club")


class UrlNormalizationTest(unittest.TestCase):
    def test_strips_scheme_hostname_query_fragment_and_trailing_slash(self) -> None:
        cases = {
            "https://growthcircuit.club/q/Free-Vs-Paid-Decision-Models/?utm_source=x#section": "/q/free-vs-paid-decision-models",
            "http://www.growthcircuit.club/q/marketing-engineer-salary/": "/q/marketing-engineer-salary",
            "growthcircuit.club/q/run-several-ai-agents": "/q/run-several-ai-agents",
            "/q/ai-engines-cite-same-pages/": "/q/ai-engines-cite-same-pages",
        }
        for raw, expected in cases.items():
            with self.subTest(raw=raw):
                self.assertEqual(sync.normalize_path(raw), expected)


class QuestionPathFilterTest(unittest.TestCase):
    def test_keeps_question_slugs_and_drops_other_paths(self) -> None:
        self.assertTrue(sync.is_question_path("/q/free-vs-paid-decision-models"))
        for path in (
            "/q",
            "/q/",
            "/q/index.json",
            "/q/free-vs-paid-decision-models.md",
            "/blog/decision-model-evals-with-jev",
            "/about",
            "/",
        ):
            with self.subTest(path=path):
                self.assertFalse(sync.is_question_path(path))


class AggregationTest(unittest.TestCase):
    def test_sums_engines_and_sorts_by_engine_count(self) -> None:
        pages = sync.aggregate(
            [
                row("growthcircuit.club", "Perplexity", "https://growthcircuit.club/q/free-vs-paid-decision-models", 4),
                row("growthcircuit.club", "ChatGPT", "https://growthcircuit.club/q/free-vs-paid-decision-models/", 8),
                row("growthcircuit.club", "ChatGPT", "https://growthcircuit.club/about", 50),
                row("growthcircuit.club", "Gemini", "https://growthcircuit.club/q/index.json", 3),
                row("growthcircuit.club", "Grok", "https://growthcircuit.club/q/free-vs-paid-decision-models.md", 2),
            ]
        )
        self.assertEqual(list(pages), ["/q/free-vs-paid-decision-models"])
        record = pages["/q/free-vs-paid-decision-models"]
        self.assertEqual(record["total"], 12)
        self.assertEqual(record["total_formatted"], "12")
        self.assertEqual(record["by_engine"], {"ChatGPT": 8, "Perplexity": 4})
        self.assertEqual(record["top_engine"], "ChatGPT")
        self.assertEqual(record["top_engines_formatted"], "ChatGPT 8 · Perplexity 4")

    def test_threshold_drops_pages_below_the_cutoff(self) -> None:
        pages = sync.aggregate(
            [
                row("growthcircuit.club", "ChatGPT", "https://growthcircuit.club/q/free-vs-paid-decision-models", 1),
                row("growthcircuit.club", "ChatGPT", "https://growthcircuit.club/q/marketing-engineer-salary", 3),
            ]
        )
        kept = sync.apply_threshold(pages, 2)
        self.assertEqual(list(kept), ["/q/marketing-engineer-salary"])
        self.assertEqual(kept["/q/marketing-engineer-salary"]["total"], 3)

        kept_one = sync.apply_threshold(pages, 1)
        self.assertEqual(
            list(kept_one),
            ["/q/marketing-engineer-salary", "/q/free-vs-paid-decision-models"],
        )


class CliTest(unittest.TestCase):
    def test_missing_api_key_exits_nonzero(self) -> None:
        stderr = io.StringIO()
        with patch.dict(os.environ, {"PROFOUND_API_KEY": ""}, clear=False), patch("sys.stderr", stderr):
            code = sync.main([])
        self.assertEqual(code, 2)
        self.assertIn("PROFOUND_API_KEY is not set", stderr.getvalue())


if __name__ == "__main__":
    unittest.main()

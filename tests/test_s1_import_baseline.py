"""s1-import-baseline: SerumUI lane gate. Red at base: port evidence absent.
Builder must deliver fence behaviour; judge replays frozen asserts. No theatre: missing deliverable = fail.
"""
import pathlib, subprocess, json
ROOT = pathlib.Path(__file__).resolve().parents[1]
FENCE = "serum_port/"
def test_deliverable_present():
    assert (ROOT / FENCE).exists(), f"{FENCE} missing (red at base)"
    files = [p for p in (ROOT / FENCE).rglob("*") if p.is_file()]
    assert files, f"{FENCE} empty (red at base)"

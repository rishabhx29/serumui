"""s1-import-baseline evidence gate.

Requires measured baseline evidence under ``serum_port/s1/``: upstream SHA,
MIT license hash, registry/README counts, and the pre-port workspace pin.
"""
import hashlib
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
FENCE = ROOT / "serum_port" / "s1"


def _load_baseline():
    path = FENCE / "baseline.json"
    assert path.is_file(), f"{path.relative_to(ROOT)} missing"
    return json.loads(path.read_text(encoding="utf-8"))


def test_import_baseline_evidence():
    data = _load_baseline()
    assert data["row"] == "s1-import-baseline"

    upstream = data["upstream"]
    assert upstream["repository"] == "https://github.com/rishabhx29/serumui"
    assert re.fullmatch(r"[0-9a-f]{40}", upstream["sha"])
    assert upstream["short_sha"] == upstream["sha"][:7]
    assert data["measured_at_upstream"] == upstream["sha"]

    lic = data["license"]
    assert lic["spdx"] == "MIT"
    license_file = ROOT / lic["file"]
    assert license_file.is_file()
    assert hashlib.sha256(license_file.read_bytes()).hexdigest() == lic["sha256"]
    assert lic["copyright"]

    counts = data["registry_count"]
    assert counts["registry_json_components"] > 0
    assert counts["registry_r_json_files"] == counts["registry_json_components"]
    assert counts["readme_badge_claim"] > 0

    pin = data["workspace_pin_before_port"]
    assert pin["workspace_blood_toolchain"] == "0.0.29"
    assert pin["package_lock_refs"] == "refs/tags/v0.0.29"
    assert pin["package_lock_commit"] == "e81cbcb1b714fe58b5f7105029795fb684385674"
    assert pin["registry_json_blood"] == "0.0.29"
    assert pin["readme_badge_blood"] == "v0.0.29"

    md = FENCE / "BASELINE.md"
    assert md.is_file()
    md_text = md.read_text(encoding="utf-8")
    assert upstream["sha"] in md_text
    assert "MIT" in md_text

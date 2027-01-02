"""s4-registry evidence gate.

Requires measured registry reconciliation evidence under ``serum_port/s4/``
covering README, ``registry.json``, ``registry/r/`` manifests, and
``src/components`` totals.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
FENCE = ROOT / "serum_port" / "s4"


def _load_counts():
    path = FENCE / "registry_counts.json"
    assert path.is_file(), f"{path.relative_to(ROOT)} missing"
    return json.loads(path.read_text(encoding="utf-8"))


def test_registry_counts_evidence():
    data = _load_counts()
    totals = data["authoritative_totals"]

    components = totals["registry_json_components"]
    assert components > 0
    assert totals["registry_json_unique_names"] == components
    assert totals["registry_manifest_files"] == components
    assert totals["referenced_source_files_missing"] == 0

    registry = data["registry_json"]
    assert registry["components"] == components
    assert registry["unique_names"] == components
    assert registry["category_total"] == components
    assert sum(registry["categories"].values()) == components

    manifests = data["registry_manifests"]
    assert manifests["files"] == components
    assert not manifests["missing_for_registry_names"]
    assert not manifests["extra_not_in_registry"]

    readme = data["readme"]
    assert readme["claimed_components"] > 0
    assert readme["catalog_listed_names"] == readme["claimed_components"]
    assert readme["catalog_unique_names"] == readme["claimed_components"]
    assert readme["missing_from_catalog"] == ["data_table"]

    src = data["src_components"]
    assert src["all_blood_files"] == totals["src_components_blood_files_total"]
    assert src["test_blood_files"] and len(src["test_blood_files"]) == totals["src_components_test_blood_files"]
    assert src["non_test_blood_files"] == totals["src_components_non_test_blood_files"]
    assert src["all_blood_files"] == src["non_test_blood_files"] + len(src["test_blood_files"])
    assert src["referenced_files_distinct"] == totals["referenced_source_files_distinct"]
    assert not src["referenced_files_missing"]

    assert data["reconciliation"]["canonical_component_count"] == components
    assert data["reconciliation"]["delta_vs_readme"] == components - readme["claimed_components"]

    md = FENCE / "REGISTRY-COUNTS.md"
    assert md.is_file()
    md_text = md.read_text(encoding="utf-8")
    assert str(components) in md_text

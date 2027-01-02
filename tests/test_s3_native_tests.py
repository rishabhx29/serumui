"""s3-native-tests evidence gate.

Requires native and VM engine evidence under ``serum_port/s3/`` with passed,
failed, refused counts and verbatim refusal causes recorded for both engines.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
FENCE = ROOT / "serum_port" / "s3"


def _load_summary():
    path = FENCE / "native_tests.json"
    assert path.is_file(), f"{path.relative_to(ROOT)} missing"
    return json.loads(path.read_text(encoding="utf-8"))


def test_native_and_vm_test_evidence():
    summary = _load_summary()
    assert summary["row"] == "s3-native-tests"

    for engine in ("native", "vm"):
        block = summary["engines"][engine]
        assert block["picked"] > 0
        assert block["passed"] > 0
        assert block["failed"] == 0
        assert block["refused"] > 0
        assert block["picked"] == block["passed"] + block["refused"] + block["failed"] + block["skipped"]
        causes = block["refusal_causes"]
        assert causes and all(cause["cause"] and cause["count"] > 0 for cause in causes)
        assert sum(cause["count"] for cause in causes) == block["refused"]
        assert len(block["refused_tests"]) == block["refused"]
        assert len(block["passed_tests"]) == block["passed"]

        raw_path = FENCE / f"blood-test-{engine}.json"
        assert raw_path.is_file(), f"{raw_path.relative_to(ROOT)} missing"
        raw = json.loads(raw_path.read_text(encoding="utf-8"))
        assert raw["picked"] == block["picked"]
        assert raw["passed"] == block["passed"]
        assert raw["failed"] == block["failed"]
        assert raw["refused"] == block["refused"]

    native_causes = "\n".join(c["cause"] for c in summary["engines"]["native"]["refusal_causes"])
    vm_causes = "\n".join(c["cause"] for c in summary["engines"]["vm"]["refusal_causes"])
    assert "[lower] rejected emit" in native_causes
    assert "host effects require native execution" in vm_causes

    md = FENCE / "NATIVE-TESTS.md"
    assert md.is_file()
    md_text = md.read_text(encoding="utf-8")
    assert "native" in md_text and "vm" in md_text

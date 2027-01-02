"""s2-toolchain-pin evidence gate.

Requires s2 evidence under ``serum_port/s2/`` and validates that the workspace
and lockfile pin Blood 0.0.30 with a recorded successful ``blood check``.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
FENCE = ROOT / "serum_port" / "s2"


def _load_evidence():
    path = FENCE / "toolchain_pin.json"
    assert path.is_file(), f"{path.relative_to(ROOT)} missing"
    return json.loads(path.read_text(encoding="utf-8"))


def test_toolchain_pin_evidence():
    evidence = _load_evidence()
    assert evidence["row"] == "s2-toolchain-pin"
    assert set(evidence["pin_files"]) == {"workspace.blood", "package.lock"}

    workspace = (ROOT / "workspace.blood").read_text(encoding="utf-8")
    lockfile = (ROOT / "package.lock").read_text(encoding="utf-8")
    workspace_match = re.search(r'toolchain:\s*"([0-9]+\.[0-9]+\.[0-9]+)"', workspace)
    assert workspace_match and workspace_match.group(1) == "0.0.30"
    refs = set(re.findall(r'ref:\s*"(refs/tags/v[0-9]+\.[0-9]+\.[0-9]+)"', lockfile))
    assert refs == {"refs/tags/v0.0.30"}
    commits = set(re.findall(r'commit:\s*"([0-9a-f]{40})"', lockfile))
    assert commits == {"c28f09053cb2fdabfd3bd6ee6aa8222ad3614309"}

    assert evidence["workspace_blood_full"].strip() == workspace.strip()
    assert evidence["package_lock_full"].strip() == lockfile.strip()
    recorded_refs = set(evidence["package_lock_toolchain"]["refs"])
    assert recorded_refs == refs
    assert set(evidence["package_lock_toolchain"]["commits"]) == commits
    assert all(dep["commit"] in commits for dep in evidence["package_lock_toolchain"]["deps"])

    version = evidence["blood_version"]
    assert version["rc"] == 0
    assert "0.0.30" in version["stdout"]

    check = evidence["blood_check"]
    assert check["rc"] == 0
    assert check["stdout"].strip() == "ok: check"

    md = FENCE / "TOOLCHAIN-PIN.md"
    assert md.is_file()
    md_text = md.read_text(encoding="utf-8")
    assert "0.0.30" in md_text and "ok: check" in md_text

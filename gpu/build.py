#!/usr/bin/env python3
"""Rebuilds the WebAssembly behind the site's WebGL, WebGPU and motion pages.

Needs `blood` 0.0.28 and wasm-ld on PATH.

    python gpu/build.py
"""
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Any one export builds its whole package, with every other export in it.
MODULES = {
    # Speed for the one that makes geometry, size for the other.
    "gpu/serum_gpu": ("serumui.gpu.silk_open", "2"),
    "motion/serum_motion": ("serumui.motion.tl_open", "z"),
}

for name, (entry, opt) in MODULES.items():
    out = ROOT / "site" / f"{name}.wasm"
    out.parent.mkdir(exist_ok=True)
    subprocess.run(
        ["blood", "build", entry, "--emit", "cdylib",
         "--target", "wasm32-unknown-unknown", "--opt", opt, "-o", str(out)],
        cwd=ROOT, check=True)
    print(f"{out.relative_to(ROOT).as_posix()}  {out.stat().st_size} bytes")

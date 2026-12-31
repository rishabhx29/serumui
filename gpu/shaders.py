#!/usr/bin/env python3
"""Writes gpu/src/<name>_shader.blood from gpu/shaders/<name>.glsl, with the same shader in WGSL beside it.

The GLSL is the source. It keeps to a plain subset: one variable per statement, braces on every branch,
no ternaries, and the helpers `sq`, `sat` and `spot` below. `spot` turns a place with y up into one to read a target at.

    python gpu/shaders.py
"""
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
TYPES = {"float": "f32", "int": "i32", "vec2": "vec2f", "vec3": "vec3f", "vec4": "vec4f"}
# Words WGSL keeps for itself.
RENAME = {"line": "line_"}
GLSL_HELP = "float sq(float x) { return x * x; }\nvec3 sat(vec3 c) { return clamp(c, vec3(0.0), vec3(1.0)); }\nvec2 spot(vec2 uv) { return uv; }\n"
WGSL_HELP = "fn sq(x: f32) -> f32 { return x * x; }\nfn sat(c: vec3f) -> vec3f { return clamp(c, vec3f(0.0), vec3f(1.0)); }\nfn spot(uv: vec2f) -> vec2f { return vec2f(uv.x, 1.0 - uv.y); }\n"


def wgsl(code):
    def block(m):
        fields = []
        for kind, name, size in re.findall(r"(\w+) (\w+)(?:\[(\d+)\])?;", m[1]):
            kind = TYPES[kind]
            fields.append(f"{name}: array<{kind}, {size}>" if size else f"{name}: {kind}")
        return "struct Globals { " + ", ".join(fields) + " }\n@group(0) @binding(0) var<uniform> g: Globals;"

    code = re.sub(r"layout\(std140\) uniform Globals \{(.*?)\} g;", block, code, flags=re.S)
    for old, new in RENAME.items():
        code = re.sub(rf"(?<!\.)\b{old}\b(?!\()", new, code)
    kinds = "|".join(TYPES)

    def function(m):
        args = ", ".join(f"{n}: {TYPES[k]}" for k, n in re.findall(r"(\w+) (\w+)", m[3]))
        return f"fn {m[2]}({args}) -> {TYPES[m[1]]} {{"

    code = re.sub(rf"^({kinds}) (\w+)\(([^()]*)\) \{{", function, code, flags=re.M)
    code = code.replace("void main() {", "@fragment fn fs(in: Out) -> @location(0) vec4f {")
    code = re.sub(rf"\bconst (?:{kinds}) ", "const ", code)
    code = re.sub(rf"\b(?:{kinds}) (\w+) = ", r"var \1 = ", code)
    code = re.sub(rf"\b({kinds})\(", lambda m: TYPES[m[1]] + "(", code)
    code = re.sub(r"\batan\((?=[^(),]+,)", "atan2(", code)
    code = re.sub(r"textureLod\((t\d), ", r"textureSampleLevel(\1, samp, ", code)
    code = re.sub(r"\btexture\((t\d), ", r"textureSample(\1, samp, ", code)
    code = code.replace("gl_FragCoord", "in.position")
    code = code.replace("v_uv", "in.uv").replace("o_color = ", "return ")
    return code


for source in sorted((HERE / "shaders").glob("*.glsl")):
    glsl = source.read_text(encoding="utf-8")
    name = source.stem.upper()
    head, rest = glsl.split("} g;\n", 1)
    out = HERE / "src" / f"{source.stem}_shader.blood"
    out.write_text(
        f"/// Written by gpu/shaders.py from gpu/shaders/{source.name}. Change that file, not this one.\n"
        "namespace serumui.gpu\n\n"
        f'const {name}_GLSL: str = """\n{head}}} g;\n"""\n\n'
        f'const {name}_MAIN_GLSL: str = """\n{GLSL_HELP}{rest}"""\n\n'
        f'const {name}_WGSL: str = """\n{wgsl(head + "} g;")}\n"""\n\n'
        f'const {name}_MAIN_WGSL: str = """\n{WGSL_HELP}{wgsl(rest)}"""\n',
        encoding="utf-8", newline="\n")
    print(f"gpu/src/{out.name}")

# s3-native-tests — blood test native and vm evidence

Behaviour: Run `blood test` native and vm engines, record passed and refused counts with refusal causes verbatim.

## native

- Command: `blood test --engine native --format=json`
- Exit code: `2`
- Picked: **51**
- Executed: **11**
- Passed: **11**
- Refused: **40**
- Failed: **0**
- Skipped: **0**

### Refusal causes (verbatim)

Count: **40**

```text
[lower] rejected emit: cc exit 2: refused external package `ui` (/home/fluran/.cache/blood/v1/pkgs/c34e02f4634a8549b322a9b78ea69443089e67f3179f0afd1a7b05e53458feb2/linux/wayland_stubs.c): `/home/fluran/.local/share/containers/storage/overlay/092e5ae90bba5722ca97678debd9fe2395473e25c20980c74244df4f11bef5c8/diff/usr/lib/llvm-18/lib/clang/18/include/__stddef_max_align_t.h` is outside package root `/home/fluran/.cache/blood/v1/pkgs/c34e02f4634a8549b322a9b78ea69443089e67f3179f0afd1a7b05e53458feb2` (/home/fluran/.cache/blood/v1/pkgs/c34e02f4634a8549b322a9b78ea69443089e67f3179f0afd1a7b05e53458feb2/linux/wayland_stubs.c)
```

### Passed tests

- `serumui.scenes.blood fills the lower part of the glass, the top stays clear, and nothing is drawn beside it`
- `serumui.scenes.every pixel is a real colour`
- `shade.a file that stops early is refused and never read past`
- `shade.a loop works its end out once`
- `shade.a name used twice gets two names`
- `shade.a pixel function becomes both shaders`
- `shade.loops, choices, structs and constants`
- `shade.noise stays in its range and is smooth`
- `shade.pictures and the noise library`
- `shade.the library means what the graphics card means`
- `shade.what a shader cannot do is refused with its place`

## vm

- Command: `blood test --engine vm --format=json`
- Exit code: `2`
- Picked: **51**
- Executed: **16**
- Passed: **16**
- Refused: **35**
- Failed: **0**
- Skipped: **0**

### Refusal causes (verbatim)

Count: **35**

```text
host effects require native execution
```

### Passed tests

- `serumui.components.data grid CSV quotes formulas and respects the current page and columns`
- `serumui.components.data grid parses typed edits and validates select options`
- `serumui.components.data grid searches, filters, sorts stably, and paginates`
- `serumui.components.data grid selection respects mode and row selectability`
- `serumui.components.data grid updates editing, width, order, and visibility safely`
- `serumui.scenes.blood fills the lower part of the glass, the top stays clear, and nothing is drawn beside it`
- `serumui.scenes.every pixel is a real colour`
- `shade.a file that stops early is refused and never read past`
- `shade.a loop works its end out once`
- `shade.a name used twice gets two names`
- `shade.a pixel function becomes both shaders`
- `shade.loops, choices, structs and constants`
- `shade.noise stays in its range and is smooth`
- `shade.pictures and the noise library`
- `shade.the library means what the graphics card means`
- `shade.what a shader cannot do is refused with its place`


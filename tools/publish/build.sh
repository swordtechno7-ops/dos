#!/bin/sh
# Builds the place file and packs everything needed to publish into build/ABYSSAL-Publish-Kit.zip.
# ROJO and LUNE can point to the tools if they are not on the PATH.
set -e
cd "$(dirname "$0")/../.."
"${LUNE:-lune}" run tools/publish/catalog
"${ROJO:-rojo}" build -o build/ABYSSAL.rbxl
python3 - <<'PY'
import zipfile
from pathlib import Path
top = "ABYSSAL-Publish-Kit/"
with zipfile.ZipFile("build/ABYSSAL-Publish-Kit.zip", "w", zipfile.ZIP_DEFLATED) as kit:
    kit.write("build/ABYSSAL.rbxl", top + "ABYSSAL.rbxl")
    for path in sorted(Path("publish").rglob("*")):
        if path.is_file() and path.name not in ("ids.json", "ids.tmp", "paste-into-studio.txt") and "__pycache__" not in path.parts:
            kit.write(path, top + path.relative_to("publish").as_posix())
    for path in sorted(Path("audio").glob("*.ogg")):
        kit.write(path, top + "audio/" + path.name)
print("build/ABYSSAL-Publish-Kit.zip")
PY

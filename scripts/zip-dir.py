"""Create a portable zip with forward-slash entry names."""
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

source = Path(sys.argv[1])
destination = Path(sys.argv[2])
prefix = sys.argv[3] if len(sys.argv) > 3 else source.name

with ZipFile(destination, "w", ZIP_DEFLATED) as archive:
    for path in sorted(source.rglob("*")):
        if path.is_file():
            name = (Path(prefix) / path.relative_to(source)).as_posix()
            archive.write(path, name)

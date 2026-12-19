"""Rebuild the shared text font after a production build.

python3 -m pip install 'fonttools[woff]'
python3 scripts/subset-home-font.py
"""

import os
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

build = Path(os.environ.get("NEXT_DIST_DIR", ".next"))
hangul = set()
for page in (build / "server/app").rglob("*.html"):
    hangul.update(re.findall(r"[가-힣]", page.read_text(encoding="utf-8")))
if not hangul:
    raise ValueError("No Korean text in built pages")

source = Path("node_modules/pretendard/dist")
font = TTFont(source / "web/variable/woff2/PretendardVariable.woff2", recalcTimestamp=False)
options = subset.Options()
options.name_IDs += [13, 14]
subset_font = subset.Subsetter(options=options)
subset_font.populate(text="".join(sorted(hangul)) + "·©–—…‘’“”", unicodes=range(32, 127))
subset_font.subset(font)

# Use a distinct family name for the modified font under the SIL OFL.
for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16, 17, 25):
        name = record.toUnicode().replace("Pretendard Variable", "Numugas Text")
        name = name.replace("PretendardVariable", "NumugasText").replace("Pretendard", "NumugasText")
        record.string = name.encode(record.getEncoding())
font.flavor = "woff2"
font.save("src/app/club-text.woff2")
license_text = (source / "LICENSE.txt").read_text(encoding="utf-8")
Path("public/fonts/club-text-license.txt").write_text(
    re.sub(r" +$", "", license_text, flags=re.MULTILINE), encoding="utf-8"
)

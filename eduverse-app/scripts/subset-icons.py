"""Run with Python and fonttools after adding Font Awesome icons. Keep generated assets with the app."""
import re
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
source = root / "node_modules/@fortawesome/fontawesome-free"
target = root / "src/app/icons"
target.mkdir(exist_ok=True)
css = (source / "css/all.css").read_text(encoding="utf8")
glyphs = dict(re.findall(r'\.(fa-[\w-]+)::?before\s*\{\s*content:\s*"\\([a-f\d]+)"', css))
used = {"fa-chevron-up", "fa-chevron-down"}
for file in (root / "src").rglob("*"):
    if file.suffix in {".tsx", ".ts"}:
        used.update(re.findall(r"\bfa-[\w-]+", file.read_text(encoding="utf8")))
used -= {"fa-spin", "fa-regular", "fa-chevron-", "fa-solid", "fa-brands"}
missing = used - glyphs.keys()
if missing:
    raise ValueError(missing)

rules = [css[:css.index(".fa-1x")],
         ".fa-spin{animation:edu-spin 1.5s linear infinite}@keyframes edu-spin{to{transform:rotate(360deg)}}"]
for name in sorted(used):
    rules.append(f'.{name}::before{{content:"\\{glyphs[name]}"}}')

for style, weight, family, selectors in [
    ("solid", 900, "Free", ".fa,.fas,.fa-solid"),
    ("regular", 400, "Free", ".far,.fa-regular"),
    ("brands", 400, "Brands", ".fab,.fa-brands"),
]:
    font = TTFont(source / f"webfonts/fa-{style}-{weight}.ttf", recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    sub = subset.Subsetter(options)
    sub.populate(unicodes=[int(glyphs[name], 16) for name in used])
    sub.subset(font)
    font.flavor = "woff"
    font.save(target / f"{style}.woff")
    rules.append(f"""@font-face{{font-family:'Font Awesome 6 {family}';font-weight:{weight};
    font-display:swap;src:url('./{style}.woff') format('woff')}}
    {selectors}{{font-weight:{weight}}}""")
(target / "icons.css").write_text("\n".join(rules), encoding="utf8")
(root / "public/fontawesome-license.txt").write_bytes((source / "LICENSE.txt").read_bytes())

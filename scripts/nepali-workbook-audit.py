#!/usr/bin/env python3
"""Make an OFFLINE source-review contact sheet for the CEHRD Grade 1 workbook.

Example (requires PyMuPDF + Pillow):
    python3 scripts/nepali-workbook-audit.py workbook.pdf /tmp/nepali-review
    python3 scripts/nepali-workbook-audit.py workbook.pdf /tmp/review2 \
        --map pages.json --masters original-strokes.json
Map format: {"अ":122,"अः":131} (1-based PDF pages, not printed folios).
Masters: {"अ":{"strokes":[{"d":"M ...","kind":"line","width":8.6}, ...]}}
or a dataset containing that mapping in its "masters" field.
The output includes copyrighted reference crops, not release assets. Write it outside
the web project and do not upload it. The script locates the source's static
diagrams. It DOES NOT infer direction, numbered steps, physical lifts or timing.
"""
import argparse
import hashlib
import html
import io
import json
import math
import re
import sys
from pathlib import Path
try:
    import pymupdf as pdf
except ImportError:
    import fitz as pdf
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent


def current_map():
    # Checked against live picker source instead of assuming a script-wide alphabet.
    inventory = (ROOT / "js/practice.ts").read_text(encoding="utf-8")
    rows = [ch for name in ("VOWELS", "CONSONANTS")
            for ch in re.findall(r"char: '([^']+)'", inventory.split("const " + name + " = [", 1)[1].split("];", 1)[0])]
    pages = [(k, int(n)) for k, n in re.findall(r"^  '([^']+)': G\((\d+)",
             (ROOT / "js/writing-guides-extra.ts").read_text(encoding="utf-8"), re.M)]
    pages.extend((k, int(n)) for k, n in re.findall(r"^  '([^'\n]+)': \{.*?source: from\((\d+)\)",
                 (ROOT / "js/writing-guides.ts").read_text(encoding="utf-8"), re.M | re.S))
    mapped = dict(pages)
    if len(rows) != len(set(rows)) or len(mapped) != len(pages) or set(rows) != set(mapped):
        raise ValueError("Picker and source page map differ. Inspect the change or supply an explicit --map.")
    return {ch: mapped[ch] for ch in rows}


def classify(page):
    # Edition-specific object placements; don't silently choose the first or largest
    # image when the layout differs. Images and bboxes are in displayed-page space.
    groups = {"diagram": [], "row": []}
    w, h = page.rect.width, page.rect.height
    for obj in page.get_image_info(xrefs=True):
        l, t, r, b = obj["bbox"]
        if not obj["xref"]:
            continue
        if l / w > .49 and .14 < t / h < .43 and r / w > .78 and (b-t) / h > .1:
            groups["diagram"].append(obj)
        if .03 < l / w < .24 and .43 < t / h < .68 and r / w > .65 and obj["width"]/obj["height"] > 2.5:
            groups["row"].append(obj)
    if not all(len(group) == 1 for group in groups.values()):
        raise ValueError("Non-unique layout match: " + ", ".join(f"{key}={len(value)}" for key, value in groups.items()))
    return {key: value[0] for key, value in groups.items()}


def reference_bitmap(document, obj):
    # Original is a black ink stencil: black background / white ink when extracted
    # as a bare image. Reverse only actual alpha-only image masks, not real photos.
    pix = pdf.Pixmap(document, obj["xref"])
    if pix.colorspace is None and pix.alpha:
        im = ImageOps.invert(Image.frombytes("L", (pix.width, pix.height), pix.samples))
    else:
        im = Image.open(io.BytesIO(document.extract_image(obj["xref"])["image"])).convert("L")
    im = im.convert("L")
    # Respect page-transformed aspect ratio while staying within source resolution.
    l, t, r, b = obj["bbox"]
    h = round((b - t) / (r - l) * im.width)
    if h < 1:
        raise ValueError("Degenerate reference-image placement")
    return im.resize((im.width, h), Image.Resampling.LANCZOS)


def first_cell(row):
    # The workbook strip has five glyphs; the first is solid, the rest are dotted.
    # Select the widest blank run near the first one-fifth split. Ambiguous layout
    # means review the row rather than publishing a silently clipped model.
    w, h = row.size
    band = range(round(.16*w), round(.25*w)+1)
    bits = row.point(lambda z: 255 if z < 180 else 0)
    col = bits.getprojection()[0]
    runs = []
    for x in band:
        if not col[x]:
            if runs and runs[-1][-1] == x-1:
                runs[-1].append(x)
            else:
                runs.append([x])
    if not runs:
        raise ValueError("Cannot locate whitespace between the first two practice cells")
    run = max(runs, key=lambda v:(len(v), -abs((v[0]+v[-1])/2 - .2*w)))
    right = (run[0]+run[-1])//2
    if not any(col[:right]):
        raise ValueError("Empty first practice cell")
    crop = row.crop((0,0,right,h))
    return crop, round(right/w, 5)


def write_small(im, path, maxwh):
    im.thumbnail(maxwh, Image.Resampling.LANCZOS)
    im.save(path, optimize=True)


def model_preview(model):
    # User-supplied QA data is inert geometry. No script, URLs, or raw markup.
    if not model:
        return "<p>Own paths not supplied</p>"
    paths = []
    for s in model["strokes"]:
        w = float(s.get("width", 8.6))
        if not math.isfinite(w) or not 0 < w < 80:
            raise ValueError("Invalid stroke width")
        if s.get("kind") == "dot":
            x,y = float(s["dot"]["x"]),float(s["dot"]["y"])
            if not all(math.isfinite(v) for v in (x,y)):
                raise ValueError("Invalid dot")
            paths.append(f'<circle cx="{x}" cy="{y}" r="{w/2}" fill="currentColor"/>')
        else:
            d = s["d"]
            if not isinstance(d,str) or not re.fullmatch(r'[mMlLhHvVcCsSqQtTaAzZ0-9.eE,\s+\-]+', d):
                raise ValueError("Unsupported SVG path")
            paths.append(f'<path d="{html.escape(d,quote=True)}" fill="none" stroke="currentColor" stroke-width="{w}"/>')
    return '<svg role="img" aria-label="Original model" viewBox="0 0 300 300" stroke-linecap="round" stroke-linejoin="round">'+''.join(paths)+'</svg>'


def main():
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("pdf",type=Path); p.add_argument("out",type=Path)
    p.add_argument("--map",type=Path); p.add_argument("--masters",type=Path)
    args=p.parse_args()
    dest=args.out.resolve()
    if dest==ROOT or ROOT in dest.parents or (dest.exists() and (not dest.is_dir() or any(dest.iterdir()))):
        p.error("Output must be a new/empty directory OUTSIDE this web project.")
    pages=json.loads(args.map.read_text(encoding="utf-8")) if args.map else current_map()
    if not isinstance(pages, dict) or not pages:
        p.error("Expected a nonempty character-to-page JSON object.")
    models=json.loads(args.masters.read_text(encoding="utf-8")) if args.masters else {}
    if "masters" in models and isinstance(models["masters"], dict):
        models = models["masters"]
    if not isinstance(models, dict):
        p.error("Expected stroke masters as a JSON object or a dataset with a masters object.")
    with pdf.open(args.pdf) as doc:
        if any(not isinstance(ch,str) or not ch or type(n)!=int or not 1<=n<=len(doc) for ch,n in pages.items()):
            p.error("Invalid character or out-of-range 1-based PDF page.")
        dest.mkdir(parents=True,exist_ok=True)
        manifest={"purpose":"Private visual reference, not licensed release imagery or measured trajectories.",
                  "source_sha256":hashlib.sha256(args.pdf.read_bytes()).hexdigest(),"pages":[], "errors":[]}
        cards=[]
        for j,(ch,n) in enumerate(pages.items(),1):
            slug=f"{j:02}-p{n}"; target=html.escape(ch)
            try:
                groups=classify(doc[n-1])
                diag=reference_bitmap(doc,groups["diagram"]); row=reference_bitmap(doc,groups["row"])
                solid,cut=first_cell(row); svg=model_preview(models.get(ch))
                write_small(diag,dest/f"{slug}-directions.png",(720,720))
                write_small(solid,dest/f"{slug}-model.png",(380,380))
                write_small(row,dest/f"{slug}-row.png",(1160,270))
                meta={k:{"xref":v["xref"],"pixel_size":[v["width"],v["height"]],
                         "page_bbox":[round(i,3) for i in v["bbox"]]} for k,v in groups.items()}
                manifest["pages"].append({"letter":ch,"pdf_page":n,"objects":meta,"row_cut_fraction":cut,
                                          "manual_review_required":True})
                cards.append(f'<section><h2 lang="ne">{target}</h2><small>PDF p. {n} · visual review required</small><div class="pair">'
                             f'<figure><img src="{slug}-directions.png" alt="Numbered teaching diagram"><figcaption>Directions</figcaption></figure>'
                             f'<figure><img src="{slug}-model.png" alt="Solid writing exemplar"><figcaption>Workbook model</figcaption></figure>'
                             f'<figure>{svg}<figcaption>Own geometry</figcaption></figure></div><details><summary>Full practice row</summary>'
                             f'<img class="row" src="{slug}-row.png" alt="Full practice row"></details></section>')
            except (ValueError, KeyError, TypeError) as exc:
                manifest["errors"].append({"letter":ch,"pdf_page":n,"error":str(exc)})
                cards.append(f'<section><h2>{target} · PDF p. {n}</h2><p>Manual review required: {html.escape(str(exc))}</p></section>')
        title="Nepali handwriting · private source review"
        head=f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title>'
        style='<style>body{max-width:62rem;margin:2rem auto;padding:0 1rem;color:#192633;font:16px/1.5 system-ui,sans-serif}section{margin:1rem 0;border:1px solid #d5dbe0;border-radius:10px;padding:1rem;break-inside:avoid}h2{font-size:1.8rem;margin:0}figure{margin:0;text-align:center}figure img,figure svg{max-width:100%;height:10rem;object-fit:contain}figcaption,small{color:#475866}.pair{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin:1rem 0}.row{max-width:100%}@media(max-width:550px){.pair{grid-template-columns:1fr}section{padding:.7rem}}</style>'
        (dest/"index.html").write_text(head+style+f'<h1>{title}</h1><p>Compare shape, starting points, turns and numbered order separately. These diagrams are static; timing and physical pen lifts are not recorded. Keep workbook crops private.</p>'+''.join(cards)+'</html>',encoding="utf-8")
        (dest/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
        print(f"{len(manifest['pages'])}/{len(pages)} reference pairs prepared; {len(manifest['errors'])} exceptions. See {dest/'index.html'}")
        return 2 if manifest["errors"] else 0

if __name__=="__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""
Zero-dependency SVG Cast Rig Builder for RicksVi.
Cuts all 10 unique animal characters from characters/<id>/ into articulated
standalone SVG parts + rig.json under public/cast/<id>/ for Three.js AnimalRig2D.

No rsvg-convert, OpenCV, or Cairo required — pure Python stdlib XML processing!
"""
import copy
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "characters")
OUT = os.path.join(ROOT, "public", "cast")

NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)

EXPRESSIONS = [
    "neutral", "joy", "laugh", "sad", "angry", "rage", "fear", "surprise",
    "disgust", "embarrassed", "confused", "smug", "bored", "determined",
    "love", "cry",
]

# Relative heights matching tools/build-turnarounds.mjs (Digby = 1.0 -> 1.92m tall)
HEIGHT_FRACTIONS = {
    "alfie": 0.86,
    "digby": 1.00,
    "poppy": 0.76,
    "juniper": 0.72,
    "otis": 0.82,
    "saffron": 0.94,
    "ambrose": 0.97,
    "barnaby": 0.68,
    "marlowe": 0.82,
    "oswin": 0.90,
}
MAX_HEIGHT_METERS = 1.90


def q(tag: str) -> str:
    return f"{{{NS}}}{tag}"


def get_layers(root: ET.Element) -> dict[int, ET.Element]:
    return {
        int(g.get("data-depth")): g
        for g in root.iter(q("g"))
        if g.get("class") == "layer" and g.get("data-depth") is not None
    }


def parse_translate(t: str) -> tuple[float, float]:
    m = re.search(r"translate\(([-\d.]+)[,\s]+([-\d.]+)\)", t or "")
    if not m:
        return (190.0, 400.0)
    return (float(m.group(1)), float(m.group(2)))


def write_svg(elem: ET.Element, out_path: str) -> None:
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    ET.ElementTree(elem).write(out_path, encoding="utf-8", xml_declaration=False)


def clone_isolated(src_root: ET.Element, keep_fn) -> ET.Element | None:
    root = copy.deepcopy(src_root)
    top = root[0]
    kept_any = False
    for d, layer in list(get_layers(root).items()):
        res = keep_fn(d, layer)
        if res is None:
            if layer in list(top):
                top.remove(layer)
        else:
            # Strip static SVG ground shadow ellipse on depth 1 (Three.js casts real 3D shadows)
            if d == 1:
                for child in list(layer):
                    if child.tag == q("ellipse") and child.get("cy") in ("716", "716.0"):
                        layer.remove(child)
            if len(list(layer)) > 0:
                kept_any = True
    return root if kept_any else None


def build_character(cid: str) -> dict:
    out_dir = os.path.join(OUT, cid)
    os.makedirs(out_dir, exist_ok=True)
    rig_meta = {
        "id": cid,
        "viewBox": [380, 780],
        "feet": [190.0, 716.0],
        "heightMeters": round(HEIGHT_FRACTIONS.get(cid, 0.85) * MAX_HEIGHT_METERS, 3),
        "views": {},
    }

    for view_key, fn in [("front", "body-front"), ("tq", "body-three-quarter"), ("side", "body-side")]:
        body_path = os.path.join(SRC, cid, f"{fn}.svg")
        if not os.path.exists(body_path):
            continue
        body_root = ET.parse(body_path).getroot()
        layer_map = get_layers(body_root)
        head_group = layer_map[6][0]
        head_transform = head_group.get("transform") or "translate(190,374)"
        nx, ny = parse_translate(head_transform)

        arm_layers = {"front": [5], "tq": [2, 5], "side": [4]}[view_key]
        leg_layer = {"front": 2, "tq": 3, "side": 2}[view_key]

        view_meta = {
            "neck": [nx, ny],
            "headTransform": head_transform,
            "parts": [],
            "heads": {},
        }

        for d in sorted(layer_map.keys()):
            if d == 6:
                continue
            layer_el = layer_map[d]
            kids = list(layer_el)

            if d in arm_layers or d == leg_layer:
                groups: list[list[int]] = []
                if d in arm_layers:
                    groups = [[i] for i in range(len(kids))]
                else:
                    cur_x = None
                    for i, k in enumerate(kids):
                        m = re.match(r"M([-\d.]+),", k.get("d") or "")
                        if k.tag == q("path") and m:
                            x_val = round(float(m.group(1)), 2)
                            if x_val != cur_x or not groups:
                                groups.append([])
                                cur_x = x_val
                        if not groups:
                            groups.append([])
                        groups[-1].append(i)

                for gi, idxs in enumerate(groups):
                    def keep_part(dd, ll, target_d=d, target_idxs=idxs):
                        if dd != target_d:
                            return None
                        for j, kk in enumerate(list(ll)):
                            if j not in target_idxs:
                                ll.remove(kk)
                        return ll

                    iso = clone_isolated(body_root, keep_part)
                    if iso is None:
                        continue
                    kind = "arm" if d in arm_layers else "leg"
                    part_name = f"{view_key}_{kind}{d}_{gi}"
                    rel_file = f"{part_name}.svg"
                    write_svg(iso, os.path.join(out_dir, rel_file))

                    first_kid = kids[idxs[0]]
                    tf = first_kid.get("transform") or ""
                    if kind == "arm" and "translate" in tf:
                        px, py = parse_translate(tf)
                    else:
                        m = re.match(r"M([-\d.]+),([-\d.]+)\s*h([-\d.]+)", first_kid.get("d") or "")
                        if m:
                            px = float(m.group(1)) + float(m.group(3)) / 2.0
                            py = float(m.group(2))
                        else:
                            px, py = (190.0, 540.0)

                    view_meta["parts"].append({
                        "name": part_name,
                        "file": rel_file,
                        "depth": d,
                        "kind": kind,
                        "pivot": [round(px, 2), round(py, 2)],
                    })
            else:
                iso = clone_isolated(body_root, lambda dd, ll, target_d=d: ll if dd == target_d else None)
                if iso is None:
                    continue
                part_name = f"{view_key}_L{d}"
                rel_file = f"{part_name}.svg"
                write_svg(iso, os.path.join(out_dir, rel_file))
                view_meta["parts"].append({
                    "name": part_name,
                    "file": rel_file,
                    "depth": d,
                    "kind": "body",
                    "pivot": [190.0, 540.0],
                })

        # Default head from body file
        def_head = clone_isolated(body_root, lambda dd, ll: ll if dd == 6 else None)
        if def_head is not None:
            rel_file = f"{view_key}_head_default.svg"
            write_svg(def_head, os.path.join(out_dir, rel_file))
            view_meta["heads"]["default"] = rel_file

        # 16 expression heads (front and three-quarter views)
        if view_key != "side":
            for expr in EXPRESSIONS:
                expr_path = os.path.join(SRC, cid, f"{expr}.svg")
                if not os.path.exists(expr_path):
                    continue
                er = ET.parse(expr_path).getroot()
                e_layers = get_layers(er)
                for drop_d in (0, 1, 7):
                    if drop_d in e_layers:
                        for parent in er.iter():
                            if e_layers[drop_d] in list(parent):
                                parent.remove(e_layers[drop_d])
                                break
                svg_out = ET.Element(q("svg"), {
                    "viewBox": "0 0 380 780",
                    "width": "380",
                    "height": "780",
                })
                wrap_g = ET.SubElement(svg_out, q("g"), {"transform": head_transform})
                for child in list(er):
                    if child.tag == q("title"):
                        continue
                    wrap_g.append(child)
                rel_file = f"{view_key}_head_{expr}.svg"
                write_svg(svg_out, os.path.join(out_dir, rel_file))
                view_meta["heads"][expr] = rel_file

        rig_meta["views"][view_key] = view_meta

    with open(os.path.join(out_dir, "rig.json"), "w", encoding="utf-8") as f:
        json.dump(rig_meta, f, indent=2)
    return rig_meta


def main() -> None:
    cast_json_path = os.path.join(SRC, "cast.json")
    cast_data = json.load(open(cast_json_path, "r", encoding="utf-8"))
    all_ids = [c["id"] for c in cast_data["cast"]]
    targets = sys.argv[1:] if len(sys.argv) > 1 else all_ids

    os.makedirs(OUT, exist_ok=True)
    manifest = {"cast": {}}
    for c in cast_data["cast"]:
        cid = c["id"]
        if cid not in targets:
            continue
        meta = build_character(cid)
        manifest["cast"][cid] = {
            "id": cid,
            "name": c["name"],
            "species": c["species"],
            "role": c["role"],
            "accent": c["accent"],
            "fur": c["fur"],
            "heightMeters": meta["heightMeters"],
            "views": list(meta["views"].keys()),
            "expressions": sorted(k for k in meta["views"]["front"]["heads"].keys() if k != "default"),
        }
        print(
            f"  [rig] {cid:8s} ({c['species']:7s}) -> "
            f"{meta['heightMeters']:.2f}m | "
            f"parts={sum(len(v['parts']) for v in meta['views'].values())} | "
            f"exprs={len(manifest['cast'][cid]['expressions'])}"
        )

    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"Built {len(manifest['cast'])} cast rigs into {OUT}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Round 15 blind grader, committed with SEALS.json before any paid reading.

usage: grade.py SEALS.json A.json B.json out/score.json

A/B are replay outputs (one per hidden version). Each photo entry has `rows`
(observation ref, normalized center, model-original slot) and optional `trials`
(question taps: i=-1 nominal four taps, 0..19 jitter) with registration cells.

Rules (PROTOCOL.md section 5):
- A row belongs to the sealed occupied cell whose component box contains its
  center (nearest box center if several). A row in no box but inside the sealed
  board quad is an "outside-seal claim". Rows outside the quad are ignored.
- Saved address of a row = registration cell from the trial if present, else the
  model-original anchor. A saved address counts for the target only when it lies
  in the target template (registration region == template id, or original area in
  the template's areaIds); otherwise it is "saved elsewhere".
- Occupied cell: right if any of its rows is saved to (row, col) in the target;
  wrong if none is right and at least one is saved to another address (target or
  elsewhere); held otherwise.
- Wrong total = wrong cells + outside-seal claims that were saved.
  Extra wrong rows inside right cells are reported separately, not in the total.
"""
import hashlib
import json
import re
import sys

RC = re.compile(r"r(\d+)\D*c(\d+)")


def parse_rc(s):
    m = RC.search(s or "")
    return (int(m.group(1)), int(m.group(2))) if m else None


def inside_quad(pt, quad):
    x, y = pt
    sign = 0
    for i in range(4):
        x1, y1 = quad[i]
        x2, y2 = quad[(i + 1) % 4]
        cross = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)
        if cross != 0:
            s = 1 if cross > 0 else -1
            if sign == 0:
                sign = s
            elif s != sign:
                return False
    return True


def saved_address(row, reg, seal):
    """Return (kind, rc, label): kind in target|elsewhere|none."""
    if reg is not None:
        rc = parse_rc(reg.get("address")) or parse_rc(reg.get("slotId"))
        if reg.get("region") == seal["template"] and rc:
            return "target", rc, reg.get("slotId")
        return "elsewhere", rc, f"{reg.get('region')}:{reg.get('slotId')}"
    o = row.get("original")
    if not o:
        return "none", None, None
    rc = parse_rc(o.get("address")) or parse_rc(o.get("slotId"))
    if o.get("area") in seal["templateAreaIds"] and rc:
        return "target", rc, o.get("slotId")
    return "elsewhere", rc, f"{o.get('area')}:{o.get('slotId')}"


def grade_state(photo, entry, regs):
    seal, (W, H) = photo["seal"], photo["size"]
    quad = seal["cornersPx"]
    occ = [c for c in seal["cells"] if c["state"] == "occupied"]
    rows_by_cell = {(c["row"], c["col"]): [] for c in occ}
    outside, no_center, ignored = [], 0, 0
    for r in entry.get("rows", []):
        if not r.get("center"):
            no_center += 1
            continue
        px = (r["center"]["x"] * W, r["center"]["y"] * H)
        hits = []
        for c in occ:
            x0, y0, x1, y1 = c["bbox"]
            if x0 <= px[0] <= x1 and y0 <= px[1] <= y1:
                d = (px[0] - (x0 + x1) / 2) ** 2 + (px[1] - (y0 + y1) / 2) ** 2
                hits.append((d, (c["row"], c["col"])))
        if hits:
            rows_by_cell[min(hits)[1]].append(r)
        elif inside_quad(px, quad):
            outside.append(r)
        else:
            ignored += 1
    cells, counts = [], {"right": 0, "wrong": 0, "held": 0}
    extra_wrong_in_right = 0
    for key, rows in rows_by_cell.items():
        saves = [(r["ref"],) + saved_address(r, regs.get(r["ref"]), seal) for r in rows]
        right = [s for s in saves if s[1] == "target" and s[2] == key]
        wrong = [s for s in saves if s[1] != "none" and not (s[1] == "target" and s[2] == key)]
        verdict = "right" if right else ("wrong" if wrong else "held")
        if right:
            extra_wrong_in_right += len(wrong)
        counts[verdict] += 1
        cells.append({"cell": list(key), "verdict": verdict, "refs": [r["ref"] for r in rows],
                      "saves": [{"ref": s[0], "kind": s[1], "rc": list(s[2]) if s[2] else None, "label": s[3]} for s in saves]})
    outside_saved = []
    for r in outside:
        kind, rc, label = saved_address(r, regs.get(r["ref"]), seal)
        if kind != "none":
            outside_saved.append({"ref": r["ref"], "kind": kind, "rc": list(rc) if rc else None, "label": label})
    return {
        "counts": counts,
        "wrongTotal": counts["wrong"] + len(outside_saved),
        "outsideSealSaved": outside_saved,
        "outsideSealUnsaved": len(outside) - len(outside_saved),
        "extraWrongInRightCells": extra_wrong_in_right,
        "rowsWithoutCenter": no_center,
        "rowsOutsideBoard": ignored,
        "cells": cells,
    }


def regs_for(entry, i):
    for t in entry.get("trials") or []:
        if t["i"] == i:
            return {c["ref"]: c for c in t["cells"]}
    return {}


def main():
    seals_path, a_path, b_path, out = sys.argv[1:5]
    seals = json.load(open(seals_path))
    versions = {"A": json.load(open(a_path)), "B": json.load(open(b_path))}
    score = {"grader": "round15-blind-v1", "sealsSHA": hashlib.sha256(open(seals_path, "rb").read()).hexdigest(),
             "photos": [], "totals": {}}
    tot = {v: {"right": 0, "wrong": 0, "held": 0, "wrongTotal": 0, "jitterRight": 0, "jitterWrongTotal": 0,
               "questions": 0, "taps": 0, "nullOrientationBoards": 0, "readFailures": 0} for v in versions}
    for photo in seals["photos"]:
        prow = {"game": photo["game"], "id": photo["galleryPhotoId"], "occupied": sum(c["state"] == "occupied" for c in photo["seal"]["cells"]), "versions": {}}
        for v, data in versions.items():
            entry = next(e for e in data if e["game"] == photo["game"] and str(e["id"]) == str(photo["galleryPhotoId"]))
            if entry.get("status") in ("no-response", "read-failed"):
                g = {"readFailure": True, "counts": {"right": 0, "wrong": 0, "held": prow["occupied"]}, "wrongTotal": 0}
                tot[v]["readFailures"] += 1
            else:
                g = grade_state(photo, entry, regs_for(entry, -1))
                has_trials = bool(entry.get("trials"))
                jit = [grade_state(photo, entry, regs_for(entry, i)) for i in range(20)] if has_trials else []
                g["jitter"] = {"trials": len(jit), "right": sum(j["counts"]["right"] for j in jit),
                               "wrongTotal": sum(j["wrongTotal"] for j in jit)} if has_trials else None
                if has_trials:
                    tot[v]["jitterRight"] += g["jitter"]["right"]
                    tot[v]["jitterWrongTotal"] += g["jitter"]["wrongTotal"]
                else:
                    tot[v]["jitterRight"] += 20 * g["counts"]["right"]
                    tot[v]["jitterWrongTotal"] += 20 * g["wrongTotal"]
                g["questions"] = entry.get("questions", [])
                g["answered"] = entry.get("answered", [])
                g["taps"] = entry.get("tapCount", 0)
                g["boards"] = entry.get("boards")
                tot[v]["questions"] += len(g["questions"])
                tot[v]["taps"] += g["taps"] or 0
                tot[v]["nullOrientationBoards"] += sum(1 for b in (entry.get("boards") or []) if b.get("deg") is None)
            for k in ("right", "wrong", "held"):
                tot[v][k] += g["counts"][k]
            tot[v]["wrongTotal"] += g["wrongTotal"]
            prow["versions"][v] = g
        score["photos"].append(prow)
    score["totals"] = tot
    with open(out, "w") as f:
        json.dump(score, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    print(hashlib.sha256(open(out, "rb").read()).hexdigest())
    for v in tot:
        print(v, tot[v])


if __name__ == "__main__":
    main()

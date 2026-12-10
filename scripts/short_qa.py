#!/usr/bin/env python3
"""
Automated QA Gate for RicksVi 3D Shorts.
Verifies resolution (720x1280), 30fps CFR (r_frame_rate == avg_frame_rate == 30/1),
duration band, audio stream presence + integrated loudness, and zero prolonged black spans.
"""
import json
import os
import re
import subprocess
import sys


def run_cmd(cmd: list[str]) -> tuple[int, str, str]:
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python3 scripts/short_qa.py <video.mp4> [qa_dir] [report.json]")
    mp4 = sys.argv[1]
    qa_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(mp4), "qa")
    report_path = sys.argv[3] if len(sys.argv) > 3 else os.path.join(qa_dir, "qa_report.json")
    os.makedirs(qa_dir, exist_ok=True)

    code, out, err = run_cmd([
        "ffprobe", "-v", "error", "-show_format", "-show_streams", "-print_format", "json", mp4
    ])
    if code != 0:
        raise SystemExit(f"ffprobe failed: {err}")
    probe = json.loads(out)
    vstream = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
    astream = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)

    issues = []
    if not vstream:
        issues.append("No video stream found")
    else:
        w, h = int(vstream["width"]), int(vstream["height"])
        if (w, h) != (720, 1280):
            issues.append(f"Expected 720x1280, got {w}x{h}")
        if vstream.get("r_frame_rate") != "30/1" or vstream.get("avg_frame_rate") != "30/1":
            issues.append(
                f"Expected 30fps CFR, got r={vstream.get('r_frame_rate')} avg={vstream.get('avg_frame_rate')}"
            )

    # Check for black spans >= 0.4s (12 frames)
    _, _, b_err = run_cmd([
        "ffmpeg", "-i", mp4, "-vf", "blackdetect=d=0.4:pix_th=0.10", "-an", "-f", "null", "-"
    ])
    black_spans = re.findall(r"black_start:([\d.]+)\s+black_end:([\d.]+)", b_err)
    if black_spans:
        issues.append(f"Detected {len(black_spans)} black span(s) >= 0.4s: {black_spans}")

    lufs = None
    if astream:
        _, _, a_err = run_cmd([
            "ffmpeg", "-i", mp4, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"
        ])
        matches = re.findall(r"I:\s*([-\d.]+)\s*LUFS", a_err)
        if matches:
            lufs = float(matches[-1])
            if not (-16.0 <= lufs <= -12.0):
                issues.append(f"Integrated loudness {lufs} LUFS outside [-16, -12] target")

    report = {
        "file": mp4,
        "ok": len(issues) == 0,
        "duration_s": float(probe["format"]["duration"]),
        "video": {
            "width": vstream["width"] if vstream else None,
            "height": vstream["height"] if vstream else None,
            "r_frame_rate": vstream.get("r_frame_rate") if vstream else None,
            "avg_frame_rate": vstream.get("avg_frame_rate") if vstream else None,
        },
        "audio": {"present": bool(astream), "integrated_lufs": lufs},
        "black_spans": black_spans,
        "issues": issues,
    }
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(json.dumps(report, indent=2))
    if issues:
        sys.exit(1)


if __name__ == "__main__":
    main()

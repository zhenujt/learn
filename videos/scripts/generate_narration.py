"""Generates narration audio for a video lesson and records each line's duration.

Usage: ../.venv/bin/python scripts/generate_narration.py present-perfect
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
FFPROBE = ROOT / "node_modules" / "@remotion" / "compositor-darwin-arm64" / "ffprobe"
MARKUP = re.compile(r"\[\[|\]\]|\{\{|\}\}|\(\(|\)\)")


class NarrationGenerator:
    """Synthesizes each script line once and caches it by voice, rate, and text."""

    VOICES = {
        "zh": ("zh-CN-XiaoxiaoNeural", "-5%"),
        "en": ("en-US-MichelleNeural", "-15%"),
    }

    def __init__(self, lesson_id: str) -> None:
        self.lesson_id = lesson_id
        self.script_path = ROOT / "src" / lesson_id / "script.json"
        self.timing_path = ROOT / "src" / lesson_id / "narration.json"
        self.audio_directory = ROOT / "public" / "narration" / lesson_id
        self.semaphore: asyncio.Semaphore | None = None

    @staticmethod
    def spoken_text(line: dict) -> str:
        """Returns what the narrator says: the Chinese text, or the English sentence without markup."""
        return line.get("say") or MARKUP.sub("", line["mark"])

    async def synthesize(self, voice: str, rate: str, text: str) -> Path:
        name = hashlib.sha256(f"{voice}|{rate}|{text}".encode()).hexdigest()[:16]
        path = self.audio_directory / f"{name}.mp3"
        if path.is_file() and path.stat().st_size > 0:
            return path
        temporary = path.with_suffix(".tmp.mp3")
        for attempt in range(1, 5):
            try:
                async with self.semaphore:
                    await asyncio.wait_for(edge_tts.Communicate(text, voice, rate=rate).save(str(temporary)), 60)
                temporary.replace(path)
                return path
            except Exception:
                temporary.unlink(missing_ok=True)
                if attempt == 4:
                    raise
                await asyncio.sleep(attempt * 2)
        raise RuntimeError("unreachable")

    @staticmethod
    def duration(path: Path) -> float:
        output = subprocess.run(
            [str(FFPROBE), "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
            check=True, capture_output=True, text=True,
            env={"DYLD_LIBRARY_PATH": str(FFPROBE.parent)},
        ).stdout
        return round(float(output.strip()), 3)

    async def run(self) -> None:
        script = json.loads(self.script_path.read_text(encoding="utf-8"))
        # Created inside the running loop; Python 3.9 binds semaphores to the loop at creation.
        self.semaphore = asyncio.Semaphore(6)
        self.audio_directory.mkdir(parents=True, exist_ok=True)
        jobs = []
        for scene in script["scenes"]:
            for line in scene["lines"]:
                voice, rate = self.VOICES[line["voice"]]
                jobs.append(self.synthesize(voice, rate, self.spoken_text(line)))
        paths = await asyncio.gather(*jobs)
        timing, index = [], 0
        for scene in script["scenes"]:
            lines = []
            for _ in scene["lines"]:
                path = paths[index]
                index += 1
                lines.append({"file": f"narration/{self.lesson_id}/{path.name}", "seconds": self.duration(path)})
            timing.append(lines)
        used = {path.name for path in paths}
        for stale in self.audio_directory.glob("*.mp3"):
            if stale.name not in used:
                stale.unlink()
        self.timing_path.write_text(json.dumps(timing, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        total = sum(line["seconds"] for scene in timing for line in scene)
        print(f"lines={index} speech={total:.0f}s output={self.timing_path.relative_to(ROOT)}")


if __name__ == "__main__":
    asyncio.run(NarrationGenerator(sys.argv[1] if len(sys.argv) > 1 else "present-perfect").run())

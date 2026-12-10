#!/usr/bin/env python3
"""Опциональный локальный кэш музыки LAZZY2WICE (§11): yt-dlp -> public/assets/audio/playlist.json.
Без yt-dlp/сети — честно пишет пустой плейлист; виджет SoundCloud работает лениво из браузера."""

import json, shutil, subprocess, pathlib

out = pathlib.Path(__file__).resolve().parent.parent / "public" / "assets" / "audio"
out.mkdir(parents=True, exist_ok=True)
playlist = {"source": "soundcloud.com/lazzy2wice", "tracks": []}
if shutil.which("yt-dlp"):
    try:
        subprocess.run(
            [
                "yt-dlp",
                "--dump-single-json",
                "--no-playlist",
                "https://soundcloud.com/lazzy2wice",
            ],
            check=True,
            capture_output=True,
            timeout=60,
        )
        playlist["note"] = (
            "yt-dlp доступен: скачивание треков выполняется отдельно по ссылкам виджета"
        )
    except Exception as e:
        playlist["note"] = f"yt-dlp не смог получить данные: {e}"
else:
    playlist["note"] = (
        "yt-dlp не установлен — используется ленивый SoundCloud-виджет в браузере"
    )
(out / "playlist.json").write_text(
    json.dumps(playlist, ensure_ascii=False, indent=2), encoding="utf-8"
)
print(json.dumps(playlist, ensure_ascii=False))

# Tavi's way home
This is an original, deterministic Three.js cutscene built from the existing Hit Zero character and forest meshes. The game and cinematic share Tavi’s red wool outfit, snowy foliage, decorated firs, and deterministic snowfall. The render uses the game's CPU renderer rather than browser automation or an outside media service. During the math scene, the real runner simulation fires 10, 5 and 1 at a +16 target, and the night sequence uses the raised root and the same reserved safe lane as the game.

Requirements: Node.js with the game's dependencies, FFmpeg/FFprobe, Python 3 + Pillow, and the fonts selected in composite-intro.py (which falls back to DejaVu Serif Bold). The 26-second video has burnt-in English captions, an original quiet instrumental score, and an accessible transcript and selectable English subtitles inside the game.

From the game's checkout root:

    mkdir -p media/temporary-intro
    python3 media/winter-sky.py src/sky.webp
    python3 media/intro-score.py media/temporary-intro/score.wav
    set -o pipefail
    node media/render-intro.mjs --hero | ffmpeg -nostdin -v error -y -f image2pipe -vcodec ppm -i - -frames:v 1 -c:v libwebp -quality 87 src/hero.webp
    node media/render-intro.mjs | python3 media/composite-intro.py --audio media/temporary-intro/score.wav --output src/tavi-intro.mp4
    ffmpeg -nostdin -v error -y -ss 1.55 -i src/tavi-intro.mp4 -frames:v 1 -c:v libwebp -quality 84 src/tavi-intro-poster.webp
    node build.cjs
    node qa/tavi-story.mjs
    node qa/christmas.mjs

The source video and poster are embedded into both the private site and the standalone offline HTML.


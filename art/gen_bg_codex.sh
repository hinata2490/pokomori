#!/usr/bin/env bash
# きせかえ背景を Codex で生成（Gemini は使わない）
cd "$(dirname "$0")"
PY="/c/Users/kyada/Documents/New project/history-channel-codex/scripts/codex_image.py"
STYLE="Wide 16:9 background illustration for a gentle Japanese casual puzzle game, matching the soft flat kawaii style of the reference character sheet (simple rounded shapes, soft pastel colors, thin outlines in a darker shade of each color, never black). No characters, no animals, no text, no frames, no panels or rectangles. The center must be calm, open and low-contrast because a game board sits on top; keep details near the edges and corners."
gen(){ [ -f "cx_$1.png" ] && { echo "$1: skip"; return; }
  timeout 900 python "$PY" --out "C:/Users/kyada/simple-game-protos/art/cx_$1.png" --prompt "$STYLE Theme: $2" --ref "C:/Users/kyada/simple-game-protos/art/sheet_v2.png" --size 1536x1024 > "cx_$1.log" 2>&1; echo "$1: $(tail -1 cx_$1.log)"; }
gen beach "a sunny seaside: pale turquoise sky and sea with soft round clouds in the upper part, a gentle white wave line, soft sand below, tiny shells, starfish and a palm leaf only near the corners."
gen sakura "spring cherry blossoms: soft pink sakura trees at the edges, petals drifting, pale cream-pink sky, gentle green hills."
gen snow "a quiet snowy day: pale blue sky, soft snowy hills, round snow-covered pine trees at the edges, gently falling snowflakes, cozy."
gen sweets "a candy land: pastel cream background with cookies, macarons, lollipops, cream puffs and whipped-cream clouds around the edges."
gen night "a gentle cozy night: soft indigo-to-violet sky, a round smiling-free moon in a top corner, small twinkling stars, rounded hills and a few glowing lanterns near the bottom edge, calm and not scary."
gen autumn "autumn: warm maple and ginkgo trees with orange, red and yellow leaves at the edges, falling leaves, soft peach sky, acorns near the corners."
gen clouds "above the clouds: soft pastel sky with fluffy cotton clouds forming a floor, a faint rainbow arc near the top, tiny sparkles, dreamy and airy."
echo ALLDONE

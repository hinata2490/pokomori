#!/usr/bin/env bash
# きせかえ背景を生成（キャラ絵 sheet_v2.png と同じ絵柄に寄せる）
cd "$(dirname "$0")"
STYLE="Wide 16:9 background illustration for a gentle Japanese casual puzzle game. Match the soft flat kawaii style of the reference character sheet: simple rounded shapes, soft pastel-yet-warm colors, thin outlines in a slightly darker shade of each color (never black), minimal shading, calm and cute. No characters, no animals, no text, no UI, no frames. The center area must be calm, low-contrast and uncluttered because a game board sits on top of it; put the details near the edges and corners."
gen(){ python gen.py "bg_$1.png" "$STYLE Theme: $2" sheet_v2.png > "bg_$1.log" 2>&1; echo "$1: $(tail -1 bg_$1.log)"; }
gen forest "a soft green forest clearing with round trees and little mushrooms at the edges, dappled warm sunlight, pale mint-green open center."
gen beach "a sunny seaside: pale turquoise sea and sky on the top, soft sand in the lower area with tiny shells and starfish at the corners, gentle waves."
gen snow "a quiet snowy day: soft pale blue sky, snowy hills, round snow-covered trees at the edges, gently falling snowflakes."
gen sakura "spring cherry blossoms: soft pink sakura trees at the edges, petals drifting, pale cream-pink sky, gentle hills."
gen sweets "a candy land: pastel cream background with cookies, macarons, lollipops and whipped cream clouds around the edges."
gen night "a gentle night sky: soft indigo-to-violet gradient, round moon at the top corner, twinkling small stars, silhouettes of rounded hills at the bottom, cozy and not scary."
echo ALLDONE

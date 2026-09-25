#!/bin/sh
# おためし版（itch.io用）を gattai-trial/ に書き出して zip にする
set -e
cd "$(dirname "$0")"
rm -rf gattai-trial && mkdir -p gattai-trial/img2
{ printf '<!doctype html>\n<html lang="ja" data-trial="1">\n'; cat gattai/index.html; } > gattai-trial/index.html
cp gattai/core.js gattai-trial/
cp gattai/img2/c*.png gattai-trial/img2/
rm -f pokomori-trial.zip
python -c "import shutil;shutil.make_archive('pokomori-trial','zip','gattai-trial')"
ls -la gattai-trial pokomori-trial.zip

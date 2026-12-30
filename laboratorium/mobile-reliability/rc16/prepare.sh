#!/bin/bash
# Optional, connected preparation only. ASR, TTS and scoring need no network.
set -euo pipefail
: "${M:?Point M at the lab models directory}"
here=$PWD
mkdir -p "$M/r2"
cd "$M/r2"
python3 -m pip install --target pip piper-tts==1.9.3 onnxruntime==1.32.0
for ext in onnx onnx.json; do
  curl -fsSL "https://huggingface.co/rhasspy/piper-voices/resolve/main/pl/pl_PL/darkman/medium/pl_PL-darkman-medium.$ext" -o "pl.$ext"
done
for file in tiny-decoder.int8.onnx tiny-encoder.int8.onnx tiny-tokens.txt; do
  curl -fsSL "https://huggingface.co/csukuangfj/sherpa-onnx-whisper-tiny/resolve/65176e2deb88badc814a94058666cadccc29b61c/$file" -o "$file"
done
curl -fsSL https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-pl_PL-darkman-medium.tar.bz2 -o pl.tar.bz2
sha256sum -c "$here/results/assets.sha256"
tar xjf pl.tar.bz2

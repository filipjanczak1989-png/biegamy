#!/bin/bash
set -eu
mkdir -p results
for n in "$@"; do
  python3 asr.py "$n" >results/$n.jsonl
  python3 asr.py "$n" restart >results/$n-restart.jsonl
done

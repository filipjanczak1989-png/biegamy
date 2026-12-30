#!/bin/bash
set -eu
export PYTHONPATH="$M/transformers-312d00aad03056da5ae56c1302b5db594b92e711/src:$M/codec:$PYTHONPATH"
python3 zonos.py >results/zonos.jsonl

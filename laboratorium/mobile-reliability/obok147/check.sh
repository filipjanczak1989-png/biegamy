set -eu
cp astra.mjs "$LAB/wieslaw-lab/obok/astra.test.mjs"
node --test --test-force-exit --test-reporter=spec "$LAB/wieslaw-lab/obok/astra.test.mjs"

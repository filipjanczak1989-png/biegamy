set -eu
node stage.mjs ../../../ "$1" change
node stage.mjs "$2" "$1" rollback
node stage.mjs ../../../ "$1" return

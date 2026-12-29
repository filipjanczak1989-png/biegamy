#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${KOTLIN_LIB:?compiler + JDBC jars}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
job=$tmp; source ./engine.sh
java -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -jvm-target 17 -classpath "$KOTLIN_LIB/kotlin-stdlib.jar" core/*.kt "$job"/engine/*.kt tests/*.kt -d "$tmp/tests.jar"
java -cp "$tmp/tests.jar:$KOTLIN_LIB/*" run.biegamy.nr04.JournalTestKt "$tmp/run.sqlite"
node tests/contract.mjs "$tmp/run.sqlite.v1"

#!/bin/bash
set -eu
cd "$(dirname "$0")"
: "${KOTLIN_LIB:?Kotlin compiler 2.1.21}"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
base=8a5342b3cf68cd697191dd15c31be3d0682db7b8
git -C ../.. archive "$base" native-run |tar -x -C "$d"
ln -s "$PWD/../../one" "$d/one"
find "$d"/native-run/android/{silnik,dziennik,wysylka,odtworz}/src -name '*.kt' >"$d/files"
[ ! -f Crash.kt ] || echo Crash.kt >>"$d/files"
java -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -jvm-target 17 -classpath "$KOTLIN_LIB/kotlin-stdlib.jar" @"$d/files" -d "$d/qa.jar"
cp="$d/qa.jar:$KOTLIN_LIB/kotlin-stdlib.jar"
if [[ -n ${SAVE_JAR:-} ]];then cp "$d/qa.jar" "$SAVE_JAR";fi
java -Xmx192m -cp "$cp" CrashKt "$d/isolated" >wyniki/crash.log
python3 limit.py "$cp" "$d/full" >>wyniki/crash.log
if [[ ${ONLY_CRASH:-} == 1 ]];then exit;fi
for cls in SamokontrolaKt SamokontrolaZapisuKt;do java -Xmx256m -cp "$cp" "$cls" >"wyniki/$cls.log";done
node "$d/native-run/zgodnosc/synchro.mjs" "$cp" 6 wyniki/sync.json >wyniki/sync.log

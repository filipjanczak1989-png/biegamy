"""Run in the NR-04 lab directory with Python 3 and curl."""
import hashlib
from pathlib import Path
import subprocess

checks = {path: digest for digest, path in
          (line.split() for line in Path('tools.sha256').read_text().splitlines())}

def fetch(url, name):
    path = Path(name)
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        subprocess.run(['curl', '-fsSL', '--retry', '2', url, '-o', name + '.part'], check=True)
        Path(name + '.part').replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != checks[name]:
        raise ValueError('Niezgodny plik ' + name)

modules = [('org/jetbrains/kotlin', name, '2.1.21') for name in
           ['kotlin-compiler-embeddable', 'kotlin-stdlib', 'kotlin-daemon-embeddable', 'kotlin-script-runtime']]
modules += [
    ('org/jetbrains/kotlin', 'kotlin-reflect', '1.6.10'),
    ('org/jetbrains/intellij/deps', 'trove4j', '1.0.20200330'),
    ('org/jetbrains/kotlinx', 'kotlinx-coroutines-core-jvm', '1.8.0'),
    ('org/jetbrains', 'annotations', '13.0'),
    ('org/xerial', 'sqlite-jdbc', '3.49.1.0'),
    ('org/slf4j', 'slf4j-api', '2.0.16')]
for group, name, version in modules:
    fetch(f'https://repo.maven.apache.org/maven2/{group}/{name}/{version}/{name}-{version}.jar',
          f'deps/jars/{name}.jar')
fetch('https://dl.google.com/dl/android/maven2/com/android/tools/r8/8.9.35/r8-8.9.35.jar', 'deps/r8.jar')

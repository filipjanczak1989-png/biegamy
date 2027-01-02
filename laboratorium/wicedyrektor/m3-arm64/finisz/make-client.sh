set -eu
sed '/^ const end=Date.now()/,$d' lab/client.mjs
cat finisz/windows.js
sed -n '/^ for(const \[j,u\] of users.entries())/,$p' lab/client.mjs

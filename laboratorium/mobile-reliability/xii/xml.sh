set -eu
cp xml.mjs "$q/"
(cd "$q"; node xml.mjs > xml.json)
sed -e '1i import xml from "./xml.json" with {type:"json"}' -e 's/const body=file/const body=xml[k]??file/' routes.mjs > "$q/xml-routes.mjs"
node --test --test-reporter=spec --test-name-pattern='^(gpx|tcx)$' "$q/xml-routes.mjs" >logs/xml.log 2>&1

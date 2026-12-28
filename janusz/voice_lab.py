from probe import *

mock = """window.starts=0;window.said=[]
window.SpeechRecognition=class {
 static async available(){return 'available'}
 set processLocally(x){this.local=x} get processLocally(){return this.local}
 start(track){window.r=this;window.track=track;starts++;this.onstart()}
 abort(){}
}
speechSynthesis.getVoices=()=>[{voiceURI:'test',localService:true,lang:'pl-PL',name:'PL'}]
window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
speechSynthesis.speak=u=>{window.u=u;said.push(u.text);u.onstart();window.began=true}
speechSynthesis.cancel=()=>{}
window.feed=final=>{const a=[{transcript:final?'Co mam jutro w planie?':'Co mam'}];a.isFinal=final;r.onresult({results:[a]});if(final)r.onend()}
"""
variants = {
    "clean": None,
    "auto": ("auto.checked=!!kompakt", "auto.checked=false"),
    "tts": ("syn.speak(u)", "void u"),
    "partial": ("a=>a.isFinal", "a=>false"),
    "double": (
        "wyslij.click()",
        'wyslij.click();setTimeout(()=>{pole.value="Co mam jutro w planie?";wyslij.click()},900)',
    ),
    "loop": None,
}


def trial(b, url, name, row):
    p = b.new_page()
    p.set_default_timeout(12000)
    p.add_init_script(mock)

    def intercept(route):
        response = route.fetch()
        a, z = variants[name]
        src = response.text()
        row["edits"] = src.count(a)
        route.fulfill(response=response, body=src.replace(a, z))

    if variants[name]:
        p.route("**/mowa.mjs*", intercept)
    sent = []
    received = []

    def request(r):
        return (
            r.url.endswith("/v1")
            and r.method == "POST"
            and r.post_data_json.get("typ") == "czeslaw"
        )

    p.on(
        "request",
        lambda r: (
            sent.append(r.post_data_json["q"].get("tekst")) if request(r) else None
        ),
    )
    p.on(
        "response", lambda r: received.append(r.status) if request(r.request) else None
    )
    row.update(sent=sent, received=received)
    p.goto(url)
    login(p, "Filip", "Zawodnik")
    p.locator(".pf-nav").get_by_text("Wiesław", exact=True).click()
    if name == "loop":
        p.get_by_role("button", name="Ustawienia rozmowy").click()
        p.get_by_text("Rozpocznij rozmowę swobodną", exact=True).click()
    else:
        p.locator(".cz-glos button").click()
    for _ in range(100):
        if p.evaluate("starts===1"):
            break
        p.wait_for_timeout(100)
    if not p.evaluate("starts===1"):
        raise ValueError("brak startu")
    row["live"] = p.evaluate("track.readyState==='live'")
    row["signal"] = p.evaluate(
        """async()=>{const c=new AudioContext(),a=c.createAnalyser();c.createMediaStreamSource(new MediaStream([track])).connect(a);await c.resume();let found=false,v=new Float32Array(2048);for(let n=0;n<75&&!found;n++){await new Promise(r=>setTimeout(r,35));a.getFloatTimeDomainData(v);found=v.some(x=>x!==0)}await c.close();return found}"""
    )
    p.evaluate("feed(false)")
    field = p.locator(".cz-pisz input")
    row["partial"] = field.input_value()
    row["early"] = len(sent)
    p.evaluate("feed(true)")
    p.wait_for_timeout(3200)
    row.update(
        tts=p.evaluate("said"),
        start=p.evaluate("!!window.began"),
        answer=(
            p.locator(".cz-dymek").last.inner_text()
            if p.locator(".cz-dymek").count()
            else ""
        ),
    )
    row["end"] = p.evaluate("()=>{if(window.u){u.onend();return true}return false}")
    for _ in range(50):
        if name != "loop" or p.evaluate("starts>=2"):
            break
        p.wait_for_timeout(100)
    p.wait_for_timeout(500)
    row["starts"] = p.evaluate("starts")
    good = (
        row["live"]
        and row["signal"]
        and row["partial"] == "Co mam"
        and not row["early"]
        and sent == ["Co mam jutro w planie?"]
        and received == [200]
        and len(row["tts"]) == 1
        and row["tts"][0].strip()
        and row["start"]
        and row["end"]
        and row["starts"] == (2 if name == "loop" else 1)
        and row["answer"].strip()
        and row["answer"] != sent[0]
    )
    row["status"] = (
        "BLOCKED"
        if variants[name] and not row.get("edits")
        else "PASS" if good else "FAIL"
    )
    p.context.close()


if __name__ == "__main__":
    root = Path(sys.argv[1])
    out = Path(sys.argv[2])
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    data = {}
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(
            executable_path=os.getenv("BM_CHROMIUM"),
            args=[
                "--use-fake-device-for-media-stream",
                "--use-fake-ui-for-media-stream",
            ],
        )
        for name in sys.argv[3:] or variants:
            row = data[name] = dict(sha=sha, physical="NOT TESTED")
            try:
                trial(b, url, name, row)
            except Exception as e:
                row.update(status="BLOCKED", error=str(e)[:300])
            put(out, data)
        b.close()
    verify(root, sha)

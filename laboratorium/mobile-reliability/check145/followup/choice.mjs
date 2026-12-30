  const button=page.getByRole('button',{name:pick==='whole'?/^Cały bieg,/:/^Suma okrążeń,/})
  assert.equal(await button.count(),1)
  obs.choice=await button.innerText()
  await button.click()
  await page.waitForFunction(()=>!document.querySelector('input[type=file]').disabled,undefined,{timeout:6000})
  assert.ok(sent)
  await x.restart()
  const s=await x.wejdz('ola')
  obs.replay=(await x.s.post('zapiszGpx',sent,s)).s
  const entries=(await x.s.ok('treningi',{},s)).wpisy
  obs.saved=entries.map(({metry,czas,ruch,utc,wPlikuCm,segmenty})=>({metry,czas,ruch,utc,wPlikuCm,segmenty}))
  delete obs.preview
  console.log('CHOICE',JSON.stringify(obs))
  const [whole,laps,seconds,lapSeconds]=expected[n]
  const full=pick==='whole',other=full?laps:whole
  assert.equal(obs.http,200);assert.equal(obs.replay,200)
  assert.equal(entries.length,1)
  const [w]=entries
  assert.equal(w.metry,full?whole:laps)
  assert.equal(w.czas,full?seconds:lapSeconds)
  assert.equal(w.utc,Date.UTC(2026,0,10,5,!full&&n===1?21:15))
  if(whole!==laps)assert.equal(w.wPlikuCm,other*100)
 })
}

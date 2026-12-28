const {laboratorium}=await import('./rc2.mjs')
const lab=laboratorium(process.env.LOCALAPPDATA,true,'produkt',false,false,process.argv.includes('--kandydat'),false,false,console.log)
try{await lab.otworz()}finally{await lab.zatrzymaj()}

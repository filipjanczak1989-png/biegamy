package run.biegamy.nr04

// Port dla głównej ramki zaufanego hosta. Bez WebView i bez dostępu do trasy.
// Host serializuje wywołania na wątku usługi i zwraca odpowiedź dopiero po commit.
class Most1(private val localMain:()->Boolean,private val perform:(String,String?)->Map<String,Any?>) {
    fun call(fields:Map<String,Any?>):Map<String,Any?> {
        val no=mapOf("v" to 1,"ok" to false,"powod" to "odmowa")
        if(!localMain()||fields["v"]!=1)return no
        val op=fields["typ"] as? String?:return no
        val allowed=when(op){
            "stan","pauza","wznow","okrazenie","zakoncz","sesje"->setOf("typ","v")
            "start"->setOf("typ","v","rodzaj","plan")
            "wznowPrzerwana","zakonczPrzerwana","wycofaj"->setOf("typ","v","sesja")
            else->return no
        }
        if(fields.keys!=allowed)return no
        if(op=="start"&&(fields["plan"]!=null||fields["rodzaj"]!="Spokojny bieg"))return no
        val id=fields["sesja"] as? String
        if("sesja" in allowed&&(id==null||!id.matches(Regex("[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}"))))return no
        return try{
            val result=perform(op,id)
            val key=if(op=="sesje")"sesje" else "stan"
            if(result.keys!=setOf(key))no else mapOf("v" to 1,"ok" to true,key to result[key])
        }catch(_:Exception){no}
    }
}

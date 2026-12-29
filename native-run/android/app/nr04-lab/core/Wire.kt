package run.biegamy.nr04

import java.util.zip.CRC32

// Closed fields only. Inputs are generated natively and validated, no free text.
internal fun lineV1(owner:String,id:String,e:Event,prev:Event?):String {
    require(owner.matches(Regex("[a-f0-9]{64}")) && java.util.UUID.fromString(id).toString()==id)
    val t=e.total
    val utc=e.stamp.utc
    val fields=when(e.op){
        Op.START->""""typ":"start","utc":$utc,"wlasciciel":"$owner","uruchomienie":"b${e.stamp.boot}","rodzaj":"Spokojny bieg","plan":null,"aplikacja":"nr04-lab""""
        Op.FIX->e.fix!!.let{""""typ":"polozenie","lat":${it.lat},"lon":${it.lon},"dokl":${it.accuracy}"""}
        Op.TICK,Op.GAP->""""typ":"takt""""
        Op.PAUSE->""""typ":"pauza""""
        Op.RESUME->""""typ":"wznow""""
        Op.LAP->""""typ":"okrazenie""""
        Op.RECOVER->{
            val p=requireNotNull(prev)
            val restart=p.stamp.boot!=e.stamp.boot
            val reason=if(restart)"restart" else "proces"
            val clock=if(restart)"utc" else "monotoniczny"
            """"typ":"przerwa","od":${p.total},"do":$t,"powod":"$reason","zegar":"$clock""""
        }
        Op.FINISH->""""typ":"zakoncz","utc":$utc"""
    }
    val json="""{"v":1,"sesja":"$id","nr":${e.seq},"t":$t,$fields}"""
    val crc=CRC32().apply{update(json.toByteArray())}.value.toString(16).padStart(8,'0')
    return "$crc $json\n"
}

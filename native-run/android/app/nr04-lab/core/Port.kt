package run.biegamy.nr04

// Internal Kotlin only. Owner and verifier are bound by the authenticated native host.
class Port(private val journal:Journal,private val now:()->Stamp,private val visible:()->Boolean,
           private val receipt:(String,String,Long)->Boolean={_,_,_->false}) {
    val version=1
    fun capabilities()=setOf("gps","offline","lap","recovery","pending")
    fun getSessionState()=journal.current()
    fun getPendingSessions()=journal.pending()
    internal fun getPendingEvents(id:String,after:Long):List<Event>{
        require(journal.state(id).phase==Phase.PENDING)
        return journal.page(id,after)
    }
    fun startSession():State {check(visible());return journal.start(now())}
    private fun command(id:String,seq:Long,op:Op)=journal.append(id,op,now(),expected=seq)
    fun pauseSession(id:String,seq:Long)=command(id,seq,Op.PAUSE)
    fun resumeSession(id:String,seq:Long):State {check(visible());return command(id,seq,Op.RESUME)}
    fun finishSession(id:String,seq:Long)=command(id,seq,Op.FINISH)
    fun lap(id:String,seq:Long)=command(id,seq,Op.LAP)
    fun recoverSession(id:String,seq:Long):State {check(visible());return command(id,seq,Op.RECOVER)}
    fun acknowledgeSync(id:String,seq:Long)=journal.ack(id,seq,receipt)
}

class Cues {
    private data class Cue(val text:String,val priority:Int,val until:Long)
    private val items=mutableListOf<Cue>()
    fun offer(text:String,priority:Int,until:Long) {
        items.removeAll{it.text==text}
        items.add(Cue(text,priority,until))
        items.sortByDescending{it.priority}
        if(items.size>4)items.removeAt(4)
    }
    fun take(now:Long):String? {
        items.removeAll{it.until<=now}
        return if(items.isEmpty())null else items.removeAt(0).text
    }
    fun clear()=items.clear()
}
// GATT Heart Rate Measurement (0x2A37). No scan, pairing or permissions in this build.
fun heartRate(bytes:ByteArray):Int? {
    if(bytes.size<2)return null
    val flags=bytes[0].toInt()
    if(flags and 6==4)return null
    val low=bytes[1].toInt() and 255
    val value=if(flags and 1==0)low else if(bytes.size>=3)low+((bytes[2].toInt() and 255) shl 8) else return null
    return value.takeIf{it in 1..255}
}

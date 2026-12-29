package run.biegamy.nr04

import run.biegamy.bieg.silnik.*

// One projection per service instance. Never speak replayed events.
class Projection(private val journal:Journal){
    private val engine=Silnik()
    private var prev:Event?=null
    private var session:String?=null
    private var lastFix:Long?=null
    var longestMs=0L
        private set
    val measured get()=engine.stan().metryZmierzone?:0.0
    fun advance(s:State,notify:(String,Int)->Unit={_,_->}){
        if(session==null)session=s.id
        check(session==s.id)
        while((prev?.seq?:0L)<s.seq){
            for(e in journal.page(s.id,prev?.seq?:0L)){
                check(e.seq<=s.seq)
                val event=Koperta.czytaj(journal.line(s.id,e,prev).substring(9).trimEnd())
                val cues=engine.przyjmij(event)
                when(e.op){
                    Op.FIX->{
                        lastFix?.let{longestMs=maxOf(longestMs,e.total-it)}
                        lastFix=e.total
                    }
                    Op.PAUSE,Op.RECOVER,Op.RESUME->lastFix=null
                    else->Unit
                }
                prev=e
                for(c in cues){
                    if(c.kod=="koniec")continue
                    // No estimated kilometre announced as a measurement.
                    if(c.kod=="kilometr"&&engine.stan().kilometry.lastOrNull()?.szacowany==true)continue
                    val priority=when(c.kod){"pauza","brak-sygnalu"->3;"kilometr"->2;else->1}
                    notify(Teksty.zdanie(c,engine.stan()),priority)
                }
            }
        }
        check(prev?.seq==s.seq)
    }
}

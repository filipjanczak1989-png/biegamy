package run.biegamy.nr04

import java.sql.DriverManager
import java.io.File
import javax.crypto.spec.SecretKeySpec
import kotlin.math.*

class Jdbc(path:String):Db,AutoCloseable {
    val c=DriverManager.getConnection("jdbc:sqlite:$path")
    var crash=false
    override fun exec(sql:String,vararg args:String){
        c.prepareStatement(sql).use{q->
            args.forEachIndexed{i,v->q.setString(i+1,v)}
            q.execute()
        }
        if(crash&&sql.startsWith("INSERT INTO events"))Runtime.getRuntime().halt(77)
    }
    override fun rows(sql:String,vararg args:String)=c.prepareStatement(sql).use{q->
        args.forEachIndexed{i,v->q.setString(i+1,v)}
        q.executeQuery().use{r->buildList{while(r.next())add(List(r.metaData.columnCount){r.getString(it+1)})}}
    }
    override fun <T> write(block:()->T):T {
        c.autoCommit=false
        try{return block().also{c.commit()}}catch(e:Throwable){runCatching{c.rollback()};throw e}finally{runCatching{c.autoCommit=true}}
    }
    override fun close()=c.close()
}
fun requireFailure(block:()->Unit){check(runCatching{block()}.isFailure)}
private fun journal(db:Jdbc,owner:String="a",key:Int=1)=Journal(db,
    Seal(SecretKeySpec(ByteArray(32){key.toByte()},"AES")),owner.repeat(64))
fun main(args:Array<String>){
    val path=args[0]
    val db=Jdbc(path)
    val j=journal(db)
    if(args.size>1){
        db.crash=true
        j.append(j.current()!!.id,Op.LAP,Stamp(999999,1234567))
        error("fault missing")
    }
    var t=0L
    var visible=false
    var boot=0
    fun time()=Stamp(t,1800000000000L-t+boot*1000000,boot)
    val p=Port(j,::time,{visible})
    requireFailure{p.startSession()}
    check(j.current()==null)
    visible=true
    val id=p.startSession().id
    requireFailure{p.startSession()}
    requireFailure{journal(db,"b").state(id)}
    requireFailure{journal(db,key=2).state(id)}
    println("OK widoczność, druga sesja, właściciel, klucz")
    fun fix(m:Int):Fix {
        t+=1000
        return Fix(t*1000000,time().utc,m/6371000.0*180/PI,19.123456,4f)
    }
    for(m in 0..500 step 5){
        val f=fix(m)
        val a=j.append(id,Op.FIX,time(),f)
        check(a==j.append(id,Op.FIX,time(),f))
    }
    val first=Port(j,::time,{true}).getSessionState()!!
    check(first.points==101&&first.active==101000L)
    check(j.append(id,Op.GAP,time()).gap)
    t+=16000
    val afterGap=j.append(id,Op.FIX,time(),Fix(t*1000000,999999,0.2,19.123456,3f))
    val paused=p.pauseSession(id,afterGap.seq)
    t+=20000
    requireFailure{p.lap(id,paused.seq)}
    val resume=p.resumeSession(id,paused.seq)
    check(resume.active==paused.active)
    requireFailure{p.resumeSession(id,paused.seq)}
    check(!File(path).readBytes().toString(Charsets.ISO_8859_1).contains("19.123456"))
    println("OK 101 punktów, 101 powtórek, zimny widok, UTC wstecz, luka, pauza, brak jawnej współrzędnej")
    db.close()
    val child=ProcessBuilder("java","-cp",System.getProperty("java.class.path"),"run.biegamy.nr04.JournalTestKt",path,"crash").inheritIO().start()
    check(child.waitFor()==77)
    Jdbc(path).use{d->
        val k=journal(d)
        check(k.current()==resume)
        boot=1; t=100
        val r=Port(k,::time,{true})
        val restored=r.recoverSession(id,resume.seq)
        check(restored.active==resume.active&&restored.phase==Phase.PAUSE&&restored.gaps==2)
        r.resumeSession(id,restored.seq)
        println("OK Runtime.halt(77) po INSERT przed stanem, rollback, odtworzenie i reset zegara")
        for(m in 0..500 step 5){
            val f=fix(m)
            k.append(id,Op.FIX,time(),f)
        }
        val lap=r.lap(id,k.state(id).seq)
        val end=r.finishSession(id,lap.seq)
        check(r.getPendingSessions()==listOf(end)&&k.current()==null)
        File(path+".v1").bufferedWriter().use{out->k.replay(id){out.write(it)}}
        val engine=Projection(k)
        engine.advance(end)
        println("Silnik Klaudiusza, zmierzone m: ${engine.measured}")
        check(engine.measured in 970.0..1030.0 && engine.longestMs==16000L)
        engine.advance(end){_,_->error("powtórka")}
        val all=mutableListOf<Event>()
        while(all.size<end.seq)all.addAll(r.getPendingEvents(id,all.size.toLong()))
        var previous:Double?=null
        var distance=0.0
        for(e in all){
            if(e.op in listOf(Op.GAP,Op.RECOVER,Op.PAUSE,Op.RESUME))previous=null
            val lat=e.fix?.lat?:continue
            previous?.let{distance+=abs(it-lat)*PI/180*6371000}
            previous=lat
        }
        check(abs(distance-1000)<0.001)
        println("OK wektor testowy ${distance.roundToInt()} m, punkty=${end.points}, zdarzenia=${all.size}, luki=${end.gaps}")
        requireFailure{r.acknowledgeSync(id,end.seq)}
        check(k.pending().size==1)
    }
    Jdbc(path).use{d->
        val k=journal(d)
        val last=k.pending().single()
        val signed=Port(k,::time,{false}){o,s,n->o=="a".repeat(64)&&s==id&&n==last.seq}
        requireFailure{signed.acknowledgeSync(id,last.seq-1)}
        repeat(2){signed.acknowledgeSync(id,last.seq)}
        check(k.pending().isEmpty()&&d.rows("SELECT n FROM events").size.toLong()==last.seq)
        val s=k.start(time())
        val pages=d.rows("PRAGMA page_count").single().single()
        d.exec("PRAGMA max_page_count=$pages")
        var saved=s
        for(x in 1..3000){
            val f=fix(x)
            try{saved=k.append(s.id,Op.FIX,time(),f)}
            catch(e:java.sql.SQLException){
                check(e.message!!.contains("SQLITE_FULL")){e}
                check(k.current()==saved)
                println("OK ACK po restarcie i rzeczywisty SQLITE_FULL, ostatnia sekwencja ${saved.seq}")
                break
            }
        }
        check(saved.seq<3001)
    }
    Jdbc(path).use{d->
        val k=journal(d)
        val s=k.current()!!
        k.discardLocal(s.id,s.seq)
        check(k.current()==null)
        requireFailure{k.start(time(),s.id)}
        val run=k.start(time())
        val live=Projection(k)
        live.advance(run)
        var km=0
        for(m in 0..1030 step 5){
            val f=fix(m)
            live.advance(k.append(run.id,Op.FIX,time(),f)){text,_->if(text.startsWith("Kilometr 1."))km++}
        }
        check(km==1&&live.longestMs==1000L)
        val before=k.current()!!
        requireFailure{k.append(run.id,Op.RECOVER,Stamp(1,1,boot+1))}
        t+=40000
        val back=k.append(run.id,Op.RECOVER,time(),expected=before.seq)
        check(back.active==before.active&&back.total==before.total+40000&&back.phase==Phase.PAUSE)
        val pre=live.measured
        live.advance(back)
        println("Granica przerwy w silniku: $pre -> ${live.measured} m")
        val again=Projection(k)
        again.advance(back)
        check(again.measured==live.measured)
        d.exec("DELETE FROM events WHERE id=? AND n=3",run.id)
        requireFailure{Projection(k).advance(back)}
        println("OK 1 komunikat kilometra, przerwa 40 s, sprzeczny UTC, brakujące zdarzenie")
        d.exec("PRAGMA user_version=2")
        requireFailure{journal(d)}
    }
    var frame=false
    var commands=0
    val most=Most1({frame}){_,_->commands++;mapOf("stan" to "trwa")}
    val req=mapOf("v" to 1,"typ" to "start","rodzaj" to "Spokojny bieg","plan" to null)
    check(most.call(req)["ok"]==false)
    frame=true
    for(invalid in listOf(req+("v" to 2),req+("typ" to "eval"),req+("plan" to "skrypt"),
        req+("wlasciciel" to "X"),req+("sesja" to "x")))check(most.call(invalid)["ok"]==false)
    check(most.call(req)["ok"]==true&&commands==1)
    println("OK wycofanie, przyszła wersja, odmowa obcej ramki, właściciela, URL lub nieznanej operacji")
    val q=Cues()
    q.offer("stare",5,100);q.offer("B",2,500);q.offer("A",3,300)
    check(q.take(100)=="A");q.clear();check(q.take(101)==null)
    check(heartRate(byteArrayOf(0,120))==120&&heartRate(byteArrayOf(1,120,0))==120)
    check(heartRate(byteArrayOf(4,120))==null&&heartRate(byteArrayOf(1,120))==null)
    println("OK priorytet, TTL, wyczyszczenie kolejki, BLE 8/16 bit, brak kontaktu")
}

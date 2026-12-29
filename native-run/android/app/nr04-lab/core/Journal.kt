package run.biegamy.nr04

import java.util.UUID
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

interface Db {
    fun exec(sql:String,vararg args:String)
    fun rows(sql:String,vararg args:String):List<List<String>>
    fun <T> write(block:()->T):T
}

class Seal(private val key:SecretKey) {
    fun encrypt(tag:String,text:String):String {
        val c=Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE,key)
        c.updateAAD(tag.toByteArray())
        check(c.iv.size==12)
        return Base64.getEncoder().encodeToString(c.iv+c.doFinal(text.toByteArray()))
    }
    fun decrypt(tag:String,blob:String):String {
        val b=Base64.getDecoder().decode(blob)
        val c=Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE,key,GCMParameterSpec(128,b,0,12))
        c.updateAAD(tag.toByteArray())
        return String(c.doFinal(b,12,b.size-12),Charsets.UTF_8)
    }
}

enum class Phase { RUN, PAUSE, PENDING, ACK }
enum class Op { START, FIX, GAP, PAUSE, RESUME, LAP, TICK, RECOVER, FINISH }
data class Stamp(val ms:Long,val utc:Long,val boot:Int=0)
data class Fix(val ns:Long,val utc:Long,val lat:Double,val lon:Double,val accuracy:Float)
data class State(val id:String,val seq:Long,val phase:Phase,val last:Long,val active:Long,
    val fixNs:Long,val points:Int,val gaps:Int,val gap:Boolean,val epoch:Int,val boot:Int,val utc:Long,val total:Long) {
    val live get()=phase==Phase.RUN||phase==Phase.PAUSE
    fun encode()=listOf(seq,phase,last,active,fixNs,points,gaps,gap,epoch,boot,utc,total).joinToString("|")
}
data class Event(val seq:Long,val op:Op,val stamp:Stamp,val active:Long,val epoch:Int,val fix:Fix?,val total:Long)

class Journal(private val db:Db,private val seal:Seal,private val owner:String) {
    init {
        require(owner.matches(Regex("[a-f0-9]{64}")))
        require(db.rows("PRAGMA user_version").single().single().toInt() in 0..1)
        db.exec("CREATE TABLE IF NOT EXISTS removed(id TEXT PRIMARY KEY)")
        db.exec("CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,owner TEXT NOT NULL,body TEXT NOT NULL)")
        db.exec("CREATE TABLE IF NOT EXISTS events(id TEXT NOT NULL,n INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(id,n))")
        db.exec("CREATE TABLE IF NOT EXISTS running(slot INTEGER PRIMARY KEY CHECK(slot=1),id TEXT NOT NULL)")
        if(db.rows("PRAGMA user_version").single()[0]=="0")db.exec("PRAGMA user_version=1")
    }
    private fun tag(id:String,n:Long=0)="nr04/1/$owner/$id/$n"
    fun state(id:String):State {
        val blob=db.rows("SELECT body FROM sessions WHERE owner=? AND id=?",owner,id).singleOrNull()?:error("Brak dostępu")
        val a=seal.decrypt(tag(id),blob[0]).split('|')
        return State(id,a[0].toLong(),Phase.valueOf(a[1]),a[2].toLong(),a[3].toLong(),a[4].toLong(),
            a[5].toInt(),a[6].toInt(),a[7].toBooleanStrict(),a[8].toInt(),a[9].toInt(),a[10].toLong(),a[11].toLong())
    }
    fun current()=db.rows("SELECT id FROM running").singleOrNull()?.let{state(it[0])}
    fun pending()=db.rows("SELECT id FROM sessions WHERE owner=?",owner).map{state(it[0])}.filter{it.phase==Phase.PENDING}
    internal fun page(id:String,after:Long):List<Event>{
        val s=state(id)
        require(s.phase!=Phase.ACK && after in 0..s.seq)
        val rows=db.rows("SELECT n,body FROM events WHERE id=? AND n>? ORDER BY n LIMIT 128",id,after.toString())
        check(rows.size.toLong()==minOf(128L,s.seq-after))
        return rows.mapIndexed { i,r ->
            val n=r[0].toLong()
            check(n==after+i+1)
            val a=seal.decrypt(tag(id,n),r[1]).split('|')
            Event(n,Op.valueOf(a[0]),Stamp(a[1].toLong(),a[2].toLong(),a[5].toInt()),a[3].toLong(),a[4].toInt(),
                if(a.size==7)null else Fix(a[7].toLong(),a[8].toLong(),a[9].toDouble(),a[10].toDouble(),a[11].toFloat()),a[6].toLong())
        }
    }
    fun start(t:Stamp,id:String=UUID.randomUUID().toString()):State=db.write {
        require(UUID.fromString(id).toString()==id)
        require(db.rows("SELECT id FROM removed WHERE id=?",id).isEmpty())
        db.exec("INSERT INTO running VALUES(1,?)",id)
        save(State(id,1,Phase.RUN,t.ms,0,-1,0,0,false,0,t.boot,t.utc,0),Op.START,t,null)
    }
    private fun save(s:State,op:Op,t:Stamp,f:Fix?):State {
        require(s.total in 0..31622400000L)
        val body=listOf(op,t.ms,t.utc,s.active,s.epoch,t.boot,s.total).joinToString("|")+
            (f?.let{"|${it.ns}|${it.utc}|${it.lat}|${it.lon}|${it.accuracy}"}?:"")
        db.exec("INSERT INTO events VALUES(?,?,?)",s.id,s.seq.toString(),seal.encrypt(tag(s.id,s.seq),body))
        val head=seal.encrypt(tag(s.id),s.encode())
        if(op==Op.START)db.exec("INSERT INTO sessions VALUES(?,?,?)",s.id,owner,head)
        else db.exec("UPDATE sessions SET body=? WHERE owner=? AND id=?",head,owner,s.id)
        if(!s.live)db.exec("DELETE FROM running WHERE id=?",s.id)
        return s
    }
    // RECOVER starts a new monotonic epoch. Never count the unobserved interval.
    fun append(id:String,op:Op,t:Stamp,f:Fix?=null,expected:Long?=null):State=db.write {
        var s=state(id)
        require(s.live && (expected==null||s.seq==expected))
        require((op==Op.FIX)==(f!=null))
        if(f!=null && f.ns<=s.fixNs)return@write s
        val reboot=s.boot!=t.boot
        require(!reboot||op==Op.RECOVER)
        val ms=if(f==null)t.ms else f.ns/1000000
        if(f!=null&&ms<s.last)return@write s
        require(!reboot||t.utc>=s.utc){"Niespójny zegar po restarcie"}
        val dt=if(reboot)(t.utc-s.utc).coerceAtLeast(0) else ms-s.last
        require(dt>=0)
        require(s.phase==Phase.RUN||op in listOf(Op.RESUME,Op.FINISH,Op.RECOVER))
        val active=s.active+if(s.phase==Phase.RUN&&op!=Op.RECOVER)dt else 0
        if(op==Op.GAP&&s.gap)return@write s
        if(f!=null){
            require(f.ns>0 && t.ms-f.ns/1000000 in 0L..10000L && f.lat in -90.0..90.0 &&
                f.lon in -180.0..180.0 && f.accuracy>0 && f.accuracy<=30)
            if(!s.gap&&s.fixNs>=0&&f.ns-s.fixNs>15000000000L)
                s=save(s.copy(seq=s.seq+1,last=ms,active=active,gap=true,gaps=s.gaps+1,total=s.total+dt,utc=t.utc),Op.GAP,t,null)
        }
        val next=s.copy(seq=s.seq+1,last=ms,active=active,boot=t.boot,utc=t.utc,
            total=if(reboot)s.total+dt else s.total+ms-s.last)
        val result=when(op){
            Op.FIX->next.copy(fixNs=f!!.ns,points=s.points+1,gap=false)
            Op.GAP->next.copy(gap=true,gaps=s.gaps+1)
            Op.RECOVER->next.copy(gap=true,gaps=s.gaps+1,fixNs=if(reboot)-1 else s.fixNs,epoch=s.epoch+1,phase=Phase.PAUSE)
            Op.PAUSE->next.copy(phase=Phase.PAUSE)
            Op.RESUME->{require(s.phase==Phase.PAUSE);next.copy(phase=Phase.RUN,gap=false,fixNs=-1)}
            Op.LAP,Op.TICK->next
            Op.FINISH->next.copy(phase=Phase.PENDING)
            Op.START->error("Sesja już istnieje")
        }
        val stored=save(result,op,t,f)
        if(op==Op.RECOVER&&s.phase==Phase.RUN)
            save(stored.copy(seq=stored.seq+1),Op.PAUSE,t,null)
        else stored
    }
    // Only the native engine receives the track. Never pass this stream to WebView or sync.
    internal fun line(id:String,e:Event,p:Event?)=lineV1(owner,id,e,p)
    internal fun replay(id:String,consume:(String)->Unit) {
        val session=state(id)
        var previous:Event?=null
        var n=0L
        while(n<session.seq){
            val batch=page(id,n)
            for(e in batch){
                consume(lineV1(owner,id,e,previous))
                previous=e
                n=e.seq
            }
        }
    }
    fun discardLocal(id:String,expected:Long)=db.write {
        val s=state(id)
        require(s.seq==expected&&s.phase!=Phase.ACK)
        db.exec("INSERT INTO removed VALUES(?)",id)
        db.exec("DELETE FROM running WHERE id=?",id)
        db.exec("DELETE FROM events WHERE id=?",id)
        db.exec("DELETE FROM sessions WHERE id=? AND owner=?",id,owner)
    }
    fun ack(id:String,seq:Long,verified:(String,String,Long)->Boolean)=db.write {
        val s=state(id)
        require(s.seq==seq&&s.phase in listOf(Phase.PENDING,Phase.ACK)&&verified(owner,id,seq))
        if(s.phase==Phase.PENDING){
            db.exec("UPDATE sessions SET body=? WHERE owner=? AND id=?",seal.encrypt(tag(id),s.copy(phase=Phase.ACK).encode()),owner,id)
            // Acknowledging a summary never grants permission to erase the local track.
        }
    }
}

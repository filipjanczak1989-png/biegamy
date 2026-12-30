import java.io.File
import run.biegamy.bieg.dziennik.*
import run.biegamy.bieg.silnik.*

private const val id="00000000-0000-4000-8000-000000000033"
private fun store(root:File)=Magazyn(File(root,"runs"),SejfProbny(File(root,"vault")))
fun main(args:Array<String>){
    val root=File(args[0]).apply{mkdirs()}
    val m=store(root)
    if(args.size>1){
        val d=Dziennik.nowy(m.plik(id),id,"UTC",m.sejf)
        d.dopisz(id,0,Start(1798617600000,"lokalny","b1","Spacer",null,"test"))
        for(i in 1..args[1].toInt())d.dopisz(id,i*1000L,Polozenie(51.0+i*0.00003,19.0,4.0))
        Runtime.getRuntime().halt(71)
    }
    fun child(dir:File,count:Int):Int{
        val p=ProcessBuilder("java","-Xmx96m","-cp",System.getProperty("java.class.path"),"CrashKt",dir.path,count.toString()).inheritIO().start()
        return p.waitFor()
    }
    for(n in 1..12){
        val dir=File(root,"child$n")
        check(child(dir,n)==71)
        val a=store(dir)
        check(a.odczyt(id).zdarzenia.size==n+1)
        val (w,o)=Dziennik.wznow(a.plik(id),a.sejf)
        val t=o.zdarzenia.last().t
        w.dopisz(id,t+30000,Przerwa(t,t+30000,"restart","utc"))
        w.dopisz(id,t+31000,Zakoncz(1798617590000))
        w.close()
        check(a.odczyt(id).zdarzenia.size==n+3)
    }
    println("12/12 halt po dopisz, zachowany prefiks, jawna przerwa, UTC końca cofnięte")
    val a=store(File(root,"child12"))
    val out=java.io.ByteArrayOutputStream()
    val pass="syntetyczna proba 42"
    Kopia.zapisz(out,pass.toCharArray(),sequenceOf(a.doKopii(id)!!))
    val b=Kopia.czytaj(out.toByteArray(),pass.toCharArray()).single()
    check(m.przywroc(b)==Przywrocony.nowy)
    repeat(5){check(m.przywroc(b)==Przywrocony.byl)}
    check(m.lista()==listOf(id))
    m.wycofaj(id)
    check(m.przywroc(b)==Przywrocony.usuniety)
    println("Powtórne przywrócenie x5 = 1 sesja. Po wycofaniu z lokalnym znacznikiem = 0")
    val fresh=store(File(root,"fresh").apply{mkdirs()})
    println("Stara kopia po utracie całego katalogu: "+fresh.przywroc(b))
    // Reproduce the exact durable boundary in Magazyn.wycofaj, without editing the product.
    check(File(fresh.katalog,"$id.wycofana").createNewFile())
    val cold=store(File(root,"fresh").apply{mkdirs()})
    cold.usunPuste()
    println("Po znaczniku przed delete: wycofana=${cold.wycofana(id)}, lista=${cold.lista().size}, doKopii=${cold.doKopii(id)!=null}")
    val p=cold.plik(id)
    val raw=p.readBytes()
    for(i in 1..32){
        p.writeBytes(raw.copyOf(raw.size-i))
        val o=cold.odczyt(id)
        check(o.uszkodzony==null&&o.uciety&&o.zdarzenia.size==14)
    }
    println("32/32 ucięte ogony, kompletny prefiks bez fałszywego zakończenia")
    val e=Silnik()
    fun add(n:Long,t:Long,x:Tresc)=e.przyjmij(Zdarzenie(id,n,t,x))
    add(1,0,Start(1798617600000,"lokalny","b1","Spacer",null,"test"))
    for(i in 2L..31L)add(i,i*1000,Polozenie(51.0,19.0,3.0))
    check((e.stan().metryZmierzone?:0.0)==0.0)
    println("Postój 30 punktów, dystans 0. Zanik i powrót: "+(add(32,52000,Takt)+add(33,53000,Polozenie(51.0,19.0,3.0))).map{it.kod})
}

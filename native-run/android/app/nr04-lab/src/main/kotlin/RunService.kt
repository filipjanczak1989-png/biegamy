package run.biegamy.nr04

import android.Manifest.permission.*
import android.app.*
import android.content.*
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.content.pm.ServiceInfo
import android.location.*
import android.os.*
import android.provider.Settings

const val CHANNEL="nr04"
const val PROFILE="nr04-synthetic-athlete"
object Screen {
    @Volatile var visible=false
    @Volatile var info="Sprawdzam pamięć sesji"
    @Volatile var service=false
}
fun Context.notices():Boolean {
    val n=getSystemService(NotificationManager::class.java)
    return checkSelfPermission(POST_NOTIFICATIONS)==PERMISSION_GRANTED && n.areNotificationsEnabled() &&
        (n.getNotificationChannel(CHANNEL)?.importance?:0)>0
}
fun Context.gpsAllowed()=checkSelfPermission(ACCESS_FINE_LOCATION)==PERMISSION_GRANTED
fun Context.gpsOn()=getSystemService(LocationManager::class.java).isProviderEnabled(LocationManager.GPS_PROVIDER)

class RunService:Service(),LocationListener {
    private val thread=HandlerThread("nr04-gps")
    private lateinit var worker:Handler
    private val gps by lazy{getSystemService(LocationManager::class.java)}
    private var db:Storage?=null
    private lateinit var journal:Journal
    private lateinit var port:Port
    private var state:State?=null
    private var projection:Projection?=null
    private fun project(){
        val s=state?:return
        try{
            projection?.advance(s){text,priority->speaker?.cue(text,priority)}
        }catch(_:Exception){projection=null}
    }
    private var speaker:Speaker?=null
    private val boot by lazy{Settings.Global.getInt(contentResolver,Settings.Global.BOOT_COUNT)}
    private fun now()=Stamp(SystemClock.elapsedRealtime(),System.currentTimeMillis(),boot)
    private val cpu by lazy {
        getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"NR04:GPS").apply{setReferenceCounted(false)}
    }
    private var renewal=0L
    private fun keepAwake(){
        val t=SystemClock.elapsedRealtime()
        if(!cpu.isHeld||t>=renewal){cpu.acquire(600000L);renewal=t+300000L}
    }
    private var since=0L
    private var last=0L
    private var closing=false
    private var foreground=false
    override fun onBind(i:Intent?)=null
    override fun onCreate(){
        super.onCreate()
        thread.start();worker=Handler(thread.looper)
        Screen.service=true
    }
    private fun notice(text:String):Notification {
        val open=PendingIntent.getActivity(this,0,Intent(this,Lab::class.java),PendingIntent.FLAG_IMMUTABLE)
        val end=PendingIntent.getService(this,4,Intent(this,RunService::class.java).setAction("finishSession"),PendingIntent.FLAG_IMMUTABLE)
        return Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle("BiegaMy • trening testowy").setContentText(text)
            .addAction(Notification.Action.Builder(null,"Zakończ",end).build())
            .setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true)
            .setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
            .setVisibility(Notification.VISIBILITY_SECRET).build()
    }
    override fun onStartCommand(i:Intent?,flags:Int,startId:Int):Int{
        val action=i?.action
        if(action==null||(!Screen.visible&&!(foreground&&action=="finishSession"))){if(!foreground)stopSelf(startId);return START_NOT_STICKY}
        if(!foreground){
            if(action !in listOf("startSession","recoverSession")||!gpsAllowed()||!gpsOn()||!notices()){
                Screen.info="Wymagane dokładne GPS i widoczne powiadomienia";stopSelf(startId);return START_NOT_STICKY
            }
            try{
                startForeground(4,notice("Uruchamianie pomiaru"),ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
                foreground=true
            }catch(_:Exception){Screen.info="Android odmówił startu usługi";stopSelf(startId);return START_NOT_STICKY}
        }
        worker.post{safe{command(action)}}
        return START_NOT_STICKY
    }
    private fun safe(block:()->Unit){
        if(closing)return
        try{block()}catch(_:Exception){
            Screen.info="Pomiar zatrzymany. Sprawdź pamięć i zgodę. Odzyskaj ostatni zapis."
            shutdown()
        }
    }
    private fun command(action:String){
        if(db==null){
            db=Storage(this);journal=db!!.journal(PROFILE)
            port=Port(journal,::now,{Screen.visible&&gpsAllowed()&&gpsOn()&&notices()})
            val previous=port.getSessionState()
            projection=Projection(journal)
            if(previous!=null&&action=="recoverSession")projection!!.advance(previous)
            state=when{
                previous!=null&&action=="recoverSession"->port.recoverSession(previous.id,previous.seq)
                previous==null&&action=="startSession"->port.startSession()
                else->{Screen.info="Sprawdź stan i wybierz odzyskanie lub nowy start";shutdown();return}
            }
            project()
            if(state!!.phase==Phase.RUN)listen()
            speaker=runCatching{Speaker(this,worker)}.getOrNull()
            show();worker.post(tick);return
        }
        val s=state?:return
        when(action){
            "pauseSession"->if(s.phase==Phase.RUN){
                unsubscribe();state=port.pauseSession(s.id,s.seq)
            }
            "resumeSession"->if(s.phase==Phase.PAUSE&&Screen.visible&&gpsAllowed()&&gpsOn()){
                state=port.resumeSession(s.id,s.seq);listen()
            }
            "lap"->if(s.phase==Phase.RUN){state=port.lap(s.id,s.seq);speaker?.cue("Okrążenie")}
            "finishSession"->{
                unsubscribe();state=port.finishSession(s.id,s.seq)
                project()
                Screen.info="Zakończono. ${projection?.measured?.toInt()?:"?"} m zmierzone. ${state!!.points} próbek. Oczekuje na potwierdzenie."
                shutdown();return
            }
            "voice"->{
                if(speaker?.enable()==true)speaker?.cue("Głos włączony")
                else {Screen.info="Brak gotowego głosu PL lub słuchawek. Spróbuj ponownie.";return}
            }
            "mute"->speaker?.mute()
        }
        show()
    }
    private fun listen(){
        keepAwake()
        since=SystemClock.elapsedRealtimeNanos();last=since/1000000
        gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000L,0f,this,thread.looper)
    }
    private fun unsubscribe(){
        runCatching{gps.removeUpdates(this)}
        runCatching{if(cpu.isHeld)cpu.release()}
    }
    private fun show(){
        val s=state?:return
        project()
        val text=when{ s.phase==Phase.PAUSE->"Pauza";s.gap->"Luka GPS";s.points==0->"Szukam GPS";else->"Pomiar GPS" }
        Screen.info="$text • ${projection?.measured?.toInt()?:"?"} m zmierzone • próbki ${s.points} • luki ${s.gaps} • ${s.active/1000} s aktywne"
        getSystemService(NotificationManager::class.java).notify(4,notice("$text • dotknij, aby sterować"))
    }
    private fun gap(){
        val s=state?:return
        if(!s.gap&&s.phase==Phase.RUN){
            state=journal.append(s.id,Op.GAP,now());show()

        }
    }
    private val tick=object:Runnable{
        override fun run()=safe{
            if(!gpsAllowed()||!notices()){
                gap();Screen.info="Cofnięto zgodę. Pomiar przerwany";shutdown()
            }else{
                val s=state
                if(s!=null&&s.phase==Phase.RUN){
                    keepAwake()
                    val t=now()
                    if(t.ms-last>=15000)gap()
                    val latest=state!!
                    if(t.ms-latest.last>=2000){state=journal.append(latest.id,Op.TICK,t);project()}
                }
                worker.postDelayed(this,2000)
            }
        }
    }
    override fun onProviderDisabled(provider:String)=safe{gap()}
    override fun onLocationChanged(p:Location)=safe{
        val s=state?:return@safe
        val t=now()
        if(s.phase!=Phase.RUN||p.elapsedRealtimeNanos<since||p.elapsedRealtimeNanos<=s.fixNs)return@safe
        if(p.isMock||!p.hasAccuracy()||p.accuracy !in 0.01f..30f||
            t.ms-p.elapsedRealtimeNanos/1000000 !in 0L..10000L||p.elapsedRealtimeNanos/1000000<s.last)return@safe
        state=journal.append(s.id,Op.FIX,t,Fix(p.elapsedRealtimeNanos,p.time,p.latitude,p.longitude,p.accuracy))
        last=t.ms
        project()
        if(s.points%10==0||s.gap)show()
    }
    private fun shutdown(){
        if(closing)return
        closing=true
        unsubscribe();speaker?.close();db?.close()
        stopForeground(STOP_FOREGROUND_REMOVE);stopSelf()
    }
    override fun onDestroy(){
        Screen.service=false
        worker.post{shutdown();thread.quitSafely()}
        super.onDestroy()
    }
}

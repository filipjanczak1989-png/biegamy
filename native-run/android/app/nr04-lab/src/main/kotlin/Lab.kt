package run.biegamy.nr04

import android.Manifest.permission.*
import android.app.*
import android.content.*
import android.os.*
import android.widget.*
import android.provider.Settings

class Lab:Activity(){
    private lateinit var status:TextView
    private val handler=Handler(Looper.getMainLooper())
    private val refresh=object:Runnable{
        override fun run(){status.text=Screen.info;handler.postDelayed(this,500)}
    }
    override fun onCreate(savedInstanceState:Bundle?){
        super.onCreate(savedInstanceState)
        val n=getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CHANNEL,"Trening GPS",NotificationManager.IMPORTANCE_LOW))
        val box=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(32,32,32,32)}
        setContentView(ScrollView(this).apply{addView(box)})
        box.addView(TextView(this).apply{text="NR-04 • konto testowe • bez sieci\nStart zapisuje lokalizację do zakończenia, także po zablokowaniu telefonu. Odtworzenie po awarii zaczyna się od pauzy. Głos domyślnie wyłączony."})
        status=TextView(this);box.addView(status)
        fun button(label:String,action:()->Unit){
            box.addView(Button(this).apply{text=label;setOnClickListener{action()}})
        }
        button("Zezwól na dokładne GPS i powiadomienia"){
            requestPermissions(arrayOf(ACCESS_COARSE_LOCATION,ACCESS_FINE_LOCATION,POST_NOTIFICATIONS),4)
        }
        for((label,action) in listOf("Rozpocznij trening" to "startSession","Odzyskaj do pauzy" to "recoverSession",
            "Pauza" to "pauseSession","Wznów" to "resumeSession","Okrążenie" to "lap","Zakończ" to "finishSession",
            "Włącz głos PL w słuchawkach" to "voice","Wycisz" to "mute")){
            button(label){
                if(!Screen.visible)return@button
                val init=action=="startSession"||action=="recoverSession"
                if(init&&Screen.service)return@button
                if(!init&&!Screen.service){inspect();return@button}
                if((init||action=="resumeSession")&&(!gpsAllowed()||!gpsOn()||!notices())){
                    Screen.info="Włącz GPS, dokładną lokalizację i powiadomienia. Potem ponów."
                    return@button
                }
                try{
                    val intent=Intent(this,RunService::class.java).setAction(action)
                    if(init)startForegroundService(intent) else startService(intent)
                }catch(_:Exception){Screen.info="Android odmówił operacji"}
            }
        }
        button("Zakończ przerwany trening bez GPS"){resolve(false)}
        button("Usuń przerwany trening"){resolve(true)}
        button("Stan lokalny"){inspect()}
    }
    private fun resolve(remove:Boolean){
        if(Screen.service)return
        AlertDialog.Builder(this).setMessage(if(remove)"Usunąć nieodwracalnie przerwany trening?" else "Zakończyć i zachować lokalnie?")
            .setNegativeButton("Anuluj",null).setPositiveButton("Potwierdzam"){_,_->
                if(!Screen.service&&Screen.visible)Thread{
                    Screen.info=runCatching{
                        val db=Storage(applicationContext)
                        try{
                            val j=db.journal(PROFILE)
                            val s=j.current()?:error("Brak")
                            check(!Screen.service&&Screen.visible)
                            if(remove)j.discardLocal(s.id,s.seq) else {
                                Projection(j).advance(s)
                                val stamp=Stamp(SystemClock.elapsedRealtime(),System.currentTimeMillis(),
                                    Settings.Global.getInt(contentResolver,Settings.Global.BOOT_COUNT))
                                val r=j.append(s.id,Op.RECOVER,stamp,expected=s.seq)
                                j.append(s.id,Op.FINISH,stamp,expected=r.seq)
                            }
                            if(remove)"Usunięto" else "Zapisano lokalnie"
                        }finally{db.close()}
                    }.getOrDefault("Sprawdź stan lokalny. Nie potwierdzono operacji.")
                }.start()
            }.show()
    }
    private fun inspect(){
        if(Screen.service)return
        Thread{
            val result=runCatching{
                val db=Storage(applicationContext)
                try{
                    val j=db.journal(PROFILE)
                    val s=j.current()
                    val pending=j.pending()
                    val summary=pending.maxByOrNull{it.utc}?.let{end->
                        val stats=Projection(j)
                        stats.advance(end)
                        "\nOstatni wg UTC • ${stats.measured.toInt()} m zmierzone • ${end.active} ms aktywne • ${end.total} ms ogółem • ${end.points} próbek • luki ${end.gaps} • maks. odstęp GPS w ruchu ${stats.longestMs} ms"
                    }.orEmpty()
                    (s?.let{"Odzyskaj trening • próbki ${it.points} • luki ${it.gaps}"}?:"Brak aktywnego treningu")+
                        "\nOczekujące na potwierdzenie: ${pending.size}"+summary
                }finally{db.close()}
            }.getOrDefault("Nie można odczytać danych. Nie usuwaj aplikacji.")
            if(!Screen.service)Screen.info=result
        }.start()
    }
    override fun onResume(){super.onResume();Screen.visible=true;handler.post(refresh);inspect()}
    override fun onPause(){Screen.visible=false;handler.removeCallbacks(refresh);super.onPause()}
}

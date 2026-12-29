package run.biegamy.nr04

import android.content.*
import android.media.*
import android.os.*
import android.speech.tts.*
import java.util.UUID

class Speaker(private val ctx:Context,private val h:Handler) {
    private val audio=ctx.getSystemService(AudioManager::class.java)
    private val attr=AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).setAllowedCapturePolicy(AudioAttributes.ALLOW_CAPTURE_BY_NONE).build()
    private val queue=Cues()
    private var active:String?=null
    private var ready=false
    private var closed=false
    private var enabled=false
    private var tts:TextToSpeech?=null
    private var focus:AudioFocusRequest?=null
    private val headphones=setOf(AudioDeviceInfo.TYPE_WIRED_HEADSET,AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,AudioDeviceInfo.TYPE_BLE_HEADSET,AudioDeviceInfo.TYPE_USB_HEADSET)
    private fun route()=runCatching {
        val out=audio.getAudioDevicesForAttributes(attr)
        out.isNotEmpty()&&out.all{it.type in headphones}&&audio.mode==AudioManager.MODE_NORMAL
    }.getOrDefault(false)
    private val noisy=object:BroadcastReceiver(){override fun onReceive(c:Context,i:Intent){mute()}}
    private val devices=object:AudioDeviceCallback(){
        override fun onAudioDevicesRemoved(d:Array<out AudioDeviceInfo>){if(d.any{it.isSink})mute()}
        override fun onAudioDevicesAdded(d:Array<out AudioDeviceInfo>){if(enabled&&!route())mute()}
    }
    private val watch=object:Runnable{
        override fun run(){
            if(!enabled)return
            if(!route())mute() else h.postDelayed(this,300)
        }
    }
    init {
        ctx.registerReceiver(noisy,IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY),null,h,Context.RECEIVER_NOT_EXPORTED)
        audio.registerAudioDeviceCallback(devices,h)
        tts=TextToSpeech(ctx){status->h.post{
            if(!closed&&status==TextToSpeech.SUCCESS)runCatching {
                val engine=tts?:return@runCatching
                val voice=engine.voices?.firstOrNull{it.locale.language=="pl"&&!it.isNetworkConnectionRequired &&
                    TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features}?:return@runCatching
                if(engine.setVoice(voice)!=TextToSpeech.SUCCESS||engine.voice?.isNetworkConnectionRequired!=false||
                    engine.voice?.locale?.language!="pl")return@runCatching
                engine.setAudioAttributes(attr)
                engine.setOnUtteranceProgressListener(object:UtteranceProgressListener(){
                    override fun onStart(id:String){}
                    override fun onDone(id:String){h.post{if(active==id){release();pump()}}}
                    override fun onError(id:String){h.post{if(active==id)mute()}}
                })
                ready=true
                pump()
            }
        }}
    }
    fun enable():Boolean {
        if(closed||!ready||!route())return false
        enabled=true
        h.removeCallbacks(watch);watch.run()
        return enabled
    }
    fun cue(text:String,priority:Int=1){
        if(!enabled)return
        if(priority>=3){queue.clear();interrupt()}
        queue.offer(text,priority,SystemClock.elapsedRealtime()+5000)
        pump()
    }
    private fun pump(){
        if(!enabled||active!=null||closed||!ready)return
        val text=queue.take(SystemClock.elapsedRealtime())?:return
        if(!route())return mute()
        val id=UUID.randomUUID().toString()
        active=id
        val req=AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(attr).setWillPauseWhenDucked(true)
            .setOnAudioFocusChangeListener({change->if(change<0&&active==id)mute()},h).build()
        focus=req
        try{
            if(audio.requestAudioFocus(req)!=AudioManager.AUDIOFOCUS_REQUEST_GRANTED||!route()||
                tts?.voice?.isNetworkConnectionRequired!=false||tts?.voice?.locale?.language!="pl"||
                tts?.speak(text,TextToSpeech.QUEUE_FLUSH,null,id)!=TextToSpeech.SUCCESS)mute()
            else h.postDelayed({if(active==id)mute()},10000)
        }catch(_:Exception){mute()}
    }
    private fun release(){active=null;focus?.let{runCatching{audio.abandonAudioFocusRequest(it)}};focus=null}
    private fun interrupt(){runCatching{tts?.stop()};release()}
    fun mute(){enabled=false;queue.clear();interrupt();h.removeCallbacks(watch)}
    fun close(){
        closed=true;mute()
        runCatching{audio.unregisterAudioDeviceCallback(devices)}
        runCatching{ctx.unregisterReceiver(noisy)}
        tts?.shutdown()
    }
}

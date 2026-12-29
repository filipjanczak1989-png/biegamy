package run.biegamy.bieg.lab

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener

// Polski głos zainstalowany w telefonie. Bez internetu i bez mikrofonu. Gdy go nie ma, pomiar działa dalej, a stan mówi o braku głosu.
class Glos(k: Context) {
    private val dzwiek = k.getSystemService(AudioManager::class.java)
    private val cechy = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
    private val fokus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(cechy).build()
    @Volatile var stan = "przygotowuje"; private set
    private var nr = 0
    @Volatile private var ostatni = ""
    private var silnik: TextToSpeech? = null

    init { silnik = TextToSpeech(k.applicationContext) { status -> gotowy(status) } }

    private fun gotowy(status: Int) {
        val s = silnik
        val glos = if (status == TextToSpeech.SUCCESS) runCatching { s?.voices?.filter { it.locale.language == "pl" && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features }?.maxByOrNull { it.quality } }.getOrNull() else null
        if (s == null || glos == null || s.setVoice(glos) != TextToSpeech.SUCCESS) { stan = "brak-polskiego-glosu"; return }
        s.setAudioAttributes(cechy)
        s.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String) {}
            override fun onDone(id: String) = oddaj(id)
            @Deprecated("Deprecated in Java") override fun onError(id: String) = oddaj(id)
            override fun onError(id: String, kod: Int) = oddaj(id)
        })
        stan = "gotowy"
    }
    private fun oddaj(id: String) { if (id == ostatni) dzwiek.abandonAudioFocusRequest(fokus) }

    fun powiedz(zdanie: String) {
        if (stan != "gotowy") return
        // Trwająca rozmowa telefoniczna nie oddaje dźwięku. Wtedy milczymy, a nie mówimy w słuchawkę.
        if (dzwiek.requestAudioFocus(fokus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return
        ostatni = "k" + ++nr
        if (silnik?.speak(zdanie, TextToSpeech.QUEUE_ADD, null, ostatni) != TextToSpeech.SUCCESS) dzwiek.abandonAudioFocusRequest(fokus)
    }
    fun zamknij() { silnik?.shutdown(); dzwiek.abandonAudioFocusRequest(fokus) }
}

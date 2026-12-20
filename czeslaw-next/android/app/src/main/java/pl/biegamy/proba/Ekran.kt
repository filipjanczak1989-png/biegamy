package pl.biegamy.proba

import android.Manifest.permission.*
import android.app.Activity
import android.bluetooth.BluetoothManager
import android.content.Intent
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.widget.*

class Ekran : Activity() {
    private val ui = Handler(Looper.getMainLooper())
    private lateinit var wynik: TextView
    private lateinit var panel: LinearLayout
    private lateinit var zapis: CheckBox
    private var wybrany: String? = null
    private fun przycisk(nazwa: String, akcja: () -> Unit) {
        panel.addView(Button(this).apply {
            text = nazwa
            setOnClickListener { akcja() }
        })
    }

    override fun onCreate(stan: Bundle?) {
        super.onCreate(stan)
        panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(32, 48, 32, 32)
        }
        setContentView(ScrollView(this).apply { addView(panel) })
        wynik = TextView(this).apply { textSize = 23f }
        panel.addView(wynik)
        panel.addView(TextView(this).apply {
            text = "Próba urządzenia. Rzeczywisty GPS. Bez zapisu trasy. Wybierz wcześniej sparowany pulsometr tylko wtedy, gdy jest Twój."
        })
        zapis = CheckBox(this).apply {
            text = "Zapisuj lokalnie czas, dystans, okrążenia i sumę pomiarów tętna do wznowienia i historii."
        }
        panel.addView(zapis)
        przycisk("Wybierz sparowane urządzenie") {
            if (checkSelfPermission(BLUETOOTH_CONNECT) != PERMISSION_GRANTED) {
                requestPermissions(arrayOf(BLUETOOTH_CONNECT), 2)
            } else {
                val urzadzenia = getSystemService(BluetoothManager::class.java)?.adapter?.bondedDevices?.toList().orEmpty()
                if (urzadzenia.isEmpty()) komunikat("Brak sparowanych urządzeń.")
                else android.app.AlertDialog.Builder(this)
                    .setItems(urzadzenia.map { it.name ?: "Urządzenie" }.toTypedArray()) { _, i ->
                        wybrany = urzadzenia[i].address
                        komunikat("Wybrano urządzenie. Sprawdzę usługę tętna przy starcie.")
                    }.show()
            }
        }
        przycisk("Rozpocznij bieg spokojny") { start("start") }
        przycisk("Odzyskaj zapis w pauzie") { start("odzyskaj") }
        for ((opis, typ) in listOf("Pauza" to "pauza", "Wznów" to "wznow", "Okrążenie" to "kolo", "Stop" to "stop")) {
            przycisk(opis) {
                if (Pomiar.dziala) startService(Intent(this, Pomiar::class.java).setAction(typ))
            }
        }
        przycisk("Historia lokalna") {
            val lista = getSharedPreferences("biegi", MODE_PRIVATE).getString("historia", "").orEmpty()
            android.app.AlertDialog.Builder(this).setMessage(lista.ifBlank { "Brak historii." }).show()
        }
    }

    private fun komunikat(t: String) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()
    private fun start(tryb: String) {
        if (Pomiar.dziala) return
        if (tryb == "odzyskaj" && !zapis.isChecked) return komunikat("Wybierz zapis lokalny.")
        if (checkSelfPermission(ACCESS_FINE_LOCATION) != PERMISSION_GRANTED ||
            checkSelfPermission(POST_NOTIFICATIONS) != PERMISSION_GRANTED) {
            requestPermissions(arrayOf(ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION, POST_NOTIFICATIONS), 1)
            return
        }
        startForegroundService(Intent(this, Pomiar::class.java).setAction(tryb)
            .putExtra("zapis", zapis.isChecked).putExtra("pas", wybrany))
    }

    private val odswiez = object : Runnable {
        override fun run() {
            wynik.text = Pomiar.tekst
            ui.postDelayed(this, 1000)
        }
    }
    override fun onResume() {
        super.onResume()
        ui.post(odswiez)
    }
    override fun onPause() {
        ui.removeCallbacks(odswiez)
        super.onPause()
    }
}

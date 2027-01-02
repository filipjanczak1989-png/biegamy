package pl.biegamy.proba

import android.bluetooth.*
import android.content.Context
import android.os.Handler
import android.os.Looper

// Tylko wybrane urządzenie sparowane w ustawieniach systemowych.
// Standardowe krótkie numery usługi tętna, charakterystyki i deskryptora CCC.
class Pas(private val aplikacja: Context, private val adres: String, private val puls: (Int) -> Unit) {
    private val ui = Handler(Looper.getMainLooper())
    private var polaczenie: BluetoothGatt? = null
    private var koniec = false
    private val zdarzenia = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, stan: Int) {
            ui.post {
                if (koniec || g !== polaczenie) return@post
                if (status != BluetoothGatt.GATT_SUCCESS || stan != BluetoothProfile.STATE_CONNECTED ||
                    !runCatching { g.discoverServices() }.getOrDefault(false)) ponow()
            }
        }
        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            ui.post {
                if (koniec || g !== polaczenie) return@post
                if (status != BluetoothGatt.GATT_SUCCESS || !runCatching { subskrybuj(g) }.getOrDefault(false)) ponow()
            }
        }
        override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic, v: ByteArray) {
            if (c.uuid != kod(0x2a37) || v.size < 2) return
            val flagi = v[0].toInt()
            if ((flagi and 6) == 4) return
            val duzy = (flagi and 1) != 0
            if (duzy && v.size < 3) return
            val n = (v[1].toInt() and 255) + if (duzy) (v[2].toInt() and 255) * 256 else 0
            if (n in 1..255) ui.post { if (!koniec && g === polaczenie) puls(n) }
        }
    }
    private fun kod(n: Long) = java.util.UUID((n shl 32) or 0x1000L, 0x800000805f9b34fbUL.toLong())
    private fun subskrybuj(g: BluetoothGatt): Boolean {
        val c = g.getService(kod(0x180d))?.getCharacteristic(kod(0x2a37)) ?: return false
        val d = c.getDescriptor(kod(0x2902)) ?: return false
        return g.setCharacteristicNotification(c, true) &&
            g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) == BluetoothStatusCodes.SUCCESS
    }
    fun polacz() {
        if (koniec) return
        polaczenie = runCatching {
            aplikacja.getSystemService(BluetoothManager::class.java)?.adapter?.getRemoteDevice(adres)
                ?.connectGatt(aplikacja, false, zdarzenia, BluetoothDevice.TRANSPORT_LE)
        }.getOrNull()
        if (polaczenie == null) ponow()
    }
    private fun ponow() {
        runCatching { polaczenie?.close() }
        polaczenie = null
        if (!koniec) ui.postDelayed({ polacz() }, 10000)
    }
    fun zamknij() {
        koniec = true
        ui.removeCallbacksAndMessages(null)
        runCatching { polaczenie?.close() }
        polaczenie = null
    }
}

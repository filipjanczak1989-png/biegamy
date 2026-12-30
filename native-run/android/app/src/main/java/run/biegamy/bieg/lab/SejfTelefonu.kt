package run.biegamy.bieg.lab

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.GeneralSecurityException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import run.biegamy.bieg.dziennik.BrakKlucza
import run.biegamy.bieg.dziennik.Sejf

// Klucz główny leży w Android Keystore i nie da się go wyjąć, także z kopii plików aplikacji. Zawija tylko klucze sesji.
// Nie wymaga odblokowanego telefonu: trening zaczyna się i wznawia także wtedy, gdy ekran gaśnie. Ginie razem z odinstalowaniem, dlatego istnieje kopia z hasłem.
object SejfTelefonu : Sejf {
    private const val NAZWA = "biegamy-sesje-1"
    private fun klucz(utworz: Boolean): SecretKey {
        val k = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (k.getKey(NAZWA, null) as SecretKey?)?.let { return it }
        if (!utworz) throw BrakKlucza()
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder(NAZWA, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT).setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
            generateKey()
        }
    }
    // Jednorazówkę losuje sam układ kluczy. Zapis: jej 12 bajtów, potem treść.
    @Synchronized override fun zawin(klucz: ByteArray, opis: ByteArray): ByteArray = try {
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, klucz(true))
        c.updateAAD(opis)
        val t = c.doFinal(klucz)
        check(c.iv.size == 12)
        c.iv + t
    } catch (_: GeneralSecurityException) { throw BrakKlucza() } catch (_: java.security.ProviderException) { throw BrakKlucza() }

    @Synchronized override fun rozwin(zawiniety: ByteArray, opis: ByteArray): ByteArray = try {
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, klucz(false), GCMParameterSpec(128, zawiniety, 0, 12))
        c.updateAAD(opis)
        c.doFinal(zawiniety, 12, zawiniety.size - 12)
    } catch (_: GeneralSecurityException) { throw BrakKlucza() } catch (_: java.security.ProviderException) { throw BrakKlucza() }

    // Próba przed treningiem: lepiej odmówić startu, niż biec z zapisem, którego nie da się odczytać.
    fun dziala() = runCatching { val k = ByteArray(32) { it.toByte() }; val o = "proba".toByteArray(); rozwin(zawin(k, o), o).contentEquals(k) }.getOrDefault(false)
}

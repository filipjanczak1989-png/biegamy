package run.biegamy.bieg.silnik

// Stałe silnika. Te same nazwy i wartości co PROGI w native-run/wzorzec/silnik.mjs; pilnuje tego native-run/zgodnosc/zgodnosc.test.mjs.
// Znaczenie i uzasadnienie każdej: native-run/wzorzec/ALGORYTMY.md. Zmiana zaczyna się we wzorcu, nigdy tutaj.
object Progi {
    const val promien = 6371008.8
    const val doklMax = 30.0
    const val doklDobra = 15.0
    const val predkoscMax = 12.0
    const val skokZapas = 3.0
    const val skokPotwierdzenie = 3
    const val krokMin = 4.0
    const val krokSzum = 8.0
    const val spoczynekMs = 5000.0
    const val krokLamanej = 6.0
    const val lamanaMin = .5
    const val usrednianieOd = .5
    const val usrednianieMs = 2500.0
    val lagiSzumu = intArrayOf(4, 8)
    const val oknoKorelacji = 60
    const val korelacjaOd = 2.0
    const val oknoDryfuM = 25.0
    const val dryfMax = .7
    const val korelacjaMnoznik = 2.5
    const val ruszenieDaleko = 2.0
    const val ruszenieOsiadlMs = 20000.0
    const val nawrotSzum = .75
    const val ruszenieWsteczMs = 10000.0
    const val rozrzutPostoju = 3.0
    const val predkoscDryfu = .5
    const val postojZapasMs = 2500.0
    const val dryfOd = 1.5
    const val oknoSzumu = 25
    const val gestoMs = 6000.0
    const val lukaMs = 10000.0
    const val lukaMaxMs = 600000.0
    const val brakSygnaluMs = 15000.0
    const val oknoTempaMs = 30000.0
    const val oknoKrotkieMs = 6000.0
    const val oknoTerazMs = 4000.0
    const val tempoMinMs = 10000.0
    const val tempoMinM = 20.0
    const val tempoSwiezeMs = 10000.0
    const val postojMs = 10000.0
    const val predkoscMarszu = .7
    const val tempoPozaMs = 10000.0
    const val tempoPowtorkaMs = 60000.0
    const val tempoNaOdcinek = 2
    const val tempoPowrotMs = 5000.0
    const val ekstrapolacjaMs = 3000.0
    const val zapowiedzMs = 10000.0
    const val zapowiedzM = 50.0
    const val czujnikMs = 5000.0
    const val wysDoklMax = 20.0
    const val wysProg = 3.0
}

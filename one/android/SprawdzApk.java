import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.zip.ZipFile;

// Kontrola artefaktu lokalnego po build.mjs. Bez instalacji i bez dostępu do klucza.
class SprawdzApk {
    static void wymagaj(boolean warunek, String opis) throws IOException {
        if (!warunek) throw new IOException(opis);
    }

    static List<String> wykonaj(String... args) throws Exception {
        Process p = new ProcessBuilder(args).redirectErrorStream(true).start();
        List<String> wynik;
        try (var czytnik = p.inputReader()) {
            wynik = czytnik.lines().toList();
        }
        wymagaj(p.waitFor() == 0, "Blad narzedzia " + args[0]);
        return wynik;
    }

    public static void main(String[] args) throws Exception {
        Path projekt = Path.of("one", "android");
        Path apk = projekt.resolve("app/build/outputs/apk/debug/app-debug.apk");
        Path sdk = Path.of(System.getenv("ANDROID_HOME"), "build-tools", "35.0.0");
        String ext = System.getProperty("os.name").startsWith("Windows") ? ".exe" : "";
        String java = Path.of(System.getProperty("java.home"), "bin", "java" + ext).toString();

        wykonaj(sdk.resolve("zipalign" + ext).toString(), "-c", "4", apk.toString());
        var podpis = wykonaj(java, "-jar", sdk.resolve("lib/apksigner.jar").toString(),
                "verify", "--verbose", "--print-certs", apk.toString());
        wymagaj(podpis.contains("Number of signers: 1") &&
                podpis.stream().anyMatch(l -> l.startsWith("Verified using v2 ") && l.endsWith(": true")) &&
                podpis.stream().anyMatch(l -> l.startsWith("Signer #1 certificate DN: ") && l.contains("CN=Android Debug")),
                "Oczekiwano jednego podpisu debug v2");

        var opis = wykonaj(sdk.resolve("aapt" + ext).toString(), "dump", "badging", apk.toString());
        wymagaj(opis.stream().anyMatch(l -> l.startsWith("package: name='run.biegamy.one.lab' ")) &&
                opis.stream().anyMatch(l -> l.startsWith("launchable-activity: name='run.biegamy.one.lab.Panel'")) &&
                opis.containsAll(List.of("application-debuggable", "sdkVersion:'28'", "targetSdkVersion:'35'")),
                "Niezgodny manifest");
        wymagaj(opis.stream().filter(l -> l.startsWith("uses-permission")).toList()
                .equals(List.of("uses-permission: name='android.permission.INTERNET'")), "Inne uprawnienia");

        Path pakiet = projekt.resolve(".cache/pakiet");
        try (var zip = new ZipFile(apk.toFile()); var drzewo = Files.walk(pakiet)) {
            var pliki = drzewo.filter(Files::isRegularFile).toList();
            wymagaj(pliki.size() == 16 && zip.stream().filter(e -> e.getName().startsWith("assets/")).count() == pliki.size(),
                    "Niezgodna liczba zasobow");
            wymagaj(zip.getEntry("classes.dex") != null, "Brak kodu DEX");
            for (var plik : pliki) {
                String nazwa = "assets/" + pakiet.relativize(plik).toString().replace('\\', '/');
                var wpis = zip.getEntry(nazwa);
                wymagaj(wpis != null && wpis.getSize() == Files.size(plik), nazwa);
                try (var dane = zip.getInputStream(wpis)) {
                    wymagaj(Arrays.equals(dane.readAllBytes(), Files.readAllBytes(plik)), nazwa);
                }
            }
        }
        System.out.println("OK: debug v2, zipalign, manifest, uprawnienia, DEX, 16 zasobow");
        System.out.println("SHA-256 " + HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(apk))));
    }
}

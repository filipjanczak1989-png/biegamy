import java.util.regex.Pattern;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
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

    // Filtr znanych formatów, bez wypisywania znalezionej wartości.
    static final Pattern RYZYKO = Pattern.compile(
        "-----BEGIN [A-Z ]{0,30}PRI(?:VATE) KEY-----|eyJ[\\w-]{12,}\\.[\\w-]{10,}\\.[\\w-]{10,}" +
        "|(?:sb_secret_|gh[pousr]_|github_pat_|sk_live_|sk-proj-|AIza|AKIA)[\\w-]{15,}" +
        "|(?i:bearer\\s+[\\w.~-]{16,}|(?:api[_-]?key|password|client_secret|access_token|service_role)" +
        "[\"']?\\s*[:=]\\s*[\"'][^\"'\\s]{8,}|(?:postgres(?:ql)?|https?)://[^\\s/@:]+:[^\\s/@]+@)" +
        "|(?i:\\.supabase\\.(co|com)\\b|https?://(?:[\\w-]+\\.)*biegamy\\.run\\b)");
    static boolean podejrzane(byte[] bajty) {
        // Usunięcie bajtów zerowych obejmuje również napisy ASCII w UTF-16.
        String tekst = new String(bajty, StandardCharsets.ISO_8859_1);
        return RYZYKO.matcher(tekst).find() || RYZYKO.matcher(tekst.replace("\0", "")).find();
    }

    static void skan(ZipFile zip) throws IOException {
        var nazwy = new HashSet<String>();
        for (var wpis : zip.stream().toList()) {
            String n = wpis.getName();
            wymagaj(nazwy.add(n) && !n.contains("..") && !n.contains("\\") &&
                    (n.startsWith("assets/") || n.matches("classes[23]?[.]dex|kotlin/[a-z/]+[.]kotlin_builtins") ||
                     List.of("AndroidManifest.xml", "resources.arsc", "res/xml/siec.xml",
                        "META-INF/com/android/build/gradle/app-metadata.properties").contains(n)), "Obcy wpis");
            try (var dane = zip.getInputStream(wpis)) {
                wymagaj(!podejrzane(dane.readAllBytes()), "Wykryto potencjalny sekret lub adres produkcyjny");
            }
        }
        System.out.println("Skan wpisow APK: " + nazwy.size());
    }

    static void testFiltra() throws IOException {
        for (String wzor : List.of("sb_secret_", "client_secret='", "Bearer ", "sk_live_", "ghp_")) {
            String probka = wzor + "x".repeat(24) + "'";
            wymagaj(podejrzane(probka.getBytes(StandardCharsets.UTF_8)), "Pominieto UTF-8");
            wymagaj(podejrzane(probka.getBytes(StandardCharsets.UTF_16LE)), "Pominieto UTF-16");
        }
        wymagaj(!podejrzane("https://appassets.androidplatform.net/".getBytes(StandardCharsets.UTF_8)),
                "Odrzucono lokalne zasoby");
        System.out.println("OK: 10 wykrytych wzorcow i lokalny adres");
    }

    public static void main(String[] args) throws Exception {
        if (Arrays.equals(args, new String[]{"--test"})) {
            testFiltra();
            return;
        }
        wymagaj(args.length == 0 || Arrays.equals(args, new String[]{"--kopia"}), "Opcje: --test lub --kopia");
        Path projekt = Path.of("one", "android");
        Path apk = projekt.resolve("app/build/outputs/apk/debug/app-debug.apk");
        boolean archiwalny = args.length == 1;
        if (archiwalny) {
            Path kopia = projekt.resolve(".cache/BiegaMy-One-0f2ab10e-debug.apk");
            wymagaj(Files.mismatch(kopia, projekt.resolve(".cache/wersje/0.1-local/app-debug.apk")) == -1, "Kopia i wynik kompilacji roznia sie");
            apk = kopia;
        }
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

        wymagaj(opis.stream().anyMatch(l -> l.contains(archiwalny ?
                "versionCode='1' versionName='0.1-local'" : "versionCode='2' versionName='0.2-local'")), "Wersja APK");
        Path pakiet = projekt.resolve(archiwalny ? ".cache/pakiet" : ".cache/pakiet-v2");
        int liczba = archiwalny ? 16 : 23;
        try (var zip = new ZipFile(apk.toFile()); var drzewo = Files.walk(pakiet)) {
            skan(zip);
            var pliki = drzewo.filter(Files::isRegularFile).toList();
            wymagaj(pliki.size() == liczba && zip.stream().filter(e -> e.getName().startsWith("assets/")).count() == pliki.size(),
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
        System.out.println("OK: debug v2, zipalign, manifest, uprawnienia, DEX, " + liczba + " zasobow");
        System.out.println("SHA-256 " + HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(apk))));
    }
}

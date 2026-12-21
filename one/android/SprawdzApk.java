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

    // Nagłówek standardowego DEX zgodnie z formatem Android Open Source Project.
    static void sprawdzDex(byte[] kod) throws IOException {
        var pola = java.nio.ByteBuffer.wrap(kod).order(java.nio.ByteOrder.LITTLE_ENDIAN);
        wymagaj(kod.length >= 112 && pola.getInt(32) == kod.length && pola.getInt(36) == 112 &&
                pola.getInt(40) == 0x12345678, "Naglowek DEX");
        String format = new String(kod, 0, 8, StandardCharsets.ISO_8859_1);
        wymagaj(format.matches("dex\n0(35|37|38|39|40)\\x00"), "Format DEX dla API 33");
        var suma = new java.util.zip.Adler32();
        suma.update(kod, 12, kod.length - 12);
        wymagaj(suma.getValue() == Integer.toUnsignedLong(pola.getInt(8)), "Suma DEX");
        try {
            var podpis = MessageDigest.getInstance("SHA-1");
            podpis.update(kod, 32, kod.length - 32);
            wymagaj(Arrays.equals(podpis.digest(), Arrays.copyOfRange(kod, 12, 32)), "Skrot DEX");
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IOException(e);
        }
        System.out.println("DEX " + format.substring(4, 7) + " OK " + kod.length);
    }

    static void skan(ZipFile zip) throws IOException {
        var nazwy = new HashSet<String>();
        for (var wpis : zip.stream().toList()) {
            String n = wpis.getName();
            wymagaj(nazwy.add(n) && !n.contains("..") && !n.contains("\\") &&
                    (n.startsWith("assets/") || n.matches("classes[23]?[.]dex|kotlin/[a-z/]+[.]kotlin_builtins") ||
                     List.of("AndroidManifest.xml", "res/mipmap-xxxhdpi-v4/biegamy.png", "resources.arsc", "res/xml/siec.xml",
                        "META-INF/com/android/build/gradle/app-metadata.properties").contains(n)), "Obcy wpis");
            try (var dane = zip.getInputStream(wpis)) {
                byte[] b = dane.readAllBytes();
                var crc = new java.util.zip.CRC32();
                crc.update(b);
                wymagaj(crc.getValue() == wpis.getCrc() && b.length == wpis.getSize(), "CRC lub rozmiar ZIP");
                if (n.endsWith(".dex")) sprawdzDex(b);
                wymagaj(!podejrzane(b), "Wykryto potencjalny sekret lub adres produkcyjny");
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
        int aktualna = 11;
        wymagaj(args.length == 0 || args.length == 1 &&
                (args[0].equals("--kopia") || args[0].matches("--v[1-9][0-9]?")),
                "Opcje: --test, --kopia lub --v z numerem archiwalnym od 2");
        Path projekt = Path.of("one", "android");
        int wersja = args.length == 0 ? aktualna : args[0].equals("--kopia") ? 1 : Integer.parseInt(args[0].substring(3));
        if (args.length > 0 && !args[0].equals("--kopia"))
            wymagaj(wersja >= 2 && wersja < aktualna, "Nieznana wersja archiwalna");
        boolean archiwalny = wersja == 1;
        Path apk = projekt.resolve(wersja == aktualna ? "app/build/rc11/outputs/apk/debug/app-debug.apk" :
                ".cache/wersje/0." + wersja + "-local/app-debug.apk");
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

        String prefix = "Signer #1 certificate SHA-256 digest: ";
        String cert = podpis.stream().filter(l -> l.startsWith(prefix)).findFirst().orElseThrow();
        if (wersja == aktualna) {
            var stary = projekt.resolve(".cache/wersje/0.10-local/app-debug.apk");
            String sha = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(stary)));
            wymagaj(sha.equals("bd5d0ff04e8768eaec6e46a4dbf5a9a435d16e92b39e95d0d147054f03d74c50"), "Zmieniony punkt odniesienia 0.10");
            var poprzedni = wykonaj(java, "-jar", sdk.resolve("lib/apksigner.jar").toString(),
                    "verify", "--print-certs", stary.toString());
            wymagaj(poprzedni.contains(cert), "Inny podpis niz w 0.10");
            System.out.println(cert);
        }
        wykonaj(java, "-jar", sdk.resolve("lib/apksigner.jar").toString(),
                "verify", "--min-sdk-version", "33", "--max-sdk-version", "33", apk.toString());
        wykonaj(sdk.resolve("aapt2" + ext).toString(), "dump", "resources", apk.toString());
        var opis = wykonaj(sdk.resolve("aapt" + ext).toString(), "dump", "badging", apk.toString());
        wymagaj(opis.stream().anyMatch(l -> l.startsWith("package: name='run.biegamy.one.lab' ")) &&
                opis.stream().anyMatch(l -> l.startsWith("launchable-activity: name='run.biegamy.one.lab.Panel'")) &&
                opis.containsAll(List.of("application-debuggable", "sdkVersion:'28'", "targetSdkVersion:'35'")),
                "Niezgodny manifest");
        wymagaj(opis.stream().filter(l -> l.startsWith("uses-permission")).toList()
                .equals(List.of("uses-permission: name='android.permission.INTERNET'")), "Inne uprawnienia");

        wymagaj(opis.stream().anyMatch(l -> l.contains(
                "versionCode='" + wersja + "' versionName='0." + wersja + "-local'")), "Wersja APK");
        if (wersja >= 3) wymagaj(opis.stream().anyMatch(l -> l.startsWith("application-icon-") &&
                l.contains("biegamy.png")), "Brak ikony w manifeście");
        Path pakiet = projekt.resolve(archiwalny ? ".cache/pakiet" : ".cache/pakiet-v" + wersja);
        int liczba = archiwalny ? 16 : wersja >= 7 ? 26 : wersja >= 5 ? 25 : wersja == 4 ? 24 : 23;
        try (var zip = new ZipFile(apk.toFile()); var drzewo = Files.walk(pakiet)) {
            skan(zip);
            wymagaj(zip.getEntry("resources.arsc").getMethod() == 0, "Skompresowane zasoby");
            if (wersja >= 3) {
                try (var obraz = zip.getInputStream(zip.getEntry("res/mipmap-xxxhdpi-v4/biegamy.png"))) {
                    var a = javax.imageio.ImageIO.read(obraz);
                    var b = javax.imageio.ImageIO.read(Path.of("icon-maskable-192.png").toFile());
                    wymagaj(a.getWidth() == 192 && a.getHeight() == 192 &&
                            Arrays.equals(a.getRGB(0,0,192,192,null,0,192), b.getRGB(0,0,192,192,null,0,192)), "Piksele ikony");
                }
            }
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

import java.awt.image.BufferedImage;
import java.nio.file.Path;
import javax.imageio.ImageIO;

// SVG nagłówka przycina obraz 380 x 253 do obszaru 72,101..251,161.
// Zachowujemy skalę, położenie, wszystkie piksele kadru i zapas dla interpolacji.
class Znak {
    public static void main(String[] args) throws Exception {
        var oryginal = ImageIO.read(Path.of("../../logo_transparent.png").toFile());
        int w = oryginal.getWidth(), h = oryginal.getHeight();
        if (w != 1536 || h != 1024) throw new IllegalStateException("Zmieniona geometria logo");
        var plik = Path.of(".cache/pakiet-v11/znak.png").toFile();
        var kopia = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        for (int y=384; y<680; y++)
            for (int x=260; x<1040; x++)
                kopia.setRGB(x, y, oryginal.getRGB(x,y));
        ImageIO.write(kopia, "png", plik);
        var wynik = ImageIO.read(plik);
        for (int y=384; y<680; y++)
            for (int x=260; x<1040; x++)
                if (wynik.getRGB(x,y) != oryginal.getRGB(x,y))
                    throw new IllegalStateException("Niezgodny piksel logo");
        System.out.println("Znak: 230880 pikseli kadru zgodnych, PNG " + plik.length() + " B");
    }
}

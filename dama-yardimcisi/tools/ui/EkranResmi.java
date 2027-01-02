package dama.yardimci;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.view.View;
import dama.Arrow;
import dama.Frame;
import dama.Helper;
import dama.Reader;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowSettings;

/** Programın ekranlarını telefonsuz çizer (Robolectric): ana ekranın her hali + oyunun üstündeki ok ve düğme. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class EkranResmi {
    static final String OUT = System.getProperty("out"), SHOT = System.getProperty("shot");

    static void save(Bitmap b, String name) throws Exception {
        try (FileOutputStream o = new FileOutputStream(new File(OUT, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }

    static Bitmap paint(View v) {
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        return b;
    }

    void main(String name, String qualifiers, boolean allowed, boolean on, boolean hidden, boolean auto) throws Exception {
        RuntimeEnvironment.setQualifiers(qualifiers);
        ShadowSettings.setCanDrawOverlays(allowed);
        RuntimeEnvironment.getApplication().getSharedPreferences("dama", 0).edit().putBoolean("auto", auto).commit();
        WatchService.running = on ? new WatchService() : null;
        if (hidden) WatchService.running.hidden = true;
        Activity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        save(paint(a.getWindow().getDecorView()), name);
        WatchService.running = null;
    }

    @Test public void mainScreens() throws Exception {
        String s24 = "w384dp-h832dp-450dpi", small = "w320dp-h568dp-xhdpi";
        main("ana_izinsiz", s24, false, false, false, false);
        main("ana_hazir", s24, true, false, false, false);
        main("ana_calisiyor", s24, true, true, false, true);
        main("ana_gizli", s24, true, true, true, false);
        main("kucuk_izinsiz", small, false, false, false, false);
        main("ana_uzun", "w384dp-h2100dp-320dpi", true, true, false, true);
        RuntimeEnvironment.getApplication().getSharedPreferences("dama", 0).edit().putInt("game", WatchService.CHESS).commit();
        main("satranc_hazir", s24, true, false, false, true);
        main("satranc_kucuk", small, true, false, false, true);
        RuntimeEnvironment.getApplication().getSharedPreferences("dama", 0).edit().putInt("game", WatchService.DURAK).commit();
        main("durak_hazir", s24, true, false, false, true);
        main("durak_uzun", "w320dp-h1300dp-320dpi", true, true, false, true);
    }

    @Test public void overlay() throws Exception {
        RuntimeEnvironment.setQualifiers("w384dp-h832dp-450dpi");
        final Bitmap shot = BitmapFactory.decodeFile(SHOT);
        Frame f = new Frame() { @Override public int rgb(int x, int y) { return shot.getPixel(x * 2, y * 2) & 0xFFFFFF; } };
        f.w = shot.getWidth() / 2;
        f.h = shot.getHeight() / 2;
        Reader.Board b = Reader.find(f);
        int[][] paths = {{8, 12}, {13, 20}, {13, 22, 29}, {9, 16, 25}};
        for (int i = 0; i < paths.length; i++) {
            Bitmap s = shot.copy(Bitmap.Config.ARGB_8888, true);
            Canvas c = new Canvas(s);
            ArrowView v = new ArrowView(RuntimeEnvironment.getApplication());
            v.layout(0, 0, s.getWidth(), s.getHeight());
            v.show(new Arrow(b, paths[i], 1.5f), 2);
            c.saveLayerAlpha(null, 204);
            v.draw(c);
            c.restore();
            ButtonView k = new ButtonView(RuntimeEnvironment.getApplication());
            int size = Math.round(50 * 450 / 160f);
            k.layout(0, 0, size, size);
            k.state(new int[]{Helper.MOVE, Helper.WAIT, Helper.NO_BOARD, Helper.OVER}[i]);
            k.auto(i < 2);
            c.translate(s.getWidth() - size - 23, s.getHeight() * .84f);
            k.draw(c);
            save(s, "ok" + i);
        }
        for (int i = 0; i < 2; i++) { // düğmeye basılı tutunca çıkan X: uzakta ve düğme içindeyken
            Bitmap s = shot.copy(Bitmap.Config.ARGB_8888, true);
            Canvas c = new Canvas(s);
            float dp = 450 / 160f;
            int size = Math.round(50 * dp), x = Math.round(96 * dp), left = (s.getWidth() - x) / 2, top = s.getHeight() - x - Math.round(56 * dp);
            CloseView k = new CloseView(RuntimeEnvironment.getApplication());
            k.layout(0, 0, x, x);
            k.ready(i == 1);
            c.translate(left, top);
            k.draw(c);
            ButtonView b2 = new ButtonView(RuntimeEnvironment.getApplication());
            b2.layout(0, 0, size, size);
            b2.state(Helper.MOVE);
            c.translate(i == 1 ? (x - size) / 2 : 250, i == 1 ? (x - size) / 2 : -200);
            b2.draw(c);
            save(s, "x" + i);
        }
    }
}

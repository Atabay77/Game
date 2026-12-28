package dama.yardimci;

import android.content.Intent;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.IMediaProjection;
import android.media.projection.IMediaProjectionCallback;
import android.os.Bundle;
import android.os.Looper;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import dama.Arrow;
import dama.GameSim;
import dama.Rules;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.ByteBuffer;
import java.time.Duration;
import java.util.List;
import java.util.Random;
import javax.imageio.ImageIO;
import org.junit.Assert;
import org.junit.Assume;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.shadows.ShadowSettings;
import org.robolectric.shadows.ShadowSystemClock;

/**
 * Ekran izleme servisini taklit ekran görüntüsüyle baştan sona çalıştırır: izin -> yakalama -> tahta -> hamle -> ok.
 *   -Dshot=<ekran.png> taşların ve tahtanın kesildiği görüntü; -Dshot2=<ekran.png> d4'ün c5'i yemek zorunda olduğu gerçek görüntü
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w384dp-h832dp-450dpi", shadows = ServisDenemesi.FakeReader.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class ServisDenemesi {
    static final class Projection extends IMediaProjection.Stub {
        IMediaProjectionCallback cb;
        boolean stopped;
        @Override public void start(IMediaProjectionCallback c) { cb = c; }
        @Override public void stop() { stopped = true; }
        @Override public boolean canProjectAudio() { return false; }
        @Override public boolean canProjectVideo() { return true; }
        @Override public boolean canProjectSecureVideo() { return false; }
        @Override public int applyVirtualDisplayFlags(int f) { return f; }
        @Override public void registerCallback(IMediaProjectionCallback c) { }
        @Override public void unregisterCallback(IMediaProjectionCallback c) { }
        @Override public android.os.IBinder getLaunchCookie() { return null; }
        @Override public void setLaunchCookie(android.os.IBinder b) { }
        @Override public boolean isValid() { return true; }
        @Override public void notifyVirtualDisplayCreated(int id) { }
    }

    /** Ekran yansıtması yerine: screen'deki resmi, telefondaki gibi satır sonu boşluklu bellekle verir. */
    @Implements(ImageReader.class)
    public static class FakeReader {
        static volatile BufferedImage screen;

        @Implementation protected Image acquireLatestImage() {
            final BufferedImage im = screen;
            screen = null; // ekran değişmedikçe yeni görüntü gelmez
            if (im == null) return null;
            final int w = im.getWidth(), h = im.getHeight(), row = w * 4 + 64;
            final ByteBuffer b = ByteBuffer.allocateDirect(row * (h - 1) + w * 4);
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++) {
                    int c = im.getRGB(x, y), i = y * row + x * 4;
                    b.put(i, (byte) (c >> 16)).put(i + 1, (byte) (c >> 8)).put(i + 2, (byte) c).put(i + 3, (byte) -1);
                }
            return new Image() {
                @Override public int getFormat() { return 1; }
                @Override public int getWidth() { return w; }
                @Override public int getHeight() { return h; }
                @Override public long getTimestamp() { return 0; }
                @Override public int getTransform() { return 0; }
                @Override public int getScalingMode() { return 0; }
                @Override public android.hardware.SyncFence getFence() { return null; }
                @Override public void close() { }
                @Override public Plane[] getPlanes() {
                    return new Plane[]{new Plane() {
                        @Override public int getRowStride() { return row; }
                        @Override public int getPixelStride() { return 4; }
                        @Override public ByteBuffer getBuffer() { return b; }
                    }};
                }
            };
        }
    }

    WatchService s;
    ServiceController<WatchService> c;
    Projection p;

    void step() throws Exception {
        ShadowSystemClock.advanceBy(Duration.ofMillis(75));
        Thread.sleep(15);
        Shadows.shadowOf(Looper.getMainLooper()).idle();
        String e = s.getSharedPreferences("dama", 0).getString("error", null);
        Assert.assertNull(e, e);
    }

    void open() throws Exception {
        ShadowSettings.setCanDrawOverlays(true);
        p = new Projection();
        Bundle b = new Bundle();
        b.putBinder("android.media.projection.extra.EXTRA_MEDIA_PROJECTION", p);
        Intent in = new Intent(RuntimeEnvironment.getApplication(), WatchService.class).putExtra("code", -1).putExtra("data", new Intent().putExtras(b));
        c = Robolectric.buildService(WatchService.class, in).create().startCommand(0, 1);
        s = c.get();
        Assert.assertSame(s, WatchService.running);
        for (int i = 0; i < 1000 && s.reader == null; i++) step();
        System.out.println("yakalama " + s.reader.getWidth() + "x" + s.reader.getHeight());
        GameSim.cut(ImageIO.read(new File(System.getProperty("shot"))));
    }

    void close() {
        c.destroy();
        Assert.assertTrue(p.stopped);
        Assert.assertNull(WatchService.running);
    }

    static BufferedImage draw(GameSim.View v) {
        BufferedImage im = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_RGB);
        GameSim.draw(im, v);
        return im;
    }

    /** Kullanıcının 1.0.0'da takıldığı oyun: diziliş, c3-d4, rakip b6-c5 ve pencere 83 piksel kayıyor; yemek zorunlu, öbür taşlar perdeli. */
    @Test public void mustCapture() throws Exception {
        Assume.assumeNotNull(System.getProperty("shot2"));
        open();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        for (int i = 0; i < 600 && s.arrow.getVisibility() != View.VISIBLE; i++) step();
        Assert.assertEquals(View.VISIBLE, s.arrow.getVisibility());
        v.b[Rules.square(2, 2)] = 0;
        v.b[Rules.square(3, 3)] = 1;
        FakeReader.screen = draw(v);
        for (int i = 0; i < 600 && s.arrow.getVisibility() == View.VISIBLE; i++) step();
        BufferedImage im = ImageIO.read(new File(System.getProperty("shot2"))), half = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = half.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(im, 0, 0, 540, 1170, null);
        g.dispose();
        long t0 = android.os.SystemClock.uptimeMillis();
        FakeReader.screen = half;
        for (int i = 0; i < 600 && s.arrow.getVisibility() != View.VISIBLE; i++) step();
        Assert.assertEquals(View.VISIBLE, s.arrow.getVisibility());
        Arrow a = s.arrow.arrow;
        System.out.printf("yemek zorunlu ekran: ok %.0f,%.0f -> %.0f,%.0f, ekrandaki saatle %d ms%n", a.x[0], a.y[0], a.x[1], a.y[1], android.os.SystemClock.uptimeMillis() - t0);
        Assert.assertEquals(2, a.x.length);
        Assert.assertArrayEquals(new float[]{241.7f, 652.2f, 128.9f, 539.4f}, new float[]{a.x[0], a.y[0], a.x[1], a.y[1]}, 2); // d4 -> b6, kaymış tahtada
        close();
    }

    @Test public void serviceShowsMove() throws Exception {
        open();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        Random r = new Random(5);
        int forced = 0;
        for (int ply = 0; ply < 16; ply++) {
            boolean mine = ply % 2 == 0;
            byte[] q = mine ? v.b : Rules.flip(v.b);
            List<Rules.Step> l = Rules.legal(q.clone(), false);
            v.glow = v.veiled = 0;
            v.must = l.get(0).captured != 0;
            if (mine) for (Rules.Step m : l) v.glow |= 1 << m.from();
            if (mine && v.must) { v.veiled = Rules.own(v.b) & ~v.glow; forced++; }
            BufferedImage im = draw(v);
            long t0 = System.nanoTime();
            FakeReader.screen = im;
            Rules.Step m = null;
            for (int i = 0; i < 600; i++) {
                step();
                if (mine ? s.arrow.getVisibility() == View.VISIBLE : s.arrow.getVisibility() != View.VISIBLE && i > 8) break;
            }
            if (mine) {
                Assert.assertEquals("ok yok, hamle " + ply, View.VISIBLE, s.arrow.getVisibility());
                Assert.assertArrayEquals(v.b, s.helper.tracker.board());
                for (Rules.Step k : l) if (same(k, s.arrow.arrow)) m = k;
                Assert.assertNotNull("geçersiz ok, hamle " + ply, m);
                System.out.printf("%s  puan %d, derinlik %d, %.0f ms%n", m, s.helper.score, s.helper.depth, (System.nanoTime() - t0) / 1e6);
            } else {
                Assert.assertNotEquals("ok gizlenmedi, hamle " + ply, View.VISIBLE, s.arrow.getVisibility());
                m = l.get(r.nextInt(l.size()));
            }
            byte[] n = Rules.play(q, m);
            v.b = mine ? n : Rules.flip(n);
        }
        System.out.println("yemek zorunlu olan hamlem: " + forced);
        Assert.assertTrue(forced > 0);
        // düğmeye dokununca baştan bakar, sürükleyince yer değiştirir
        int y = ((WindowManager.LayoutParams) s.button.getLayoutParams()).y;
        touch(0, 0);
        for (int i = 0; i < 200 && s.arrow.getVisibility() == View.VISIBLE; i++) step();
        Assert.assertNotEquals(View.VISIBLE, s.arrow.getVisibility());
        for (int i = 0; i < 200 && s.arrow.getVisibility() != View.VISIBLE; i++) step();
        Assert.assertEquals(View.VISIBLE, s.arrow.getVisibility());
        touch(0, -300);
        Assert.assertEquals(y - 300, ((WindowManager.LayoutParams) s.button.getLayoutParams()).y);
        touch(0, -300); // tahtanın üstüne bırakıldı: hemen altına kaçar (tahtanın altı 1616)
        y = ((WindowManager.LayoutParams) s.button.getLayoutParams()).y;
        Assert.assertTrue("düğme " + y, y >= 1614 && y < 1660);
        close();
    }

    boolean shown() { return s.arrow.getVisibility() == View.VISIBLE; }

    void waitArrow(boolean on) throws Exception {
        for (int i = 0; i < 400 && shown() != on; i++) step();
        Assert.assertEquals(on, shown());
    }

    /** Oyuna (bizim pencerelerimizin dışına) arka arkaya dokunuşlar; Android yalnız dokunulduğunu, yeri sıfırlanmış olarak bildirir. */
    void taps(int n, int gap) {
        for (int i = 0; i < n; i++) {
            ShadowSystemClock.advanceBy(Duration.ofMillis(gap));
            long t = android.os.SystemClock.uptimeMillis();
            s.watcher.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_OUTSIDE, 0, 0, 0));
        }
        Shadows.shadowOf(Looper.getMainLooper()).idle();
    }

    /** Düğmeye ms kadar basılı tutar. */
    void press(int ms) { press(s.button, ms); }

    void press(android.view.View v, int ms) {
        long t = android.os.SystemClock.uptimeMillis();
        v.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, 20, 20, 0));
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms));
        v.dispatchTouchEvent(MotionEvent.obtain(t, t + ms, MotionEvent.ACTION_UP, 20, 20, 0));
        Shadows.shadowOf(Looper.getMainLooper()).idle();
    }

    /** Pencerenin ekrandaki yeri. */
    static android.graphics.Rect place(android.view.View v) {
        android.view.WindowManager.LayoutParams p = (android.view.WindowManager.LayoutParams) v.getLayoutParams();
        return new android.graphics.Rect(p.x, p.y, p.x + p.width, p.y + p.height);
    }

    String note() {
        android.app.Notification n = Shadows.shadowOf((android.app.NotificationManager) s.getSystemService("notification")).getNotification(1);
        return n.extras.getString("android.title") + " / " + n.extras.getString("android.text") + " / " + n.actions.length;
    }

    /** Şu an arkada hesap yapan iş parçacıkları. */
    static int busy() {
        int n = 0;
        for (Thread t : Thread.getAllStackTraces().keySet()) if (t.getName().matches("dama\\d")) n++;
        return n;
    }

    /** Basılı tutunca gizlenir ve yardım etmez; aynı yere basılı tutmak, üç hızlı dokunuş ya da bildirimdeki «Göster» geri getirir. */
    @Test public void hides() throws Exception {
        open();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        waitArrow(true);
        Assert.assertEquals(1, busy()); // ok çıktı, rakibin cevabını arkada düşünüyor
        press(200); // kısa dokunuş gizlemez, baştan bakar
        Assert.assertFalse(s.hidden);
        waitArrow(false);
        waitArrow(true);
        press(900);
        Assert.assertTrue(s.hidden);
        Assert.assertFalse(shown());
        Assert.assertEquals(View.GONE, s.button.getVisibility());
        System.out.println("gizli: " + note());
        Assert.assertEquals("Gizlendi. Geri getirmek için aynı yere basılı tut.", org.robolectric.shadows.ShadowToast.getTextOfLatestToast());
        step();
        Assert.assertEquals(0, busy());
        // gizliyken oyun sürer: iki hamle oynanır, ne ok çıkar ne hesap yapılır
        byte[] before = s.helper.tracker.board().clone();
        v.b[Rules.square(2, 2)] = 0;
        v.b[Rules.square(3, 3)] = 1;
        FakeReader.screen = draw(v);
        for (int i = 0; i < 40; i++) step();
        v.b[Rules.square(1, 5)] = 0;
        v.b[Rules.square(0, 4)] = -1;
        FakeReader.screen = draw(v);
        for (int i = 0; i < 40; i++) step();
        Assert.assertFalse(shown());
        Assert.assertArrayEquals(before, s.helper.tracker.board());
        taps(2, 200);
        ShadowSystemClock.advanceBy(Duration.ofMillis(2000));
        taps(6, 400); // yavaş dokunuşlar oyundur, geri getirmez
        Assert.assertTrue(s.hidden);
        ShadowSystemClock.advanceBy(Duration.ofMillis(2000));
        taps(3, 220);
        Assert.assertFalse(s.hidden);
        Assert.assertEquals(View.VISIBLE, s.button.getVisibility());
        System.out.println("açık: " + note());
        waitArrow(true);
        Assert.assertArrayEquals(v.b, s.helper.tracker.board()); // yeni konumu okudu
        System.out.println("geri gelince puan " + s.helper.score + ", derinlik " + s.helper.depth);
        // düşünürken gizlenirse ok sonradan çıkmaz
        touch(0, 0);
        for (int i = 0; i < 6; i++) step();
        press(900);
        for (int i = 0; i < 80; i++) { step(); Assert.assertFalse(shown()); }
        s.onStartCommand(new Intent().setAction(WatchService.SHOW), 0, 2);
        Assert.assertFalse(s.hidden);
        waitArrow(true);
        // aynı yere basılı tutunca geri gelir, kısa dokununca ne yapılacağını söyler; düğme tahtanın hemen altında (tahtanın altı 1616)
        touch(0, -300);
        touch(0, -300);
        android.graphics.Rect at = place(s.button);
        press(900);
        android.graphics.Rect spot = place(s.watcher);
        System.out.println("düğme " + at.toShortString() + ", gizliyken dinlenen yer " + spot.toShortString());
        Assert.assertTrue(spot.contains(at) && spot.width() > at.width() && spot.height() > at.height());
        Assert.assertEquals(1616, spot.top, 2); // taşların üstüne taşmıyor
        press(s.watcher, 200);
        Assert.assertTrue(s.hidden);
        Assert.assertEquals("Dama Yardımcısı burada gizli. Geri getirmek için basılı tut.", org.robolectric.shadows.ShadowToast.getTextOfLatestToast());
        ShadowSystemClock.advanceBy(Duration.ofMillis(2000));
        press(s.watcher, 900);
        Assert.assertFalse(s.hidden);
        Assert.assertEquals(at, place(s.button));
        waitArrow(true);
        press(900);
        close(); // gizliyken durdurma
        for (int i = 0; i < 100 && busy() > 0; i++) Thread.sleep(20);
        Assert.assertEquals(0, busy());
    }

    void touch(float dx, float dy) {
        long t = android.os.SystemClock.uptimeMillis();
        s.button.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, 20, 20, 0));
        if (dx != 0 || dy != 0) s.button.dispatchTouchEvent(MotionEvent.obtain(t, t + 50, MotionEvent.ACTION_MOVE, 20 + dx, 20 + dy, 0));
        s.button.dispatchTouchEvent(MotionEvent.obtain(t, t + 90, MotionEvent.ACTION_UP, 20 + dx, 20 + dy, 0));
    }

    /** Ok, tahtada bu hamlenin karelerine mi değiyor? (yarı boy ekran: köşe 44.25, 356.75, kare 56.43) */
    static boolean same(Rules.Step k, Arrow a) {
        if (a.x.length != k.path.length) return false;
        for (int i = 0; i < a.x.length; i++)
            if (Math.abs(a.x[i] - 44.25 - (Rules.col(k.path[i]) + .5) * 56.43) > 6 || Math.abs(a.y[i] - 356.75 - (7.5 - Rules.row(k.path[i])) * 56.43) > 6) return false;
        return true;
    }
}

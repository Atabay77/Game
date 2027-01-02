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

    /** Ana ekranda mod seçilince ayar saklanır ve duran ekranda ok yeniden hesaplanır. */
    @Test public void modeChanges() throws Exception {
        open();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        for (int i = 0; i < 600 && s.arrow.getVisibility() != View.VISIBLE; i++) step();
        android.app.Activity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        String[] names = {"Kazanma", "Kombo", "Dalga geçme", "Kaybeder gibi yapıp kazanma", "Büyük kombo"};
        for (int k = 4; k >= 0; k--) {
            Arrow old = s.arrow.arrow;
            java.util.ArrayList<View> row = new java.util.ArrayList<>();
            a.getWindow().getDecorView().findViewsWithText(row, names[k], View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION);
            for (int i = row.size() - 1; i >= 0; i--) if (!row.get(i).getContentDescription().toString().startsWith(names[k])) row.remove(i);
            Assert.assertEquals(names[k], 1, row.size());
            Assert.assertEquals(names[k], row.get(0).getContentDescription().toString()); // henüz seçili değil
            row.get(0).performClick();
            Assert.assertEquals(k, s.getSharedPreferences("dama", 0).getInt("mod", -1));
            for (int i = 0; i < 300 && (s.arrow.arrow == old || s.arrow.getVisibility() != View.VISIBLE); i++) step();
            Assert.assertNotSame(names[k], old, s.arrow.arrow);
            row.clear();
            a.getWindow().getDecorView().findViewsWithText(row, names[k] + ", seçili", View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION);
            Assert.assertFalse(names[k], row.isEmpty());
        }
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
            List<Rules.Step> l = Rules.legal(q.clone(), 0);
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

    void send(android.view.View v, long down, int action, float x, float y) {
        android.graphics.Rect r = place(v);
        MotionEvent e = MotionEvent.obtain(down, android.os.SystemClock.uptimeMillis(), action, r.left + x, r.top + y, 0); // ekrandaki yer
        e.offsetLocation(-r.left, -r.top);
        v.dispatchTouchEvent(e);
        Shadows.shadowOf(Looper.getMainLooper()).idle();
    }

    /** Pencerenin bu noktasına ms kadar basılı tutar; bu sırada parmak move piksel kayar. */
    void press(android.view.View v, float x, float y, int ms, int move) {
        long t = android.os.SystemClock.uptimeMillis();
        send(v, t, MotionEvent.ACTION_DOWN, x, y);
        if (move > 0) send(v, t, MotionEvent.ACTION_MOVE, x + move, y);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms));
        send(v, t, MotionEvent.ACTION_UP, x + move, y);
    }

    /** Çift dokunup ikincisinde (ya da üçüncüsünde) basılı tutar. */
    void twice(android.view.View v, int ms) {
        press(v, 80);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(150));
        press(v, ms);
    }

    void press(android.view.View v, int ms) {
        android.graphics.Rect r = place(v);
        press(v, v == s.pads[4] ? r.width() / 16f : r.width() / 2f, v == s.pads[4] ? r.height() / 16f : r.height() / 2f, ms, 0); // tahtada: sol üstteki açık kare (a8)
    }

    String pads() {
        String r = "";
        for (android.view.View v : s.pads) r += v.getVisibility() == View.VISIBLE ? place(v).toShortString() + " " : "- ";
        return r;
    }

    void waitPads(boolean on) throws Exception {
        for (int i = 0; i < 60 && (s.pads[0].getVisibility() == View.VISIBLE) != on; i++) step();
        for (android.view.View v : s.pads) if (!on) Assert.assertEquals(View.GONE, v.getVisibility());
        Assert.assertEquals(on, s.pads[0].getVisibility() == View.VISIBLE);
    }

    static android.graphics.Region touchable(android.view.View v) throws Exception {
        Object root = v.getRootSurfaceControl();
        java.lang.reflect.Field f = root.getClass().getDeclaredField("mTouchableRegion");
        f.setAccessible(true);
        return (android.graphics.Region) f.get(root);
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

    static final BufferedImage OTHER = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_RGB); // başka program

    /** Boş yere basılı tutunca gizlenir ve yardım etmez; yine basılı tutmak, üç hızlı dokunuş ya da bildirimdeki «Göster» geri getirir. */
    @Test public void hides() throws Exception {
        open();
        FakeReader.screen = OTHER;
        for (int i = 0; i < 20; i++) step();
        waitPads(false);
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        waitArrow(true);
        waitPads(true);
        System.out.println("dinlenen yerler: " + pads());
        // oyunun düğmeleri (ekrandan ölçüldü) ve taş konan kareler oyuna kalır
        int[][] game = {{57, 126, 173, 250}, {908, 21, 1059, 250}, {57, 1751, 183, 1879}, {908, 1751, 1034, 1879}};
        for (int i = 0; i < 4; i++)
            for (int[] g : game) Assert.assertFalse(s.pads[i].getVisibility() == View.VISIBLE && android.graphics.Rect.intersects(place(s.pads[i]), new android.graphics.Rect(g[0], g[1], g[2], g[3])));
        android.graphics.Rect board = place(s.pads[4]);
        Assert.assertEquals(88, board.left, 2);
        Assert.assertEquals(714, board.top, 2);
        Assert.assertEquals(1616, board.bottom, 2);
        android.graphics.Region light = touchable(s.pads[4]);
        for (int r = 0; r < 8; r++)
            for (int c = 0; c < 8; c++)
                for (float d = -.49f; d <= .5f; d += .07f)
                    for (float e = -.49f; e <= .5f; e += .07f) {
                        boolean in = light.contains(Math.round((c + .5f + d) * 112.86f), Math.round((r + .5f + e) * 112.86f));
                        if (((r + c) & 1) == 1) Assert.assertFalse("taş karesi " + r + "," + c, in);
                        else if (Math.abs(d) < .36 && Math.abs(e) < .36) Assert.assertTrue("açık kare " + r + "," + c, in);
                    }
        Assert.assertTrue(1 - (1 - ((WindowManager.LayoutParams) s.arrow.getLayoutParams()).alpha) * (1 - ((WindowManager.LayoutParams) s.pads[4].getLayoutParams()).alpha) <= .8f);
        Assert.assertEquals(1, busy()); // ok çıktı, rakibin cevabını arkada düşünüyor
        // her yerde: basılı tut gizler, yine basılı tut geri getirir
        for (android.view.View p : s.pads) {
            if (p.getVisibility() != View.VISIBLE) continue;
            press(p, 900); // çift dokunmadan basılı tutmak bir şey yapmaz
            Assert.assertFalse(s.hidden);
            twice(p, 600);
            Assert.assertTrue(s.hidden);
            Assert.assertFalse(shown());
            Assert.assertEquals(View.GONE, s.button.getVisibility());
            Assert.assertEquals("Gizlendi. Geri getirmek için yine çift dokunup basılı tut.", org.robolectric.shadows.ShadowToast.getTextOfLatestToast());
            for (int i = 0; i < 20; i++) step();
            Assert.assertEquals(0, busy());
            Assert.assertEquals(View.VISIBLE, p.getVisibility());
            press(p, 900);
            Assert.assertTrue(s.hidden);
            press(p, 80); // dokun, dokun, basılı tut da olur; gizliyken sayılan üç dokunuşla karışmaz
            taps(1, 1);
            Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(120));
            press(p, 80);
            taps(1, 1);
            Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(120));
            taps(1, 1);
            press(p, 600);
            Assert.assertFalse(s.hidden);
            Assert.assertEquals(View.VISIBLE, s.button.getVisibility());
            waitArrow(true);
            waitPads(true);
        }
        // iki ayrı dokunuş ve kayan parmak gizlemez; boşuna dokunuşta pencereler 3 sn çekilir (altta düğme varsa sonraki dokunuş ona gitsin)
        press(s.pads[0], 80);
        waitPads(true);
        press(s.pads[0], 80);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(450));
        Assert.assertFalse(s.hidden);
        waitPads(false);
        for (int i = 0; i < 45; i++) step();
        waitPads(true);
        press(s.pads[0], 300, 100, 900, 200);
        Assert.assertFalse(s.hidden);
        waitPads(false);
        for (int i = 0; i < 45; i++) step();
        waitPads(true);
        press(s.pads[0], 90);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(600));
        press(s.pads[0], 900); // geç kalan ikinci dokunuş: pencere çekildi, oyuna gider
        Assert.assertFalse(s.hidden);
        waitPads(false);
        for (int i = 0; i < 45; i++) step();
        waitPads(true);
        // başka programa geçince pencereler kalkar, oyuna dönünce gelir
        FakeReader.screen = OTHER;
        for (int i = 0; i < 9; i++) step();
        waitPads(false);
        FakeReader.screen = draw(v);
        waitPads(true);
        twice(s.pads[0], 900);
        Assert.assertTrue(s.hidden);
        System.out.println("gizli: " + note());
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
        FakeReader.screen = OTHER; // gizliyken de başka programın üstünde pencere kalmaz
        for (int i = 0; i < 9; i++) step();
        waitPads(false);
        FakeReader.screen = draw(v);
        waitPads(true);
        taps(2, 200);
        ShadowSystemClock.advanceBy(Duration.ofMillis(2000));
        taps(6, 400); // yavaş dokunuşlar oyundur, geri getirmez
        Assert.assertTrue(s.hidden);
        ShadowSystemClock.advanceBy(Duration.ofMillis(2000));
        taps(3, 220);
        Assert.assertFalse(s.hidden);
        System.out.println("açık: " + note());
        waitArrow(true);
        Assert.assertArrayEquals(v.b, s.helper.tracker.board()); // yeni konumu okudu
        System.out.println("geri gelince puan " + s.helper.score + ", derinlik " + s.helper.depth);
        // düşünürken gizlenirse ok sonradan çıkmaz
        waitPads(true);
        touch(0, 0);
        for (int i = 0; i < 12 && s.pads[0].getVisibility() != View.VISIBLE; i++) step();
        twice(s.pads[0], 700);
        Assert.assertTrue(s.hidden);
        for (int i = 0; i < 80; i++) { step(); Assert.assertFalse(shown()); }
        s.onStartCommand(new Intent().setAction(WatchService.SHOW), 0, 2);
        Assert.assertFalse(s.hidden);
        waitArrow(true);
        waitPads(true);
        // telefon taş karelerini ayırmazsa (tahta penceresi koyu kareden dokunuş alırsa) o pencere bir daha açılmaz
        press(s.pads[4], 170, 56, 900, 0);
        Assert.assertFalse(s.hidden);
        Assert.assertEquals(View.GONE, s.pads[4].getVisibility());
        Assert.assertEquals(View.VISIBLE, s.pads[0].getVisibility());
        twice(s.pads[0], 900);
        Assert.assertTrue(s.hidden);
        close(); // gizliyken durdurma
        for (int i = 0; i < 100 && busy() > 0; i++) Thread.sleep(20);
        Assert.assertEquals(0, busy());
    }

    /** Düğme sürüklenince (ya da basılı tutunca) altta ortada X çıkar; içine bırakılırsa program kapanır, başka yere bırakılırsa düğme orada kalır. */
    @Test public void closes() throws Exception {
        open();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        waitArrow(true);
        android.graphics.Rect at = place(s.button);
        Assert.assertEquals(View.GONE, s.closer.getVisibility());
        long t = android.os.SystemClock.uptimeMillis();
        send(s.button, t, MotionEvent.ACTION_DOWN, 20, 20);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(900));
        Assert.assertEquals(View.VISIBLE, s.closer.getVisibility());
        android.graphics.Rect x = place(s.closer);
        System.out.println("düğme " + at.toShortString() + ", X " + x.toShortString());
        Assert.assertEquals(540, x.centerX(), 1);
        Assert.assertTrue(x.bottom < 2340 - 135 && x.top > 1616); // gezinme çubuğunun üstünde, tahtanın altında
        send(s.button, t, MotionEvent.ACTION_UP, 20, 20);
        Assert.assertEquals(View.GONE, s.closer.getVisibility());
        Assert.assertTrue(shown()); // ne gizlendi, ne kapandı, ne baştan baktı
        // basılı tutmadan başka yere sürükle: sürüklemeye başlayınca X çıkar, düğme bırakıldığı yerde kalır
        t = android.os.SystemClock.uptimeMillis();
        send(s.button, t, MotionEvent.ACTION_DOWN, 20, 20);
        send(s.button, t, MotionEvent.ACTION_MOVE, 21, 20); // parmak titremesi sürükleme değildir
        Assert.assertEquals(View.GONE, s.closer.getVisibility());
        send(s.button, t, MotionEvent.ACTION_MOVE, 20 - 90, 20);
        Assert.assertEquals(View.VISIBLE, s.closer.getVisibility());
        send(s.button, t, MotionEvent.ACTION_MOVE, 20 - 610, 20); // yer pencereye göredir, pencere parmakla gider
        send(s.button, t, MotionEvent.ACTION_UP, 20, 20);
        Assert.assertEquals(at.left - 700, place(s.button).left);
        Assert.assertEquals(View.GONE, s.closer.getVisibility());
        Assert.assertFalse(Shadows.shadowOf(s).isStoppedBySelf());
        at = place(s.button);
        // X'e götür, içinden geçip geri çık, sonra içine bırak
        t = android.os.SystemClock.uptimeMillis();
        send(s.button, t, MotionEvent.ACTION_DOWN, 20, 20);
        float dx = x.centerX() - at.centerX(), dy = x.centerY() - at.centerY();
        send(s.button, t, MotionEvent.ACTION_MOVE, 20 + dx, 20 + dy);
        send(s.button, t, MotionEvent.ACTION_MOVE, 20, 20 - 300);
        Assert.assertFalse(Shadows.shadowOf(s).isStoppedBySelf());
        send(s.button, t, MotionEvent.ACTION_MOVE, 20 + 40, 20 + 260);
        Assert.assertEquals(x.centerX() + 40, place(s.button).centerX(), 1);
        send(s.button, t, MotionEvent.ACTION_UP, 20, 20);
        Assert.assertTrue(Shadows.shadowOf(s).isStoppedBySelf());
        Assert.assertEquals("Dama Yardımcısı kapandı.", org.robolectric.shadows.ShadowToast.getTextOfLatestToast());
        Assert.assertEquals(at.left, s.getSharedPreferences("dama", 0).getInt("x", -1)); // gelecek sefer düğme X'in yerinde açılmaz
        close();
    }

    static BufferedImage half(String file) throws Exception {
        BufferedImage im = ImageIO.read(new File(file)), h = new BufferedImage(540, 1170, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = h.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(im, 0, 0, 540, 1170, null);
        g.dispose();
        return h;
    }

    Hand finger;
    int used; // bakılmış dokunuş sayısı

    /** Yeni dokunuşu bekler; yarı boy ekrandaki yeri. Gelmezse null. */
    float[] tapped(int steps) throws Exception {
        List<org.robolectric.shadows.ShadowAccessibilityService.GestureDispatch> l = Shadows.shadowOf(finger).getGesturesDispatched();
        for (int i = 0; i < steps && l.size() == used; i++) { step(); l = Shadows.shadowOf(finger).getGesturesDispatched(); }
        if (l.size() == used) return null;
        android.graphics.RectF r = new android.graphics.RectF();
        l.get(used++).description().getStroke(0).getPath().computeBounds(r, true);
        return new float[]{r.left / 2, r.top / 2};
    }

    /** Otomatik oyun: gerçek menü ve bitiş görüntüsüyle iki oyun; kendisinin açmadığı oyuna dokunmaz, tutmayan dokunuşu yineler. */
    /** Satranç: fotoğraftan tanıtma, ok, rakibin hamlesi, gizleme, damaya dönüş. */
    @Test public void chess() throws Exception {
        final satranc.Ekran e = new satranc.Ekran(new Random(3));
        satranc.Pos b = satranc.Pos.start();
        File photo = new File(System.getProperty("java.io.tmpdir"), "satranc.png");
        ImageIO.write(e.big(2).draw(satranc.Ekran.screen(b, true)), "png", photo);
        android.net.Uri u = android.net.Uri.parse("content://resim/1");
        android.content.Context app = RuntimeEnvironment.getApplication();
        for (int i = 0; i < 2; i++) Shadows.shadowOf(app.getContentResolver()).registerInputStreamSupplier(u, new java.util.function.Supplier<java.io.InputStream>() {
            @Override public java.io.InputStream get() {
                try { return new java.io.FileInputStream(photo); } catch (java.io.IOException x) { throw new RuntimeException(x); }
            }
        });
        MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        a.onActivityResult(3, android.app.Activity.RESULT_OK, new Intent().setData(u));
        for (int i = 0; i < 500 && org.robolectric.shadows.ShadowToast.getTextOfLatestToast() == null; i++) { Thread.sleep(20); Shadows.shadowOf(Looper.getMainLooper()).idle(); }
        Assert.assertEquals("Satranç tahtasını tanıdım. Oyunu açabilirsin.", org.robolectric.shadows.ShadowToast.getTextOfLatestToast());
        Assert.assertEquals(WatchService.CHESS, WatchService.game(app.getSharedPreferences("dama", 0)));
        open();
        int[] l = new int[satranc.Pos.MAX];
        Random r = new Random(7);
        for (int ply = 0; ply < 20 && b.legal(l) > 0; ply++) {
            boolean mine = b.stm == 0;
            FakeReader.screen = e.draw(satranc.Ekran.screen(b, true));
            long t0 = System.nanoTime();
            for (int i = 0; i < 600; i++) {
                step();
                if (mine ? s.arrow.getVisibility() == View.VISIBLE && s.coach != null && s.coach.pos != null && java.util.Arrays.equals(s.coach.pos.at, b.at) : s.arrow.getVisibility() != View.VISIBLE && i > 12) break;
            }
            int n = b.legal(l), m = 0;
            if (mine) {
                Assert.assertEquals("ok yok, hamle " + ply, View.VISIBLE, s.arrow.getVisibility());
                Arrow k = s.arrow.arrow;
                for (int i = 0; i < n; i++) if (on(e, k, 0, l[i] & 63) && on(e, k, 1, l[i] >> 6 & 63)) m = l[i];
                Assert.assertNotEquals("geçersiz ok, hamle " + ply, 0, m);
                System.out.printf("%s puan %d, derinlik %d, %.0f ms%n", satranc.Pos.name(m), s.coach.score, s.coach.depth, (System.nanoTime() - t0) / 1e6);
            } else {
                Assert.assertNotEquals("ok gizlenmedi, hamle " + ply, View.VISIBLE, s.arrow.getVisibility());
                m = l[r.nextInt(n)];
            }
            e.mark1 = satranc.Pos.from(m) ^ 56;
            e.mark2 = satranc.Pos.to(m) ^ 56;
            b.play(m);
        }
        Assert.assertEquals(View.GONE, s.pads[4].getVisibility()); // satrançta tahtanın üstünde görünmez pencere olmaz
        // programdan damaya geçilir, oyun açıkken
        app.getSharedPreferences("dama", 0).edit().putInt("game", WatchService.CHECKERS).commit();
        s.game();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        waitArrow(true);
        Assert.assertNull(s.coach);
        Assert.assertArrayEquals(v.b, s.helper.tracker.board());
        close();
    }

    /** Durak: gerçek kaydın kareleri (-Dkayit=<klasör>) yatay ekranda; işaret doğru yerde mi, düğme kartlardan çekiliyor mu, gizlenince sayma sürüyor mu. */
    @Test @Config(qualifiers = "w832dp-h384dp-land-450dpi") public void durak() throws Exception {
        Assume.assumeNotNull(System.getProperty("kayit"));
        RuntimeEnvironment.getApplication().getSharedPreferences("dama", 0).edit().putInt("game", WatchService.DURAK).commit();
        open();
        int marks = 0;
        for (int n = 834; n <= 1060; n += 2) {
            BufferedImage im = ImageIO.read(new File(System.getProperty("kayit"), String.format("f%04d.png", n))), o = new BufferedImage(1170, 540, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = o.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.drawImage(im, 0, 0, 1170, 540, null);
            FakeReader.screen = o;
            for (int i = 0; i < 3 || FakeReader.screen != null && i < 200; i++) step();
            if (n % 20 == 4) { // kayıt burada durmuş gibi: karar verilsin
                for (int i = 0; i < 180 && (i < 40 || s.arrow.getVisibility() != View.VISIBLE); i++) step();
                durak.Seat q = s.seat;
                boolean on = s.arrow.getVisibility() == View.VISIBLE;
                System.out.println((n - 1) / 10. + " " + q.game + " -> " + (!on ? "-" : q.move == durak.Brain.PASS ? "düğme" : durak.Cards.name(q.move)));
                if (on) {
                    marks++;
                    Assert.assertTrue(q.move == durak.Brain.PASS || (q.game.mine >> q.move & 1) != 0);
                    android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(2340, 1080, android.graphics.Bitmap.Config.ARGB_8888);
                    android.graphics.Canvas c = new android.graphics.Canvas(b);
                    android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG);
                    c.drawBitmap(android.graphics.BitmapFactory.decodeFile(System.getProperty("kayit") + String.format("/f%04d.png", n)), null, new android.graphics.Rect(0, 0, 2340, 1080), p);
                    s.arrow.layout(0, 0, 2340, 1080);
                    c.saveLayerAlpha(null, 200);
                    s.arrow.draw(c);
                    c.restore();
                    WindowManager.LayoutParams at = (WindowManager.LayoutParams) s.button.getLayoutParams();
                    s.button.layout(0, 0, at.width, at.height);
                    c.translate(at.x, at.y);
                    s.button.draw(c);
                    EkranResmi.save(b, "durak" + n);
                    // ekran yansıtması kendi işaretimizi de görür: okuma değişmemeli
                    int move = q.move;
                    String said = q.game.toString();
                    BufferedImage own = new BufferedImage(1170, 540, BufferedImage.TYPE_INT_RGB);
                    Graphics2D h = own.createGraphics();
                    h.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                    h.drawImage(ImageIO.read(new File(System.getProperty("out"), "durak" + n + ".png")), 0, 0, 1170, 540, null);
                    FakeReader.screen = own;
                    for (int i = 0; i < 20; i++) step();
                    Assert.assertEquals(said, q.game.toString());
                    Assert.assertEquals(move, q.move);
                    Assert.assertTrue("düğme kartların üstünde: " + at.x + "," + at.y, at.x > 1900 && at.y < 700);
                }
            }
        }
        Assert.assertTrue("işaret " + marks, marks >= 5);
        Assert.assertEquals(View.VISIBLE, s.pads[0].getVisibility());
        close();
    }

    static boolean on(satranc.Ekran e, Arrow a, int i, int square) {
        int q = square ^ 56;
        return Math.abs(a.x[i] - e.x - ((q & 7) + .5f) * e.cell) < 4 && Math.abs(a.y[i] - e.y - ((q >> 3) + .5f) * e.cell) < 4;
    }

    @Test public void playsAlone() throws Exception {
        Assume.assumeNotNull(System.getProperty("menu"));
        final BufferedImage menu = half(System.getProperty("menu")), end = half(System.getProperty("bitis"));
        RuntimeEnvironment.getApplication().getSharedPreferences("dama", 0).edit().putBoolean("auto", true).commit();
        finger = Robolectric.buildService(Hand.class).create().get();
        finger.onServiceConnected();
        open();
        GameSim.View v = new GameSim.View();
        v.b = Rules.start();
        FakeReader.screen = draw(v);
        waitArrow(true);
        Assert.assertNull(tapped(60));
        Assert.assertEquals("Otomatik oyun: menüye dön, bot oyununu kendim açarım.", org.robolectric.shadows.ShadowToast.getTextOfLatestToast());
        Assert.assertTrue((((WindowManager.LayoutParams) s.button.getLayoutParams()).flags & WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) != 0);
        Random r = new Random(3);
        for (int game = 0; game < 2; game++) {
            if (game == 1) { // yuvarlak düğme tam menüdeki düğmenin üstünde
                WindowManager.LayoutParams at = (WindowManager.LayoutParams) s.button.getLayoutParams();
                at.x = 680;
                at.y = 1390;
            }
            FakeReader.screen = menu;
            float[] t = tapped(100);
            Assert.assertNotNull("menü", t);
            Assert.assertEquals(365, t[0], 3);
            Assert.assertEquals(721, t[1], 3);
            Assert.assertEquals(game == 1 ? View.GONE : View.VISIBLE, s.button.getVisibility());
            FakeReader.screen = OTHER; // açılış beklemesi
            for (int i = 0; i < 20; i++) step();
            Assert.assertEquals(View.VISIBLE, s.button.getVisibility());
            v = new GameSim.View();
            v.b = Rules.start();
            int missed = 0;
            for (int ply = 0; ply < 24; ply++) {
                boolean mine = ply % 2 == 0;
                byte[] q = mine ? v.b : Rules.flip(v.b);
                List<Rules.Step> l = Rules.legal(q.clone(), 0);
                if (l.isEmpty()) break;
                v.glow = v.veiled = 0;
                v.must = l.get(0).captured != 0;
                if (mine) for (Rules.Step m : l) v.glow |= 1 << m.from();
                if (mine && v.must) v.veiled = Rules.own(v.b) & ~v.glow;
                FakeReader.screen = draw(v);
                Rules.Step m = null;
                if (!mine) {
                    Assert.assertNull("sıra rakipteyken", tapped(25));
                    m = l.get(r.nextInt(l.size()));
                } else {
                    for (int go = 0; go < (ply == 4 ? 2 : 1); go++) { // bir kez oyun dokunuşu duymaz
                        if (go == 1) missed++;
                        StringBuilder squares = new StringBuilder();
                        float[] p = tapped(300);
                        Assert.assertNotNull("hamle " + ply, p);
                        int n = s.arrow.arrow.x.length;
                        for (int i = 0; i < n; i++) {
                            if (i > 0) p = tapped(20);
                            Assert.assertNotNull(p);
                            squares.append((int) Math.floor((p[0] - 44.25) / 56.43)).append(7 - (int) Math.floor((p[1] - 356.75) / 56.43)).append(' ');
                        }
                        m = null;
                        for (Rules.Step k : l) {
                            StringBuilder w = new StringBuilder();
                            for (int c : k.path) w.append(Rules.col(c)).append(Rules.row(c)).append(' ');
                            if (w.toString().equals(squares.toString())) m = k;
                        }
                        Assert.assertNotNull("geçersiz dokunuş " + squares, m);
                    }
                }
                byte[] n = Rules.play(q, m);
                v.b = mine ? n : Rules.flip(n);
            }
            Assert.assertEquals(1, missed);
            FakeReader.screen = end;
            t = tapped(100);
            Assert.assertNotNull("bitiş", t);
            Assert.assertEquals(165.5, t[0], 3);
            Assert.assertEquals(775.5, t[1], 3);
            System.out.println("otomatik oyun " + (game + 1) + ": " + used + " dokunuş");
        }
        // gizliyken oynamaz
        s.onStartCommand(new Intent(), 0, 3);
        v.b = Rules.start();
        v.glow = v.veiled = 0;
        FakeReader.screen = menu;
        Assert.assertNotNull(tapped(100));
        FakeReader.screen = draw(v);
        waitPads(true);
        twice(s.pads[0], 600);
        Assert.assertTrue(s.hidden);
        while (tapped(1) != null);
        Assert.assertNull(tapped(80));
        close();
        finger.onUnbind(null);
        Assert.assertNull(Hand.on);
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

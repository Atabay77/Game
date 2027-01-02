package dama.yardimci;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.AssetManager;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
import android.graphics.Region;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.hardware.input.InputManager;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.widget.Toast;
import dama.Arrow;
import dama.Auto;
import dama.Ends;
import dama.Engine;
import dama.Eval;
import dama.Frame;
import dama.Free;
import dama.Helper;
import dama.Gen;
import dama.Reader;
import dama.Screens;
import dama.Style;
import java.io.BufferedInputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.IntBuffer;
import java.util.Arrays;
import durak.Look;
import durak.Seat;
import satranc.Coach;
import satranc.Eye;

/** Ekranı izler, oku ve yuvarlak düğmeyi oyunun üstünde gösterir. */
public final class WatchService extends Service {
    /** Ana ekranda seçilen oyun. */
    static final int CHECKERS = 0, CHESS = 1, DURAK = 2;
    static final String STOP = "dama.yardimci.STOP", SHOW = "dama.yardimci.SHOW";
    static WatchService running;

    private static final int EVERY = 70; // ms
    private static final int HOLD = 400, TWICE = 400; // gizleyen / geri getiren hareket: dokun, TWICE içinde yeniden dokunup HOLD kadar basılı tut (ms)
    private static final int TAPS = 700; // geri getiren üç dokunuşun en uzun süresi (ms)

    private final Handler ui = new Handler(Looper.getMainLooper());
    private HandlerThread thread;
    private Handler work;
    private MediaProjection projection;
    private WindowManager wm;
    ArrowView arrow;
    ButtonView button;
    CloseView closer; // düğme sürüklenince ya da basılı tutulunca altta ortada çıkan X
    /**
     * Görünmez pencereler: çift dokunup basılı tutunca gizler, yine öyle yapınca geri getirir. Android başka programın üstünde parmağın basılı
     * kaldığını bildirmez, dokunuşu alan pencere de onu oyuna geri veremez; bu yüzden sadece dokunmanın oyuna gerekmediği yerlerdedirler
     * (0-3 tahtanın çevresi, 4 tahtanın taş konmayan kareleri) ve sadece ekranda tahta varken.
     */
    final View[] pads = new View[5];
    private Rect[] rooms; // pencerelerin yerleri; ekranda tahta yoksa null
    private Region light; // taş konmayan kareler, tahtanın penceresine göre
    private boolean aside; // boşuna bir dokunuş oldu: pencereler biraz çekilir, altta bir düğme varsa ikinci dokunuş ona gider
    private WindowManager.LayoutParams arrowAt;
    private volatile WindowManager.LayoutParams buttonAt;
    private Rect boardAt; // tahtanın ekrandaki yeri; bilinmiyorsa null
    private Rect[] parts; // Durak: düğmenin duramayacağı yerler (el, masa, oyunun düğmesi), sonuncusu duracağı yer; yoksa null
    private boolean held; // parmak düğmenin üstünde
    volatile boolean hidden; // ok ve düğme gizli, hesap yapılmıyor
    View watcher; // gizliyken ekrana dokunulduğunu duyan bir piksellik pencere
    private long tap1, tap2; // son iki dokunuşun zamanı
    Toast toast; // ekranda en son gösterilen yazı
    private SharedPreferences prefs;
    private int screenW, screenH;
    private volatile boolean stopped;

    // sadece iş parçacığında kullanılır
    private VirtualDisplay display;
    ImageReader reader;
    final Shot shot = new Shot();
    private long lastImage;
    private Reader.Board seen; // ekrandaki tahta
    private long nextRooms;
    Helper helper;
    volatile Coach coach; // satranç seçiliyken, yoksa null
    volatile Seat seat; // Durak seçiliyken, yoksa null
    private int savedRule;
    Auto auto;
    private Helper.Output output;
    private volatile long told; // ekrandaki yazımız bu zamana dek durur (boş yeri kapatır)

    /** Ekran yansıtmasından gelen görüntünün kopyası. */
    static final class Shot extends Frame {
        private int[] px = new int[0];
        private int stride;

        void copy(ByteBuffer b, int rowBytes, int w, int h) {
            this.w = w;
            this.h = h;
            stride = rowBytes / 4;
            if (px.length < stride * h) px = new int[stride * h];
            IntBuffer i = b.order(ByteOrder.LITTLE_ENDIAN).asIntBuffer();
            i.get(px, 0, Math.min(i.remaining(), stride * h)); // son satır kısa olabilir
        }

        @Override public int rgb(int x, int y) { // bellekte R, G, B, A
            int v = px[y * stride + x];
            return (v & 255) << 16 | v & 0xFF00 | v >> 16 & 255;
        }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent in, int flags, int id) {
        if (in == null || STOP.equals(in.getAction()) || SHOW.equals(in.getAction()) && projection == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (SHOW.equals(in.getAction())) hide(false);
        if (projection != null) return START_NOT_STICKY;
        Notification n = notification();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
        else startForeground(1, n);
        Intent data = in.getParcelableExtra("data");
        projection = data == null ? null : ((MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE)).getMediaProjection(in.getIntExtra("code", 0), data);
        if (projection == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        running = this;
        Errors.keep(this);
        projection.registerCallback(new MediaProjection.Callback() {
            @Override public void onStop() { stopSelf(); }
        }, ui);
        prefs = getSharedPreferences("dama", MODE_PRIVATE);
        savedRule = rule(prefs);
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        measure();
        addViews();
        thread = new HandlerThread("dama");
        thread.setUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override public void uncaughtException(Thread t, Throwable e) { failed(e); }
        });
        thread.start();
        work = new Handler(thread.getLooper());
        work.post(new Runnable() {
            @Override public void run() { open(); }
        });
        return START_NOT_STICKY;
    }

    /** Beklenmeyen hata: ana ekranda gösterilmek üzere saklanır, izleme durur. */
    private void failed(Throwable e) {
        Errors.save(this, e);
        ui.post(new Runnable() {
            @Override public void run() {
                say("Dama Yardımcısı durdu. Programı aç, «Son hata»yı gönder.");
                stopSelf();
            }
        });
    }

    private Notification notification() {
        NotificationManager m = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel c = new NotificationChannel("izle", "Oyunu izleme", NotificationManager.IMPORTANCE_LOW);
        c.setShowBadge(false);
        m.createNotificationChannel(c);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, WatchService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(this, "izle")
            .setSmallIcon(R.drawable.note)
            .setContentTitle(hidden ? "Dama Yardımcısı gizli" : "Dama Yardımcısı çalışıyor")
            .setContentText(hidden ? "Geri getirmek için boş bir yere çift dokunup basılı tut" : "Oyunu aç, sıra sendeyken ok çıkar")
            .setContentIntent(open)
            .setOngoing(true);
        if (hidden) {
            PendingIntent show = PendingIntent.getService(this, 2, new Intent(this, WatchService.class).setAction(SHOW), PendingIntent.FLAG_IMMUTABLE);
            b.addAction(new Notification.Action.Builder(null, "Göster", show).build());
        }
        return b.addAction(new Notification.Action.Builder(null, "Durdur", stop).build()).build();
    }

    // ---- oyunun üstündeki pencereler ----

    @SuppressWarnings("deprecation")
    private boolean measure() {
        Point p = new Point();
        wm.getDefaultDisplay().getRealSize(p);
        boolean changed = p.x != screenW || p.y != screenH;
        screenW = p.x;
        screenH = p.y;
        return changed;
    }

    private WindowManager.LayoutParams window(int w, int h, int flags) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, h, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        if (Build.VERSION.SDK_INT >= 30) p.setFitInsetsTypes(0);
        return p;
    }

    private void addViews() {
        for (int i = 0; i < pads.length; i++) {
            View v = pads[i] = new View(this);
            v.setVisibility(View.GONE);
            v.setOnTouchListener(hold);
            WindowManager.LayoutParams p = window(1, 1, 0);
            if (i == 4) p.alpha = .01f; // taşlara dokunuş bunun altından geçer: Android ancak saydam pencerede izin verir
            wm.addView(v, p);
        }
        arrow = new ArrowView(this);
        arrow.setVisibility(View.GONE);
        arrowAt = window(screenW, screenH, WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
        // pencerelerimiz üst üste daha koyu olursa Android oyuna dokunmayı engeller
        arrowAt.alpha = (Build.VERSION.SDK_INT >= 31 ? Math.min(.8f, ((InputManager) getSystemService(INPUT_SERVICE)).getMaximumObscuringOpacityForTouch()) : .8f) - .01f;
        wm.addView(arrow, arrowAt);
        final float dp = getResources().getDisplayMetrics().density;
        closer = new CloseView(this);
        closer.setVisibility(View.GONE);
        final int size = Math.round(50 * dp), slop = ViewConfiguration.get(this).getScaledTouchSlop(), x = Math.round(96 * dp);
        final WindowManager.LayoutParams closerAt = window(x, x, WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE);
        wm.addView(closer, closerAt);
        button = new ButtonView(this);
        button.state(Helper.NO_BOARD);
        buttonAt = window(size, size, 0);
        buttonAt.x = prefs.getInt("x", screenW - size - Math.round(8 * dp));
        buttonAt.y = prefs.getInt("y", Math.round(screenH * .84f));
        clamp(size);
        button.setOnTouchListener(new View.OnTouchListener() {
            float dx, dy;
            int x0, y0;
            boolean drag;
            final Runnable close = new Runnable() { // X çıkar
                @Override public void run() {
                    if (stopped) return;
                    button.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                    closerAt.x = (screenW - x) / 2;
                    closerAt.y = screenH - x - Math.round(56 * dp); // gezinme çubuğunun üstünde
                    wm.updateViewLayout(closer, closerAt);
                    closer.ready(inside());
                    closer.setVisibility(View.VISIBLE);
                }
            };

            /** Düğmenin ortası X'in içinde mi? */
            boolean inside() {
                float a = buttonAt.x + size / 2f - closerAt.x - x / 2f, b = buttonAt.y + size / 2f - closerAt.y - x / 2f;
                return a * a + b * b < x * x / 4f;
            }

            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        held = true;
                        dx = e.getRawX();
                        dy = e.getRawY();
                        x0 = buttonAt.x;
                        y0 = buttonAt.y;
                        drag = false;
                        ui.postDelayed(close, ViewConfiguration.getLongPressTimeout());
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        if (!drag && Math.abs(e.getRawX() - dx) + Math.abs(e.getRawY() - dy) < slop) return true;
                        if (!drag && closer.getVisibility() != View.VISIBLE) {
                            ui.removeCallbacks(close);
                            close.run();
                        }
                        drag = true;
                        buttonAt.x = x0 + Math.round(e.getRawX() - dx);
                        buttonAt.y = y0 + Math.round(e.getRawY() - dy);
                        clamp(size);
                        wm.updateViewLayout(button, buttonAt);
                        closer.ready(inside());
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        held = false;
                        ui.removeCallbacks(close);
                        boolean open = closer.getVisibility() == View.VISIBLE;
                        closer.setVisibility(View.GONE);
                        if (drag && inside() && e.getActionMasked() == MotionEvent.ACTION_UP) {
                            say("Dama Yardımcısı kapandı.");
                            stopSelf();
                            return true;
                        }
                        if (drag) offBoard();
                        else if (!open && e.getActionMasked() == MotionEvent.ACTION_UP) again();
                        prefs.edit().putInt("x", buttonAt.x).putInt("y", buttonAt.y).apply();
                        return true;
                }
                return true;
            }
        });
        wm.addView(button, buttonAt);
        auto();
        watcher = new View(this);
        watcher.setOnTouchListener(new View.OnTouchListener() {
            @Override public boolean onTouch(View v, MotionEvent e) {
                if (e.getActionMasked() != MotionEvent.ACTION_OUTSIDE || !hidden) return false;
                long t = e.getEventTime();
                boolean third = t - tap1 < TAPS;
                tap1 = tap2;
                tap2 = t;
                if (third) hide(false);
                return third;
            }
        });
    }

    /** Görünmez pencerelerin dokunuşu: dokunup hemen yeniden dokunan parmak basılı kalırsa gizler ya da geri getirir (arada bir dokunuş daha olabilir). */
    private final View.OnTouchListener hold = new View.OnTouchListener() {
        float x, y;
        boolean moved, again, want;
        long tapped = -TWICE; // son kısa dokunuşun bitişi
        View on;
        final Runnable done = new Runnable() {
            @Override public void run() {
                on.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                hide(want);
            }
        };
        final Runnable away = new Runnable() { // hareket değilmiş: belki alttaki bir şeye dokunuyor, pencereler çekilir
            @Override public void run() {
                aside = true;
                pads();
                ui.postDelayed(new Runnable() {
                    @Override public void run() {
                        aside = false;
                        pads();
                    }
                }, 3000);
            }
        };

        @Override public boolean onTouch(View v, MotionEvent e) {
            int a = e.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN) {
                ui.removeCallbacks(away);
                on = v;
                x = e.getRawX();
                y = e.getRawY();
                moved = false;
                again = e.getEventTime() - tapped < TWICE;
                if (!again) want = !hidden;
                if (v == pads[4] && rooms != null && !light((int) x - rooms[4].left, (int) y - rooms[4].top)) { // telefon taş karelerini ayırmıyor: tahtadan bir daha gelmemek üzere çekil
                    prefs.edit().putBoolean("whole", true).apply();
                    pads();
                } else if (again) ui.postDelayed(done, HOLD);
                return true;
            }
            moved |= Math.abs(e.getRawX() - x) + Math.abs(e.getRawY() - y) > 3 * ViewConfiguration.get(WatchService.this).getScaledTouchSlop();
            if (moved || a != MotionEvent.ACTION_MOVE) ui.removeCallbacks(done);
            if (a != MotionEvent.ACTION_UP) return true;
            boolean tap = !moved && e.getEventTime() - e.getDownTime() < HOLD;
            if (tap) tapped = e.getEventTime();
            if (tap) ui.postDelayed(away, TWICE);
            else if (moved) away.run();
            return true;
        }
    };

    /** Tahtanın bu noktası (birkaç piksel payla) taş konmayan karede mi? */
    private boolean light(int x, int y) { return new Region(light).op(x - 3, y - 3, x + 3, y + 3, Region.Op.INTERSECT); }

    /** Görünmez pencereleri yerlerine koyar; ekranda tahta yokken kaldırır. */
    private void pads() {
        for (int i = 0; i < pads.length && !stopped; i++) {
            View v = pads[i];
            Rect r = rooms == null || aside ? null : rooms[i];
            if (r != null && i == 4 && (Build.VERSION.SDK_INT < 33 || prefs.getBoolean("whole", false) || !only(v, light))) r = null;
            if (r == null) {
                v.setVisibility(View.GONE);
                continue;
            }
            WindowManager.LayoutParams p = (WindowManager.LayoutParams) v.getLayoutParams();
            p.x = r.left;
            p.y = r.top;
            p.width = r.width();
            p.height = r.height();
            wm.updateViewLayout(v, p);
            v.setVisibility(View.VISIBLE);
        }
    }

    /** Pencere yalnız bu yerlerde dokunuş alsın, kalanı alttaki oyuna geçsin (Android 13+). */
    private static boolean only(View v, Region r) {
        if (v.getRootSurfaceControl() == null) return false;
        v.getRootSurfaceControl().setTouchableRegion(r);
        return true;
    }

    /** Gizliyken ok ve düğme yoktur, hesap yapılmaz. Aynı hareketten başka üç hızlı dokunuş ve bildirimdeki «Göster» geri getirir. */
    private void hide(boolean h) {
        if (stopped || h == hidden) return;
        if (!h && seat == null) again(); // eski oyunu unutup baştan bakar (Durak kartları gizliyken de sayar)
        hidden = h;
        button.setVisibility(h ? View.GONE : View.VISIBLE);
        if (h) {
            arrow.show(null, 1);
            tap1 = tap2 = -TAPS;
            wm.addView(watcher, window(1, 1, WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH));
            say("Gizlendi. Geri getirmek için yine çift dokunup basılı tut.");
        } else {
            wm.removeView(watcher);
            toast.cancel();
        }
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(1, notification());
        MainActivity.refreshIfOpen();
    }

    private void say(String s) {
        if (toast != null) toast.cancel();
        toast = Toast.makeText(this, s, Toast.LENGTH_LONG);
        toast.show();
        told = SystemClock.uptimeMillis() + 4000;
    }

    /** Düğme taşları kapatmasın: tahtanın üstünde kaldıysa en yakın boş yere kayar. */
    private void offBoard() {
        int s = buttonAt.width, gap = s / 8;
        if (parts != null) {
            boolean on = false;
            for (int i = 0; i < parts.length - 1; i++) on |= Rect.intersects(parts[i], new Rect(buttonAt.x, buttonAt.y, buttonAt.x + s, buttonAt.y + s));
            if (!on || held) return;
            buttonAt.x = parts[parts.length - 1].centerX() - s / 2;
            buttonAt.y = parts[parts.length - 1].centerY() - s / 2;
            wm.updateViewLayout(button, buttonAt);
            return;
        }
        if (boardAt == null || held || !Rect.intersects(boardAt, new Rect(buttonAt.x, buttonAt.y, buttonAt.x + s, buttonAt.y + s))) return;
        int[][] spots = {{buttonAt.x, boardAt.bottom + gap}, {buttonAt.x, boardAt.top - gap - s}, {boardAt.right + gap, buttonAt.y}, {boardAt.left - gap - s, buttonAt.y}};
        int[] best = null;
        int way = Integer.MAX_VALUE;
        for (int[] p : spots) {
            int d = Math.abs(p[0] - buttonAt.x) + Math.abs(p[1] - buttonAt.y);
            if (p[0] < 0 || p[1] < 0 || p[0] + s > screenW || p[1] + s > screenH || d >= way) continue;
            best = p;
            way = d;
        }
        if (best == null) return;
        buttonAt.x = best[0];
        buttonAt.y = best[1];
        wm.updateViewLayout(button, buttonAt);
    }

    private void clamp(int size) {
        buttonAt.x = Math.max(0, Math.min(screenW - size, buttonAt.x));
        buttonAt.y = Math.max(0, Math.min(screenH - size, buttonAt.y));
    }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (button == null || !measure()) return;
        boardAt = null;
        parts = null;
        rooms = null;
        pads();
        clamp(buttonAt.width);
        wm.updateViewLayout(button, buttonAt);
        arrowAt.width = screenW;
        arrowAt.height = screenH;
        wm.updateViewLayout(arrow, arrowAt);
        work.post(new Runnable() {
            @Override public void run() { capture(); }
        });
    }

    // ---- iş parçacığı ----

    private void open() {
        try {
            output = new Helper.Output() {
                @Override public void board(Reader.Board b) {
                    seen = b;
                    nextRooms = 0;
                    float k = screenW / (float) shot.w;
                    final Rect r = b == null ? null : new Rect(Math.round(b.x * k), Math.round(b.y * k), Math.round((b.x + 8 * b.cell) * k), Math.round((b.y + 8 * b.cell) * k));
                    ui.post(new Runnable() {
                        @Override public void run() {
                            if (stopped) return;
                            boardAt = r;
                            offBoard();
                            if (r != null) return;
                            rooms = null;
                            pads();
                        }
                    });
                }

                @Override public void arrow(final Arrow a) {
                    final float scale = screenW / (float) shot.w;
                    ui.post(new Runnable() {
                        @Override public void run() { if (!stopped && !hidden) arrow.show(a, scale); }
                    });
                }

                @Override public void state(final int s) {
                    ui.post(new Runnable() {
                        @Override public void run() {
                            if (!stopped) button.state(s);
                        }
                    });
                }
            };
            helper = new Helper(new Engine[]{engine("us", Gen.US), engine("rus", Gen.RUS), engine("geri", Gen.BACK)}, output);
            Screens screens;
            try (InputStream in = new BufferedInputStream(getAssets().open("ekran.bin"))) { screens = Screens.read(in); }
            auto = new Auto(helper, screens, hand);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        helper.tracker.rule = savedRule;
        helper.mode(prefs.getInt("mod", Style.COMBO));
        if (Process.is64Bit()) helper.mates(Math.min(3, Runtime.getRuntime().availableProcessors() - 1));
        helper.cover = new Reader.Mask() { // yuvarlak düğmenin altı okunmaz
            @Override public boolean covers(float x, float y) {
                float k = screenW / (float) shot.w, r = buttonAt.width / 2f, dx = x * k - buttonAt.x - r, dy = y * k - buttonAt.y - r;
                return dx * dx + dy * dy < r * r;
            }
        };
        capture();
        if (game(prefs) == CHECKERS) helper.warmUp(1200); // kod ısınsın, ilk hamle de çabuk gelsin
        else other();
        step.run();
    }

    static int game(SharedPreferences p) { return p.getInt("game", p.getBoolean("chess", false) ? CHESS : CHECKERS); }

    /** Seçilen dama dışı oyuna geçer. */
    private void other() {
        if (game(prefs) == CHESS) chess(); else durak();
    }

    private void durak() {
        Look l;
        try (InputStream in = new BufferedInputStream(getAssets().open("durak.bin"))) {
            l = Look.read(in);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        Seat s = new Seat(l, output, new Seat.Place() {
            @Override public void at(Look l) { table(l); }
        });
        s.threads = Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors() - 1));
        s.warmUp(600);
        seat = s;
    }

    /** Durak masasının yeri: düğme kartların üstünde durmasın, gizleme hareketi boş yerlerde dinlensin. */
    private void table(Look l) {
        final Rect[] p = l == null ? null : new Rect[]{part(l, 0, 700, 1820, 922), part(l, 420, 130, 1400, 700), part(l, 20, 430, 420, 680), part(l, 1690, 350, 1790, 450)};
        final Rect[] r = l == null ? null : new Rect[]{part(l, 40, 0, 560, 430), part(l, 1480, 130, 1810, 690), null, null, null};
        ui.post(new Runnable() {
            @Override public void run() {
                if (stopped) return;
                parts = p;
                offBoard();
                rooms = r;
                pads();
            }
        });
    }

    private Rect part(Look l, int x0, int y0, int x1, int y1) {
        float k = screenW / (float) shot.w;
        return new Rect(Math.round(l.sx(x0) * k), Math.round(l.sy(y0) * k), Math.round(l.sx(x1) * k), Math.round(l.sy(y1) * k));
    }

    /** Satranca geçer: taşların saklanan görünüşünü okur; yoksa ilk dizilişi görünce öğrenir. */
    private void chess() {
        coach = new Coach(new satranc.Engine(20), output);
        try (DataInputStream in = new DataInputStream(new BufferedInputStream(new FileInputStream(look(this))))) {
            coach.eye = Eye.read(in);
        } catch (IOException e) {
            coach.eye = null;
        }
        coach.cover = helper.cover;
        coach.warmUp(1000);
    }

    /** Satranç taşlarının görünüşünün saklandığı dosya. */
    static File look(Context c) { return new File(c.getFilesDir(), "satranc.bin"); }

    static void save(Context c, Eye e) {
        try (DataOutputStream o = new DataOutputStream(new java.io.BufferedOutputStream(new FileOutputStream(look(c))))) {
            e.write(o);
        } catch (IOException x) { // saklanamazsa bir dahaki oyunda yeniden öğrenilir
            look(c).delete();
        }
    }

    /** Oyun değişti (ayar saklandı) ya da satrançta yeni görünüş tanıtıldı. */
    void game() {
        work.post(new Runnable() {
            @Override public void run() {
                if (helper == null) return;
                helper.rest();
                lastImage = SystemClock.uptimeMillis();
                if (coach != null) coach.again(lastImage); // oku siler
                coach = null;
                if (seat != null) {
                    seat.again();
                    table(null);
                }
                seat = null;
                auto.set(false);
                helper.again(lastImage);
                if (game(prefs) == CHECKERS) return;
                other();
                if (coach != null) coach.again(SystemClock.uptimeMillis()); else seat.again();
            }
        });
    }

    private Engine engine(String name, int rule) throws IOException {
        AssetManager a = getAssets();
        Eval eval;
        Ends ends;
        try (InputStream in = new BufferedInputStream(a.open(name + ".eval"), 1 << 16)) { eval = Eval.read(in); }
        try (InputStream in = new BufferedInputStream(a.open(name + ".ends"), 1 << 16)) { ends = Ends.read(in); }
        return new Engine(rule, eval, ends, 20);
    }

    /** Ekranı yarı boyda yansıtmaya başlar; ekran dönünce yeni boyla sürdürür. */
    private void capture() {
        if (stopped) return;
        int w = screenW / 2, h = screenH / 2;
        ImageReader old = reader;
        reader = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 3);
        if (display == null) {
            display = projection.createVirtualDisplay("dama", w, h, getResources().getDisplayMetrics().densityDpi,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader.getSurface(), null, null);
        } else {
            display.resize(w, h, getResources().getDisplayMetrics().densityDpi);
            display.setSurface(reader.getSurface());
        }
        if (old != null) old.close();
    }

    private final Runnable step = new Runnable() {
        @Override public void run() {
            if (stopped) return;
            look();
            work.postDelayed(this, EVERY);
        }
    };

    private void look() {
        long now = SystemClock.uptimeMillis();
        Image i = reader.acquireLatestImage();
        if (i != null) {
            Image.Plane p = i.getPlanes()[0];
            shot.copy(p.getBuffer(), p.getRowStride(), i.getWidth(), i.getHeight());
            i.close();
            lastImage = now;
        }
        // ekran değişmeyince yeni görüntü gelmez; karar için biraz daha bakılır, sonra beklenir
        if (hidden) helper.rest();
        if (shot.w == 0) return;
        if (seat != null) {
            if (now - lastImage > 6000) return;
            seat.idle = hidden;
            seat.frame(shot, now);
            return;
        }
        if (coach != null) {
            if (now - lastImage > 6000) return;
            coach.idle = hidden;
            coach.frame(shot, now);
            if (coach.fresh) {
                coach.fresh = false;
                save(this, coach.eye);
            }
            rooms(now);
            return;
        }
        auto.set(!hidden && Hand.on != null && prefs.getBoolean("auto", false));
        auto.tick(shot, now); // ekran kımıldamasa da sürer
        if (now - lastImage > 6000) return;
        helper.idle = hidden;
        helper.frame(shot, now);
        rooms(now);
        if (helper.tracker.rule != savedRule) {
            savedRule = helper.tracker.rule;
            prefs.edit().putInt("rule", savedRule).apply();
        }
    }

    private void rooms(long now) {
        if (seen == null || now < nextRooms || nextRooms != 0 && now <= told) return;
        nextRooms = now + 1000;
        findRooms(seen);
    }

    /** Tahtanın çevresindeki boş yerleri ve taş konmayan karelerini ekranın ölçülerine çevirir. */
    private void findRooms(Reader.Board b) {
        float k = screenW / (float) shot.w, c = b.cell * k;
        int[][] at = Free.around(shot, b, hidden ? null : helper.cover);
        final Rect[] r = new Rect[pads.length];
        for (int i = 0; i < 4; i++) if (at[i] != null) r[i] = new Rect(Math.round(at[i][0] * k), Math.round(at[i][1] * k), Math.round(at[i][2] * k), Math.round(at[i][3] * k));
        if (!b.full) r[4] = new Rect(Math.round(b.x * k), Math.round(b.y * k), Math.round(b.x * k + 8 * c), Math.round(b.y * k + 8 * c));
        final Region l = b.full ? null : new Region(0, 0, r[4].width(), r[4].height()); // satrançta her kare oyunundur
        for (int s = 0; s < 32 && !b.full; s++) { // taşın biraz dışına dokunmak da oyunun
            int x = Math.round(b.cx(s) * k) - r[4].left, y = Math.round(b.cy(s) * k) - r[4].top, h = Math.round(.62f * c);
            l.op(x - h, y - h, x + h, y + h, Region.Op.DIFFERENCE);
        }
        ui.post(new Runnable() {
            @Override public void run() {
                if (stopped || boardAt == null || Arrays.equals(r, rooms)) return;
                rooms = r;
                light = l;
                pads();
            }
        });
    }

    /** Baştan bak: tahtayı ve oyunu yeniden tanır. */
    private void again() {
        work.post(new Runnable() {
            @Override public void run() {
                if (helper == null) return;
                lastImage = SystemClock.uptimeMillis();
                if (seat != null) seat.again(); else if (coach != null) coach.again(lastImage); else helper.again(lastImage);
            }
        });
    }

    /** Saklanan kural; 1.0.6'da «Rus» görünen oyun aslında damı 1 kare giden oyun da olabilir: dam uzağa gidince yine Rus olur. */
    static int rule(SharedPreferences p) { return p.getInt("rule", p.getBoolean("rus", false) ? Gen.BACK : Gen.US); }

    void rule(final int rule) {
        work.post(new Runnable() {
            @Override public void run() {
                if (helper == null) return;
                savedRule = rule;
                helper.tracker.rule = rule;
                lastImage = SystemClock.uptimeMillis();
                helper.again(lastImage);
            }
        });
    }

    /** Otomatik oyunun dokunuşları ve söyledikleri (iş parçacığından çağrılır). */
    private final Auto.Hand hand = new Auto.Hand() {
        @Override public void tap(float x, float y) {
            final float k = screenW / (float) shot.w, sx = x * k, sy = y * k;
            ui.post(new Runnable() {
                @Override public void run() {
                    if (stopped || hidden) return;
                    boolean under = new Rect(buttonAt.x, buttonAt.y, buttonAt.x + buttonAt.width, buttonAt.y + buttonAt.height).contains(Math.round(sx), Math.round(sy));
                    if (!under) { touch(sx, sy); return; }
                    button.setVisibility(View.GONE); // yuvarlak düğme tam orada duruyor: biraz çekilir
                    ui.postDelayed(new Runnable() {
                        @Override public void run() { touch(sx, sy); }
                    }, 150);
                    ui.postDelayed(new Runnable() {
                        @Override public void run() { if (!stopped && !hidden) button.setVisibility(View.VISIBLE); }
                    }, 700);
                }
            });
        }

        private void touch(float x, float y) {
            if (!stopped && Hand.on != null) Hand.on.tap(x, y);
        }

        @Override public void say(final int what) {
            ui.post(new Runnable() {
                @Override public void run() {
                    if (stopped) return;
                    if (what == Auto.FAIL) prefs.edit().putBoolean("auto", false).apply();
                    WatchService.this.say(what == Auto.ASK ? "Otomatik oyun: menüye dön, bot oyununu kendim açarım."
                        : what == Auto.LOST ? "Otomatik oyun: bu ekranı tanımadım. Menüye dönersen sürdürürüm." : "Dokunuşlar işe yaramadı, otomatik oyunu durdurdum.");
                    auto();
                    MainActivity.refreshIfOpen();
                }
            });
        }
    };

    /** Otomatik oyun açılıp kapanınca: düğmede yeşil nokta, oynarken ekran kararmaz. */
    void auto() {
        boolean on = Hand.on != null && prefs.getBoolean("auto", false) && game(prefs) == CHECKERS;
        button.auto(on);
        buttonAt.flags = on ? buttonAt.flags | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON : buttonAt.flags & ~WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON;
        wm.updateViewLayout(button, buttonAt);
    }

    void mode(final int mode) {
        work.post(new Runnable() {
            @Override public void run() {
                if (helper == null) return;
                lastImage = SystemClock.uptimeMillis();
                helper.mode(mode);
            }
        });
    }

    @Override public void onDestroy() {
        stopped = true;
        if (running == this) running = null;
        if (arrow != null) wm.removeView(arrow);
        if (button != null) wm.removeView(button);
        if (closer != null) wm.removeView(closer);
        for (View v : pads) if (v != null) wm.removeView(v);
        if (hidden) wm.removeView(watcher);
        if (projection != null) projection.stop();
        if (helper != null) helper.stop();
        Coach c = coach;
        if (c != null) c.stop();
        if (thread != null) {
            work.removeCallbacksAndMessages(null);
            work.post(new Runnable() {
                @Override public void run() {
                    if (helper != null) helper.rest();
                    if (display != null) display.release();
                    if (reader != null) reader.close();
                }
            });
            thread.quitSafely();
        }
        MainActivity.refreshIfOpen();
        super.onDestroy();
    }
}

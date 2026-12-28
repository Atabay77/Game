package dama.yardimci;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.AssetManager;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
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
import dama.Ends;
import dama.Engine;
import dama.Eval;
import dama.Frame;
import dama.Helper;
import dama.Reader;
import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.IntBuffer;

/** Ekranı izler, oku ve yuvarlak düğmeyi oyunun üstünde gösterir. */
public final class WatchService extends Service {
    static final String STOP = "dama.yardimci.STOP", SHOW = "dama.yardimci.SHOW";
    static WatchService running;

    private static final int EVERY = 70; // ms
    private static final int TAPS = 700; // geri getiren üç dokunuşun en uzun süresi (ms)

    private final Handler ui = new Handler(Looper.getMainLooper());
    private HandlerThread thread;
    private Handler work;
    private MediaProjection projection;
    private WindowManager wm;
    ArrowView arrow;
    ButtonView button;
    private WindowManager.LayoutParams arrowAt;
    private volatile WindowManager.LayoutParams buttonAt;
    private Rect boardAt; // tahtanın ekrandaki yeri; bilinmiyorsa null
    private boolean held; // parmak düğmenin üstünde
    volatile boolean hidden; // ok ve düğme gizli, hesap yapılmıyor
    View watcher; // gizliyken düğmenin yerinde duran görünmez pencere: basılı tutulunca geri getirir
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
    Helper helper;
    private boolean savedRule;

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
        savedRule = prefs.getBoolean("rus", false);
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
            .setContentText(hidden ? "Geri getirmek için düğmenin yerine basılı tut" : "Oyunu aç, sıra sendeyken ok çıkar")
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
        arrow = new ArrowView(this);
        arrow.setVisibility(View.GONE);
        arrowAt = window(screenW, screenH, WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
        // daha koyu olursa Android oyuna dokunmayı engeller
        arrowAt.alpha = Build.VERSION.SDK_INT >= 31 ? Math.min(.8f, ((InputManager) getSystemService(INPUT_SERVICE)).getMaximumObscuringOpacityForTouch()) : .8f;
        wm.addView(arrow, arrowAt);
        final float dp = getResources().getDisplayMetrics().density;
        final int size = Math.round(50 * dp), slop = ViewConfiguration.get(this).getScaledTouchSlop();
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
            final Runnable hold = new Runnable() {
                @Override public void run() {
                    held = false;
                    button.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                    hide(true);
                }
            };

            @Override public boolean onTouch(View v, MotionEvent e) {
                if (hidden) return true;
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        held = true;
                        dx = e.getRawX();
                        dy = e.getRawY();
                        x0 = buttonAt.x;
                        y0 = buttonAt.y;
                        drag = false;
                        ui.postDelayed(hold, ViewConfiguration.getLongPressTimeout());
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        if (!drag && Math.abs(e.getRawX() - dx) + Math.abs(e.getRawY() - dy) < slop) return true;
                        drag = true;
                        ui.removeCallbacks(hold);
                        buttonAt.x = x0 + Math.round(e.getRawX() - dx);
                        buttonAt.y = y0 + Math.round(e.getRawY() - dy);
                        clamp(size);
                        wm.updateViewLayout(button, buttonAt);
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        held = false;
                        ui.removeCallbacks(hold);
                        if (drag) offBoard();
                        else if (e.getActionMasked() == MotionEvent.ACTION_UP) again();
                        prefs.edit().putInt("x", buttonAt.x).putInt("y", buttonAt.y).apply();
                        return true;
                }
                return true;
            }
        });
        wm.addView(button, buttonAt);
        watcher = new View(this);
        watcher.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View v) {
                hide(false);
                return true;
            }
        });
        watcher.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { say("Dama Yardımcısı burada gizli. Geri getirmek için basılı tut."); }
        });
        watcher.setOnTouchListener(new View.OnTouchListener() {
            @Override public boolean onTouch(View v, MotionEvent e) {
                int a = e.getActionMasked();
                if (a != MotionEvent.ACTION_OUTSIDE && a != MotionEvent.ACTION_DOWN || !hidden) return false;
                long t = e.getEventTime();
                boolean third = t - tap1 < TAPS;
                tap1 = tap2;
                tap2 = t;
                if (third) hide(false);
                return third;
            }
        });
    }

    /**
     * Gizliyken ok ve düğme yoktur, hesap yapılmaz. Düğmenin yerine basılı tutmak geri getirir. Android başka programın üstünde
     * parmağın basılı kaldığını bildirmez, yalnız dokunulduğunu bildirir (ACTION_OUTSIDE); ekranın kalanında üç hızlı dokunuş geri getirir.
     */
    private void hide(boolean h) {
        if (stopped || h == hidden) return;
        if (!h) again(); // eski oyunu unutup baştan bakar
        hidden = h;
        button.setVisibility(h ? View.GONE : View.VISIBLE);
        if (h) {
            arrow.show(null, 1);
            tap1 = tap2 = -TAPS;
            wm.addView(watcher, spot());
            say("Gizlendi. Geri getirmek için aynı yere basılı tut.");
        } else {
            wm.removeView(watcher);
            toast.cancel();
        }
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(1, notification());
        MainActivity.refreshIfOpen();
    }

    /** Düğmenin yeri; gözle bulunamayacağı için her yandan biraz geniş, ama tahtanın üstüne taşmaz: taşlara dokunulabilsin. */
    private WindowManager.LayoutParams spot() {
        int s = buttonAt.width, x = buttonAt.x, y = buttonAt.y, m = s * 3 / 10;
        Rect r = new Rect(x - m, y - m, x + s + m, y + s + m), b = boardAt;
        if (b != null) {
            if (y >= b.bottom) r.top = Math.max(r.top, b.bottom);
            else if (y + s <= b.top) r.bottom = Math.min(r.bottom, b.top);
            else if (x >= b.right) r.left = Math.max(r.left, b.right);
            else if (x + s <= b.left) r.right = Math.min(r.right, b.left);
        }
        r.intersect(0, 0, screenW, screenH);
        WindowManager.LayoutParams p = window(r.width(), r.height(), WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH);
        p.x = r.left;
        p.y = r.top;
        return p;
    }

    private void say(String s) {
        if (toast != null) toast.cancel();
        toast = Toast.makeText(this, s, Toast.LENGTH_LONG);
        toast.show();
    }

    /** Düğme taşları kapatmasın: tahtanın üstünde kaldıysa en yakın boş yere kayar. */
    private void offBoard() {
        int s = buttonAt.width, gap = s / 8;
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
        clamp(buttonAt.width);
        wm.updateViewLayout(button, buttonAt);
        if (hidden) wm.updateViewLayout(watcher, spot());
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
            helper = new Helper(new Engine[]{engine("us"), engine("rus")}, new Helper.Output() {
                @Override public void board(Reader.Board b) {
                    float k = screenW / (float) shot.w;
                    final Rect r = new Rect(Math.round(b.x * k), Math.round(b.y * k), Math.round((b.x + 8 * b.cell) * k), Math.round((b.y + 8 * b.cell) * k));
                    ui.post(new Runnable() {
                        @Override public void run() {
                            if (stopped) return;
                            boardAt = r;
                            offBoard();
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
                            if (stopped) return;
                            if (s == Helper.NO_BOARD) boardAt = null;
                            button.state(s);
                        }
                    });
                }
            });
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        helper.tracker.rus = savedRule;
        if (Process.is64Bit()) helper.mates(Math.min(3, Runtime.getRuntime().availableProcessors() - 1));
        helper.cover = new Reader.Mask() { // yuvarlak düğmenin altı okunmaz
            @Override public boolean covers(float x, float y) {
                float k = screenW / (float) shot.w, r = buttonAt.width / 2f, dx = x * k - buttonAt.x - r, dy = y * k - buttonAt.y - r;
                return dx * dx + dy * dy < r * r;
            }
        };
        capture();
        helper.warmUp(1200); // kod ısınsın, ilk hamle de çabuk gelsin
        step.run();
    }

    private Engine engine(String name) throws IOException {
        AssetManager a = getAssets();
        Eval eval;
        Ends ends;
        try (InputStream in = new BufferedInputStream(a.open(name + ".eval"), 1 << 16)) { eval = Eval.read(in); }
        try (InputStream in = new BufferedInputStream(a.open(name + ".ends"), 1 << 16)) { ends = Ends.read(in); }
        return new Engine(name.equals("rus"), eval, ends, 20);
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
        if (hidden || shot.w == 0 || now - lastImage > 6000) return;
        helper.frame(shot, now);
        if (helper.tracker.rus != savedRule) {
            savedRule = helper.tracker.rus;
            prefs.edit().putBoolean("rus", savedRule).apply();
        }
    }

    /** Baştan bak: tahtayı ve oyunu yeniden tanır. */
    private void again() {
        work.post(new Runnable() {
            @Override public void run() {
                if (helper == null) return;
                lastImage = SystemClock.uptimeMillis();
                helper.again(lastImage);
            }
        });
    }

    void rule(final boolean rus) {
        work.post(new Runnable() {
            @Override public void run() {
                if (helper == null) return;
                savedRule = rus;
                helper.tracker.rus = rus;
                lastImage = SystemClock.uptimeMillis();
                helper.again(lastImage);
            }
        });
    }

    @Override public void onDestroy() {
        stopped = true;
        if (running == this) running = null;
        if (arrow != null) wm.removeView(arrow);
        if (button != null) wm.removeView(button);
        if (hidden) wm.removeView(watcher);
        if (projection != null) projection.stop();
        if (helper != null) helper.stop();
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

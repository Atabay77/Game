package dama.yardimci;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.media.projection.MediaProjectionConfig;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import dama.Frame;
import dama.Gen;
import dama.Photo;
import dama.Style;
import java.io.IOException;
import java.io.InputStream;

/** Tek ekran: kural, izin, Başlat / Durdur. */
public final class MainActivity extends Activity {
    static final int BG = 0xFF1B1411, CARD = 0xFF2A201B, TEXT = 0xFFF7EFE0, SUB = 0xFFBBAB9B, GREEN = 0xFF63CB8E, STOP = 0xFF4A3A32;
    private static MainActivity open;

    private SharedPreferences prefs;
    private LinearLayout page;
    private TextView start;
    private boolean wantStart;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Errors.keep(this);
        prefs = getSharedPreferences("dama", MODE_PRIVATE);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        root.setFitsSystemWindows(true);
        ScrollView scroll = new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(20), dp(24), dp(20), dp(8));
        scroll.addView(page);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        start = text("", 18, 0xFFFFFFFF, true);
        start.setGravity(Gravity.CENTER);
        start.setMinHeight(dp(58));
        start.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (WatchService.running != null) stopWatching(); else begin();
            }
        });
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.setMargins(dp(20), dp(12), dp(20), dp(20));
        root.addView(start, p);
        setContentView(root);
    }

    @Override protected void onResume() {
        super.onResume();
        open = this;
        draw();
        if (wantStart && Settings.canDrawOverlays(this)) begin();
        wantStart = false;
    }

    @Override protected void onPause() {
        if (open == this) open = null;
        super.onPause();
    }

    static void refreshIfOpen() {
        if (open != null) open.draw();
    }

    // ---- başlatma ----

    private void begin() {
        if (!Settings.canDrawOverlays(this)) {
            wantStart = true;
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            Toast.makeText(this, "«Dama Yardımcısı»nı bul ve izni aç, sonra geri dön", Toast.LENGTH_LONG).show();
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && !prefs.getBoolean("asked", false) && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            prefs.edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 2);
            return;
        }
        MediaProjectionManager m = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        startActivityForResult(Build.VERSION.SDK_INT >= 34 ? m.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay()) : m.createScreenCaptureIntent(), 1);
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code == 2) begin();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code == 3 && result == RESULT_OK && data != null && data.getData() != null) learn(data.getData());
        if (code != 1) return;
        if (result != RESULT_OK || data == null) {
            Toast.makeText(this, "Ekranı görme izni verilmedi", Toast.LENGTH_LONG).show();
            return;
        }
        startForegroundService(new Intent(this, WatchService.class).putExtra("code", result).putExtra("data", data));
        Toast.makeText(this, "Hazır. Şimdi oyunu aç", Toast.LENGTH_LONG).show();
        moveTaskToBack(true);
    }

    private void stopWatching() {
        stopService(new Intent(this, WatchService.class));
    }

    // ---- görünüş ----

    private void draw() {
        boolean on = WatchService.running != null, allowed = Settings.canDrawOverlays(this);
        page.removeAllViews();

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        ImageView icon = new ImageView(this);
        icon.setImageDrawable(getDrawable(R.mipmap.icon));
        top.addView(icon, new LinearLayout.LayoutParams(dp(56), dp(56)));
        LinearLayout names = new LinearLayout(this);
        names.setOrientation(LinearLayout.VERTICAL);
        names.setPadding(dp(14), 0, 0, 0);
        names.addView(text("Dama Yardımcısı", 22, TEXT, true));
        names.addView(text(!on ? "Kapalı" : WatchService.running.hidden ? "Çalışıyor, gizli" : "Çalışıyor", 15, on ? GREEN : SUB, false));
        top.addView(names, new LinearLayout.LayoutParams(0, -2, 1));
        page.addView(top);
        if (prefs.contains("error")) errorCard(prefs.getString("error", ""));

        final int game = WatchService.game(prefs);
        final boolean durak = game == WatchService.DURAK;
        gameCard(game);
        if (game == WatchService.CHECKERS) {
            modes();
            autoCard();
        }

        LinearLayout how = card("Nasıl kullanılır");
        how.addView(stepRow("1", "Başlat'a bas ve izin ver."));
        how.addView(stepRow("2", durak ? "Oyunu aç. Sıra sendeyken mavi işaret, oynayacağın kartı ya da basacağın düğmeyi gösterir." : "Oyunu aç. Sıra sendeyken mavi ok, oynayacağın taşı ve gideceği yeri gösterir."));
        how.addView(stepRow("3", durak ? "İşaret çıkmazsa ya da yanlış görünürse yuvarlak düğmeye dokun." : "Ok yanlış görünürse yuvarlak düğmeye dokun, baştan bakar."));
        how.addView(stepRow("4", "Gizlemek için boş bir yere çift dokun, ikincisinde parmağını basılı tut: " + (durak ? "oyuncuların üstü" : "tahtanın yukarısı" + (Build.VERSION.SDK_INT >= 33 && game == WatchService.CHECKERS ? ", aşağısı ya da taş konmayan açık kareler" : " ya da aşağısı")) + ". Geri getirmek için yine aynısını yap."));
        how.addView(stepRow("5", "Kapatmak için yuvarlak düğmeyi sürükle, altta çıkan X'in içine bırak."));

        if (game == WatchService.CHECKERS) rules();

        LinearLayout perms = card("İzin");
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(text("Oyunun üstünde gösterme", 16, TEXT, false), new LinearLayout.LayoutParams(0, -2, 1));
        row.addView(allowed ? text("Açık", 15, GREEN, true) : ask(new View.OnClickListener() {
            @Override public void onClick(View v) {
                startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            }
        }));
        perms.addView(row);
        if (!allowed) perms.addView(blocked());

        start.setText(on ? "Durdur" : "Başlat");
        start.setBackground(round(on ? STOP : ArrowView.BLUE, 16));
    }

    private void rules() {
        LinearLayout rules = card("Kural");
        int r = WatchService.rule(prefs);
        rules.addView(choice("Hepsi 1 kare gider", "Taş sadece öne alır, dam da 1 kare gider", r == Gen.US, rule(Gen.US)));
        rules.addView(choice("Hepsi 1 kare gider, taş geriye de alır", "Dam da 1 kare gider", r == Gen.BACK, rule(Gen.BACK)));
        rules.addView(choice("Rus daması", "Taş geriye de alır, dam uzağa gider", r == Gen.RUS, rule(Gen.RUS)));
        TextView note = text("Oyunda başka kurala uyan bir hamle görürse program kendisi değiştirir.", 13, SUB, false);
        note.setPadding(0, dp(6), 0, 0);
        rules.addView(note);
    }

    private void modes() {
        LinearLayout modes = card("Oyun modu");
        String[][] m = {{"Kazanma", "En sağlam hamleler"}, {"Kombo", "Bir hamlede 2-3 taş almaya oynar"}, {"Dalga geçme", "Kazanırken hemen bitirmez, önce taşlarını dam yapar"},
            {"Kaybeder gibi yapıp kazanma", "Bilerek taş verip zayıf görünür, sonra kazanmaya oynar"},
            {"Büyük kombo", "Kaybetmeyi göze alır, 3 ve daha çok taşı birden almaya çalışır"}};
        for (int i = 0; i < m.length; i++) {
            final int k = i;
            modes.addView(choice(m[i][0], m[i][1], prefs.getInt("mod", Style.COMBO) == i, new Runnable() {
                @Override public void run() {
                    prefs.edit().putInt("mod", k).apply();
                    if (WatchService.running != null) WatchService.running.mode(k);
                }
            }));
        }
    }

    /** Hangi oyun; yeni bir oyunun ekran görüntüsünden tanıtılması. */
    private void gameCard(int now) {
        boolean chess = now == WatchService.CHESS;
        LinearLayout c = card("Oyun");
        c.addView(choice("Dama", "Taşlar yerindeyken ya da oyunun ortasında, kendisi tanır", now == WatchService.CHECKERS, game(WatchService.CHECKERS)));
        c.addView(choice("Satranç", "Yeni oyun açınca taşları kendisi tanır", chess, game(WatchService.CHESS)));
        c.addView(choice("Durak", "Bota karşı, 36 kart, çevirmesiz. Kartları sayar", now == WatchService.DURAK, game(WatchService.DURAK)));
        if (now == WatchService.DURAK) {
            TextView note = text("Şimdilik yalnız bir oyunda çalışır: yatay ekranlı, tek bota karşı Durak (videosunu gönderdiğin). Yeni oyun başlamadan aç; ortasında açarsan daha önce çıkan kartları bilmez.", 13, SUB, false);
            note.setPadding(0, dp(8), 0, 0);
            c.addView(note);
            return;
        }
        TextView pick = text(learning ? "Bakıyor…" : "Ekran görüntüsünden tanıt", 15, 0xFFFFFFFF, true);
        pick.setPadding(dp(16), dp(9), dp(16), dp(9));
        pick.setBackground(round(STOP, 12));
        if (!learning) pick.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), 3);
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "Telefonda fotoğraf seçecek program yok", Toast.LENGTH_LONG).show();
                }
            }
        });
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.topMargin = dp(8);
        c.addView(pick, p);
        TextView note = text("Başka bir dama ya da satranç oyunu için: oyunu yeni başlat, taşlar oynamadan ekran görüntüsü al, burada seç. İnternet gerekmez." + (chess ? " Bota karşı oyunlar içindir: internette gerçek kişilere karşı kullanmak hile sayılır, hesabını kapatırlar." : ""), 13, SUB, false);
        note.setPadding(0, dp(8), 0, 0);
        c.addView(note);
    }

    private Runnable game(final int game) {
        return new Runnable() {
            @Override public void run() {
                if (WatchService.game(prefs) == game) return;
                prefs.edit().putInt("game", game).apply();
                changed();
            }
        };
    }

    private static void changed() {
        if (WatchService.running == null) return;
        WatchService.running.game();
        WatchService.running.auto();
    }

    private static boolean learning;

    /** Seçilen ekran görüntüsündeki oyunu tanır (arkada, bir iki saniye). */
    private void learn(final Uri u) {
        learning = true;
        draw();
        final Context app = getApplicationContext();
        new Thread() {
            @Override public void run() {
                String said;
                try {
                    Frame f = picture(app, u);
                    Photo p = f == null ? null : new Photo(f);
                    if (p == null) said = "Bu resim açılmadı, başkasını seç.";
                    else if (p.chess != null) {
                        WatchService.save(app, p.chess);
                        prefs.edit().putInt("game", WatchService.CHESS).apply();
                        said = "Satranç tahtasını tanıdım. Oyunu açabilirsin.";
                    } else if (p.checkers) {
                        prefs.edit().putInt("game", WatchService.CHECKERS).apply();
                        said = "Dama tahtasını tanıdım. Oyunu açabilirsin.";
                    } else said = "Tanıyamadım. Oyun yeni başlamış olmalı, tahtanın önünde pencere olmamalı.";
                } catch (IOException | RuntimeException | OutOfMemoryError e) {
                    said = "Bu resim açılmadı, başkasını seç.";
                }
                final String s = said;
                new Handler(Looper.getMainLooper()).post(new Runnable() {
                    @Override public void run() {
                        learning = false;
                        Toast.makeText(app, s, Toast.LENGTH_LONG).show();
                        changed();
                        refreshIfOpen();
                    }
                });
            }
        }.start();
    }

    /** Resmi, ekranı izlerken kullanılan boya (yaklaşık 540 piksel en) küçültüp okur. */
    static Frame picture(Context c, Uri u) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        decode(c, u, o);
        int side = Math.min(o.outWidth, o.outHeight);
        o.inJustDecodeBounds = false;
        o.inSampleSize = side >= 2160 ? 4 : side >= 1000 ? 2 : 1;
        Bitmap b = decode(c, u, o);
        if (b == null) return null;
        final int w = b.getWidth();
        final int[] px = new int[w * b.getHeight()];
        b.getPixels(px, 0, w, 0, 0, w, b.getHeight());
        Frame f = new Frame() {
            @Override public int rgb(int x, int y) { return px[y * w + x] & 0xFFFFFF; }
        };
        f.w = w;
        f.h = b.getHeight();
        b.recycle();
        return f;
    }

    private static Bitmap decode(Context c, Uri u, BitmapFactory.Options o) throws IOException {
        InputStream in = c.getContentResolver().openInputStream(u);
        try {
            return BitmapFactory.decodeStream(in, null, o);
        } finally {
            if (in != null) in.close();
        }
    }

    /** Otomatik oyun: açma kapama ve dokunma izni. */
    private void autoCard() {
        final boolean auto = prefs.getBoolean("auto", false);
        LinearLayout c = card("Otomatik oyun");
        c.addView(choice("Kendi kendine oynasın", "Oyunun menüsünü aç, telefonu bırak. Botla reyting oyununu açar, oynar, bitince yenisini açar.", auto, new Runnable() {
            @Override public void run() {
                prefs.edit().putBoolean("auto", !auto).apply();
                if (WatchService.running != null) WatchService.running.auto();
            }
        }));
        if (!auto) return;
        if (Hand.on == null) {
            LinearLayout row = new LinearLayout(this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(0, dp(6), 0, 0);
            row.addView(text("Ekrana dokunma izni", 16, TEXT, false), new LinearLayout.LayoutParams(0, -2, 1));
            row.addView(ask(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    String me = new ComponentName(MainActivity.this, Hand.class).flattenToString();
                    Bundle b = new Bundle();
                    b.putString(":settings:fragment_args_key", me); // listede bizim satır öne çıksın
                    startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).putExtra(":settings:fragment_args_key", me).putExtra(":settings:show_fragment_args", b));
                    Toast.makeText(MainActivity.this, "«Dama Yardımcısı»nı bul (indirilen uygulamalar içinde) ve aç", Toast.LENGTH_LONG).show();
                }
            }));
            c.addView(row);
            c.addView(blocked());
        }
        TextView note = text("Oyun, kendi kendine oynayan hesapları kapatabilir.", 13, SUB, false);
        note.setPadding(0, dp(8), 0, 0);
        c.addView(note);
    }

    private TextView ask(View.OnClickListener go) {
        TextView b = text("İzin ver", 15, 0xFFFFFFFF, true);
        b.setPadding(dp(16), dp(9), dp(16), dp(9));
        b.setBackground(round(ArrowView.BLUE, 12));
        b.setOnClickListener(go);
        return b;
    }

    /** Siteden kurulan programa telefon bu izinleri önce kapalı tutabilir. */
    private TextView blocked() {
        TextView help = text("Telefon izin vermiyorsa: buraya dokun, sağ üstteki ⋮ içinden «Kısıtlanmış ayarlara izin ver»i seç, sonra tekrar dene.", 13, SUB, false);
        help.setPadding(0, dp(10), 0, 0);
        help.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            }
        });
        return help;
    }

    /** Telefonda beklenmeyen bir hata olduysa: metni kopyalanıp gönderilebilir. */
    private void errorCard(final String error) {
        LinearLayout c = card("Son hata");
        c.addView(text(error.length() > 300 ? error.substring(0, 300) + "…" : error, 13, SUB, false));
        TextView copy = text("Kopyala", 15, 0xFFFFFFFF, true);
        copy.setPadding(dp(16), dp(9), dp(16), dp(9));
        copy.setBackground(round(STOP, 12));
        copy.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("hata", error));
                prefs.edit().remove("error").apply();
                draw();
            }
        });
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.topMargin = dp(10);
        c.addView(copy, p);
    }

    private LinearLayout card(String title) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        GradientDrawable g = new GradientDrawable();
        g.setColor(CARD);
        g.setCornerRadius(dp(18));
        c.setBackground(g);
        TextView t = text(title, 13, SUB, true);
        t.setPadding(0, 0, 0, dp(8));
        c.addView(t);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.topMargin = dp(14);
        page.addView(c, p);
        return c;
    }

    private View stepRow(String n, String s) {
        LinearLayout r = new LinearLayout(this);
        r.setPadding(0, dp(5), 0, dp(5));
        TextView k = text(n, 16, 0xFF6FB0FF, true);
        r.addView(k, new LinearLayout.LayoutParams(dp(26), -2));
        r.addView(text(s, 16, TEXT, false), new LinearLayout.LayoutParams(0, -2, 1));
        return r;
    }

    private View choice(String name, String about, boolean picked, final Runnable pick) {
        LinearLayout r = new LinearLayout(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setMinimumHeight(dp(56));
        r.addView(new Dot(this, picked), new LinearLayout.LayoutParams(dp(24), dp(24)));
        LinearLayout t = new LinearLayout(this);
        t.setOrientation(LinearLayout.VERTICAL);
        t.setPadding(dp(14), dp(6), 0, dp(6));
        t.addView(text(name, 16, TEXT, true));
        t.addView(text(about, 14, SUB, false));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.setContentDescription(name + (picked ? ", seçili" : ""));
        r.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                pick.run();
                draw();
            }
        });
        return r;
    }

    private Runnable rule(final int rule) {
        return new Runnable() {
            @Override public void run() {
                prefs.edit().putInt("rule", rule).apply();
                if (WatchService.running != null) WatchService.running.rule(rule);
            }
        };
    }

    /** Seçim yuvarlağı. */
    private static final class Dot extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final boolean on;

        Dot(Context c, boolean on) {
            super(c);
            this.on = on;
        }

        @Override protected void onDraw(Canvas c) {
            float u = getWidth() / 24f;
            p.setStyle(on ? Paint.Style.FILL : Paint.Style.STROKE);
            p.setStrokeWidth(2 * u);
            p.setColor(on ? ArrowView.BLUE : 0xFF8A7A6C);
            c.drawCircle(12 * u, 12 * u, (on ? 11 : 10) * u, p);
            if (!on) return;
            Path k = new Path();
            k.moveTo(7 * u, 12.4f * u);
            k.lineTo(10.6f * u, 16 * u);
            k.lineTo(17 * u, 8.6f * u);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            p.setStrokeWidth(2.4f * u);
            p.setColor(0xFFFFFFFF);
            c.drawPath(k, p);
        }
    }

    private Drawable round(int color, int radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(radius));
        return new RippleDrawable(ColorStateList.valueOf(0x40FFFFFF), g, null);
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setLineSpacing(0, 1.12f);
        if (bold) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return t;
    }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}

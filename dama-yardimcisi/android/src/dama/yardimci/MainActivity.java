package dama.yardimci;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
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
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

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
        boolean on = WatchService.running != null, rus = prefs.getBoolean("rus", false), allowed = Settings.canDrawOverlays(this);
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

        LinearLayout modes = card("Oyun modu");
        String[][] m = {{"Kazanma", "En sağlam hamleler"}, {"Kombo", "Bir hamlede 2-3 taş almaya oynar"}, {"Dalga geçme", "Kazanırken hemen bitirmez, önce taşlarını dam yapar"},
            {"Kaybeder gibi yapıp kazanma", "Bilerek taş verip zayıf görünür, sonra kazanmaya oynar"},
            {"Büyük kombo", "Kaybetmeyi göze alır, 3 ve daha çok taşı birden almaya çalışır"}};
        for (int i = 0; i < m.length; i++) {
            final int k = i;
            modes.addView(choice(m[i][0], m[i][1], prefs.getInt("mode", 0) == i, new Runnable() {
                @Override public void run() {
                    prefs.edit().putInt("mode", k).apply();
                    if (WatchService.running != null) WatchService.running.mode(k);
                }
            }));
        }

        LinearLayout how = card("Nasıl kullanılır");
        how.addView(stepRow("1", "Başlat'a bas ve izin ver."));
        how.addView(stepRow("2", "Oyunu aç. Sıra sendeyken mavi ok, oynayacağın taşı ve gideceği yeri gösterir."));
        how.addView(stepRow("3", "Ok yanlış görünürse yuvarlak düğmeye dokun, baştan bakar."));
        how.addView(stepRow("4", "Gizlemek için boş bir yere basılı tut: tahtanın yukarısı" + (Build.VERSION.SDK_INT >= 33 ? ", aşağısı ya da taş konmayan açık kareler" : " ya da aşağısı") + ". Geri getirmek için yine basılı tut."));
        how.addView(stepRow("5", "Kapatmak için yuvarlak düğmeye basılı tut, altta çıkan X'in içine sürükle."));

        LinearLayout rules = card("Kural");
        rules.addView(choice("Hepsi 1 kare gider", "Taş sadece öne alır, dam da 1 kare gider", !rus, rule(false)));
        rules.addView(choice("Rus daması", "Taş geriye de alır, dam uzağa gider", rus, rule(true)));
        TextView note = text("Oyunda öbür kurala uyan bir hamle görürse program kendisi değiştirir.", 13, SUB, false);
        note.setPadding(0, dp(6), 0, 0);
        rules.addView(note);

        LinearLayout perms = card("İzin");
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(text("Oyunun üstünde gösterme", 16, TEXT, false), new LinearLayout.LayoutParams(0, -2, 1));
        TextView state = text(allowed ? "Açık" : "İzin ver", 15, allowed ? GREEN : 0xFFFFFFFF, true);
        if (!allowed) {
            state.setPadding(dp(16), dp(9), dp(16), dp(9));
            state.setBackground(round(ArrowView.BLUE, 12));
            state.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                }
            });
        }
        row.addView(state);
        perms.addView(row);
        if (!allowed) {
            TextView help = text("Telefon izin vermiyorsa: buraya dokun, sağ üstteki ⋮ içinden «Kısıtlanmış ayarlara izin ver»i seç, sonra tekrar dene.", 13, SUB, false);
            help.setPadding(0, dp(10), 0, 0);
            help.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                }
            });
            perms.addView(help);
        }

        start.setText(on ? "Durdur" : "Başlat");
        start.setBackground(round(on ? STOP : ArrowView.BLUE, 16));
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

    private Runnable rule(final boolean rus) {
        return new Runnable() {
            @Override public void run() {
                prefs.edit().putBoolean("rus", rus).apply();
                if (WatchService.running != null) WatchService.running.rule(rus);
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

package dama.yardimci;

import android.content.Context;
import android.os.Build;
import java.io.PrintWriter;
import java.io.StringWriter;

/** Beklenmeyen hatayı saklar; ana ekran «Son hata» olarak gösterir. Hiçbir yere gönderilmez. */
final class Errors {
    private static boolean set;

    static void save(Context c, Throwable e) {
        StringWriter w = new StringWriter();
        e.printStackTrace(new PrintWriter(w));
        c.getSharedPreferences("dama", Context.MODE_PRIVATE).edit().putString("error", "Android " + Build.VERSION.SDK_INT + ", " + Build.MODEL + "\n" + w).commit();
    }

    /** Program çökerse de hata yazılsın. */
    static void keep(Context c) {
        if (set) return;
        set = true;
        final Context app = c.getApplicationContext();
        final Thread.UncaughtExceptionHandler old = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override public void uncaughtException(Thread t, Throwable e) {
                save(app, e);
                if (old != null) old.uncaughtException(t, e);
            }
        });
    }
}

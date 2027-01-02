package dama.yardimci;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.Intent;
import android.graphics.Path;
import android.view.accessibility.AccessibilityEvent;

/** Otomatik oyunun parmağı: ekrana dokunur. Ekrandaki yazıları okumaz, hiçbir olayı dinlemez. */
public final class Hand extends AccessibilityService {
    static Hand on; // izin verilmişse

    @Override protected void onServiceConnected() {
        on = this;
        if (WatchService.running != null) WatchService.running.auto();
        MainActivity.refreshIfOpen();
    }

    @Override public boolean onUnbind(Intent i) {
        if (on == this) on = null;
        if (WatchService.running != null) WatchService.running.auto();
        MainActivity.refreshIfOpen();
        return super.onUnbind(i);
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) { }
    @Override public void onInterrupt() { }

    void tap(float x, float y) {
        Path p = new Path();
        p.moveTo(x, y);
        dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p, 0, 60)).build(), null, null);
    }
}

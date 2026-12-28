package dama.yardimci;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.HapticFeedbackConstants;
import android.view.View;

/** Yuvarlak düğmeye basılı tutunca altta ortada çıkan X; düğme içine bırakılırsa program kapanır. */
final class CloseView extends View {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private boolean ready;

    CloseView(Context c) {
        super(c);
        setContentDescription("Kapat");
    }

    /** Düğme X'in üstünde mi: bırakılınca kapanacaksa büyür ve kırmızı olur. */
    void ready(boolean on) {
        if (on != ready) performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
        ready = on;
        invalidate();
    }

    @Override protected void onDraw(Canvas c) {
        float u = Math.min(getWidth(), getHeight()) / 96f, r = ready ? 44 : 30; // 96 birimlik çizim
        c.save();
        c.scale(u, u);
        p.setStyle(Paint.Style.FILL);
        p.setColor(0x33000000);
        c.drawCircle(48, 49.5f, r + 1.5f, p);
        p.setColor(ready ? 0xFFE0261B : 0xF02B211C);
        c.drawCircle(48, 48, r, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setColor(0xFFFFFFFF);
        p.setStrokeWidth(2);
        c.drawCircle(48, 48, r - 1, p);
        p.setStrokeWidth(4);
        c.drawLine(38.5f, 38.5f, 57.5f, 57.5f, p);
        c.drawLine(57.5f, 38.5f, 38.5f, 57.5f, p);
        c.restore();
    }
}

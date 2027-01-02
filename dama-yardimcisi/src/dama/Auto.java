package dama;

/**
 * Otomatik oyun: gösterilen hamleyi kendisi oynar, oyun bitince menüye döner, yeni bot oyunu açar.
 * Yalnız menüden kendisinin açtığı oyunda dokunur; kullanıcının açtığı oyunda (karşıda insan olabilir) ok göstermekle kalır.
 */
public final class Auto {
    public static final int ASK = 0, LOST = 1, FAIL = 2;

    public interface Hand {
        /** Ekrana dokun; yer karenin ölçeğindedir. */
        void tap(float x, float y);
        /** ASK: kullanıcı menüye dönmeli; LOST: ekran tanınmadı; FAIL: dokunuşlar işe yaramadı, durduruldu. */
        void say(int what);
    }

    private static final int CALM = 350, STEP = 350, AGAIN = 2500; // ms: ok çıkınca, dokunuşlar arasında, hamle olmayınca yeniden
    private final Helper helper;
    private final Screens screens;
    private final Hand hand;
    private boolean mine; // bu oyunu ben açtım
    private boolean on, told, lost;
    private Arrow last, taps; // taps: dokunulmakta olan hamle
    private int at, tries, redo, opened;
    private long next, blank = -1;

    public Auto(Helper helper, Screens screens, Hand hand) {
        this.helper = helper;
        this.screens = screens;
        this.hand = hand;
    }

    public void set(boolean on) {
        if (on == this.on) return;
        this.on = on;
        mine = told = lost = false;
        last = taps = null;
        tries = redo = opened = 0;
        blank = -1;
    }

    public void tick(Frame f, long now) {
        if (!on) return;
        if (taps != null) {
            if (now < next) return;
            hand.tap(taps.x[at], taps.y[at]);
            next = now + (++at < taps.x.length ? STEP : AGAIN);
            if (at == taps.x.length) taps = null;
            return;
        }
        int s = helper.state();
        if (s != Helper.NO_BOARD) {
            blank = -1;
            opened = 0;
            lost = false;
            Arrow a = helper.arrow();
            if (s == Helper.MOVE && a != null) play(a, now);
            return;
        }
        if (blank < 0) { blank = now; next = now + 600; }
        if (now < next) return;
        long t = System.nanoTime();
        int k = screens.find(f);
        next = now + Math.max(900, (System.nanoTime() - t) / 1000000 * 5); // telefon ısınmasın
        if (k == Screens.NONE) {
            if (mine && !lost && now - blank > 60000) { lost = true; hand.say(LOST); }
            return;
        }
        blank = now;
        if (k == Screens.MENU && ++opened > 5) { fail(); return; }
        mine = k == Screens.MENU;
        told = false;
        tries = redo = 0;
        hand.tap(screens.x, screens.y);
        next = now + (mine ? 5000 : 2500);
    }

    private void play(Arrow a, long now) {
        if (!mine) {
            if (!told) hand.say(ASK);
            told = true;
            return;
        }
        if (a != last) {
            if (last == null || a.x[0] != last.x[0] || a.y[0] != last.y[0] || a.x[1] != last.x[1]) tries = redo = 0;
            last = a;
            next = now + CALM;
        }
        if (now < next) return;
        if (++tries > 4) { // hamle olmuyor: ekran yanlış anlaşılmış olabilir, baştan bak
            tries = 0;
            if (++redo > 2) fail(); else helper.again(now);
            return;
        }
        taps = a;
        at = 0;
    }

    private void fail() {
        set(false);
        hand.say(FAIL);
    }
}

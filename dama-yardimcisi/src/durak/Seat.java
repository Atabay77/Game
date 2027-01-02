package durak;

import dama.Arrow;
import dama.Frame;
import dama.Helper;

/** Durak için bütün zincir (damadaki Helper'ın karşılığı): ekran karesi -> kartlar -> sayma -> en iyi kart -> işaret. Tek iş parçacığından çağrılır. */
public final class Seat {
    /** Oyunun ekrandaki yeri bulununca (left, right, height dolu) ya da kaybolunca (null). */
    public interface Place { void at(Look l); }

    public final Look look;
    public final Game game = new Game();
    final Brain brain = new Brain();
    private final Helper.Output out;
    private final Place place;
    public int thinkMillis = 1000, threads = 1;
    /** Deneme için: süre yerine oyun sayısı. */
    public int rounds;
    public boolean idle;
    /** Gösterilen hamle: 0-35 kart, Brain.PASS = düğme, -1 = yok. */
    public int move = -1;

    private int state = -1, button;
    private long hand, lost = -1, next, asked;
    private int answer = -1;
    private float left = -1, right;

    public Seat(Look look, Helper.Output out, Place place) {
        this.look = look;
        this.out = out;
        this.place = place;
    }

    /** Ekrana baştan bakar. Saydığı kartları unutmaz; yeni oyunu destenin çoğalmasından kendisi anlar. */
    public void again() {
        hide();
        game.relook();
        answer = -1;
        left = -1;
        next = 0;
        set(Helper.NO_BOARD);
    }

    public void frame(Frame f, long now) {
        if (now < next) return;
        look.gone = game.gone;
        Look.View v = look.look(f);
        if (!v.ok) {
            if (lost < 0) lost = now;
            if (now - lost < 600) return;
            hide();
            if (left >= 0) place.at(null);
            left = -1;
            set(Helper.NO_BOARD);
            next = now + 400;
            return;
        }
        if (look.left != left || look.right != right) {
            left = look.left;
            right = look.right;
            place.at(look);
        }
        view(v, now);
    }

    /** Okunmuş ekran. */
    void view(Look.View v, long now) {
        lost = -1;
        boolean news = game.see(v, now), mine = game.turn(now);
        if (move >= 0 && (v.handSet() != hand || v.button != button || news && (!mine || key() != asked))) hide();
        if (idle) hide();
        if (idle || move >= 0) return;
        if (!mine) { set(game.mine == 0 && game.deck == 0 ? Helper.OVER : Helper.WAIT); return; }
        long k = key();
        if (answer < 0 || k != asked) {
            answer = brain.think(info(), thinkMillis, rounds, threads, now);
            asked = k;
        }
        hand = game.mine;
        button = game.button;
        float u = (look.right - look.left) / 1820, r = 37 * u;
        Arrow a = null;
        if (answer == Brain.PASS) a = new Arrow(look.sx(195), look.sy(492), 90 * u, r, false);
        else for (int i = 0; i < v.hand.length; i++) if (v.hand[i] == answer) {
            float w = i + 1 < v.hand.length ? Math.min(210, v.at[i + 1] - v.at[i]) : 210;
            a = new Arrow(look.sx(v.at[i] + w / 2), look.sy(881), (w / 2 - 3) * u, r, true);
        }
        if (a == null) return;
        move = answer;
        out.arrow(a);
        set(Helper.MOVE);
    }

    private long key() { return (game.mine * 31 + game.table()) * 31 + game.button * 64 + game.deck; }

    private void hide() {
        if (move >= 0) out.arrow(null);
        move = -1;
    }

    private void set(int s) {
        if (s != state) out.state(s);
        state = s;
    }

    Brain.Info info() {
        Game g = game;
        Brain.Info f = new Brain.Info();
        f.mine = g.mine;
        f.bot = g.bot;
        f.unseen = g.unseen();
        f.table = g.table();
        int tops = 0;
        for (int i = 0; i < 6; i++) {
            if (g.low[i] < 0) continue;
            f.played++;
            if (g.top[i] < 0) f.open |= Cards.bit(g.low[i]); else tops++;
        }
        f.deck = g.deck;
        f.trump = g.trump;
        f.trumpCard = g.deck > 0 ? g.trumpCard : -1;
        f.attack = g.attack || f.table == 0;
        f.adding = g.button == Look.GIVE;
        f.botCount = Math.max(g.botCount(), Long.bitCount(f.bot));
        f.limit = Math.min(6, (f.attack ? f.botCount : Long.bitCount(f.mine)) + tops);
        return f;
    }

    /** İlk karar da çabuk gelsin diye kod ısınır. */
    public void warmUp(int millis) {
        Brain.Info f = new Brain.Info();
        f.mine = 0x3F;
        f.trumpCard = 35;
        f.trump = 3;
        f.unseen = Cards.ALL & ~0x3F & ~Cards.bit(35);
        f.botCount = 6;
        f.deck = 24;
        f.limit = 6;
        f.attack = true;
        brain.think(f, millis, 0, 1, 1);
    }
}

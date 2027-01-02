package satranc;

/** Satranç hamle arama: giderek derinleşen alfa-beta. Tek iş parçacığından kullanılır; stop başka yerden kesebilir. */
public final class Engine {
    public static final int MATE = 30000;
    private static final int MAX_PLY = 90, WORTH[] = {100, 320, 330, 500, 950, 20000, 100, 320, 330, 500, 950, 20000, 0};
    private final long[] keys, data;
    private final int mask;
    private final int[][] list = new int[MAX_PLY + 10][Pos.MAX], rank = new int[MAX_PLY + 10][Pos.MAX], killer = new int[MAX_PLY + 10][2];
    private final int[][] hist = new int[12][64];
    private final int[][] reply = new int[12][64]; // rakibin son hamlesine iyi gelen cevap
    private final int[] evals = new int[MAX_PLY + 10];
    private final Pos p = new Pos();
    public volatile boolean stop;
    private boolean out;
    private long end, limit;
    /** Son aramanın sonucu. */
    public int best, score, depth;
    public long nodes;

    public Engine(int bits) {
        keys = new long[1 << bits];
        data = new long[1 << bits];
        mask = (1 << bits) - 1;
    }

    public void clear() {
        java.util.Arrays.fill(keys, 0);
        java.util.Arrays.fill(data, 0);
        for (int[] h : hist) java.util.Arrays.fill(h, 0);
    }

    /** En iyi hamle; hamle yoksa 0. */
    public int go(Pos pos, long millis, int maxDepth, long maxNodes) {
        p.copy(pos);
        stop = out = false;
        nodes = 0;
        long t0 = System.nanoTime();
        end = t0 + millis * 1000000;
        limit = maxNodes;
        for (int[] k : killer) k[0] = k[1] = 0;
        for (int[] h : hist) for (int i = 0; i < 64; i++) h[i] /= 8;
        int[] l = new int[Pos.MAX];
        int n = p.legal(l);
        best = n == 0 ? 0 : l[0];
        score = depth = 0;
        if (n == 0) return 0;
        for (int d = 1; d <= maxDepth && d < MAX_PLY - 20; d++) {
            int w = 20, a = d < 5 ? -MATE : score - w, b = d < 5 ? MATE : score + w, v;
            while (true) {
                v = search(d, 0, a, b, false);
                if (out) break;
                w *= 4;
                if (v <= a && a > -MATE) a = w > 1000 ? -MATE : v - w; else if (v >= b && b < MATE) b = w > 1000 ? MATE : v + w; else break;
            }
            if (out) break;
            score = v;
            depth = d;
            if (n == 1 && d >= 6 || Math.abs(v) > MATE - 200 && MATE - Math.abs(v) <= d) break;
            if (System.nanoTime() - t0 > millis * 600000) break; // sıradaki derinlik yetişmez
        }
        return best;
    }

    private boolean over() {
        if ((++nodes & 1023) == 0 && depth > 0 && (stop || nodes > limit || System.nanoTime() > end)) out = true;
        return out;
    }

    private int search(int d, int ply, int alpha, int beta, boolean skip) {
        boolean pv = beta - alpha > 1;
        if (ply > 0) {
            if (p.draw()) return 0;
            alpha = Math.max(alpha, -MATE + ply);
            beta = Math.min(beta, MATE - ply - 1);
            if (alpha >= beta) return alpha;
        }
        boolean check = p.check();
        if (check) d++;
        if (d <= 0) return quiet(ply, alpha, beta);
        if (over()) return 0;
        if (ply >= MAX_PLY) return Eval.score(p);
        int at = (int) p.key & mask, move = 0;
        long e = keys[at] == p.key ? data[at] : 0;
        if (e != 0) {
            move = (int) e & 0x1FFFF;
            int v = (short) (e >>> 32), ed = (int) (e >>> 20 & 127), t = (int) (e >>> 17 & 3);
            if (v > MATE - 200) v -= ply; else if (v < -MATE + 200) v += ply;
            if (!pv && ply > 0 && ed >= d && (t == 0 || t == 1 && v >= beta || t == 2 && v <= alpha)) return v;
        }
        int ev = evals[ply] = check ? -MATE : Eval.score(p);
        boolean up = !check && ply > 1 && ev > evals[ply - 2];
        int o = p.stm * 6;
        if (!pv && !check && Math.abs(beta) < MATE - 200) {
            if (d <= 7 && ev - 80 * (d - (up ? 1 : 0)) >= beta) return ev;
            if (d >= 3 && !skip && ev >= beta && (p.bb[o + 1] | p.bb[o + 2] | p.bb[o + 3] | p.bb[o + 4]) != 0) {
                p.pass();
                int v = -search(d - 4 - d / 5 - Math.min(2, (ev - beta) / 200), ply + 1, -beta, -beta + 1, true);
                p.unpass();
                if (out) return 0;
                if (v >= beta) return Math.abs(v) > MATE - 200 ? beta : v;
            }
            if (d <= 3 && ev + 180 * d < alpha) {
                int v = quiet(ply, alpha, beta);
                if (v <= alpha) return v;
            }
        }
        if (d >= 5 && move == 0) d--; // iyi hamle bilinmiyorsa önce sığ bak
        int[] l = list[ply], r = rank[ply];
        int n = p.pseudo(l, true), prev = ply > 0 && p.n > 0 ? last() : 0, answer = prev == 0 ? 0 : reply[p.at[Pos.to(prev)]][Pos.to(prev)];
        for (int i = 0; i < n; i++) r[i] = rate(l[i], move, ply, answer);
        int top = -MATE, chosen = 0, tried = 0, a0 = alpha;
        for (int i = 0; i < n; i++) {
            int j = i;
            for (int k = i + 1; k < n; k++) if (r[k] > r[j]) j = k;
            int m = l[j], q = r[j];
            l[j] = l[i]; r[j] = r[i]; l[i] = m; r[i] = q;
            boolean calm = p.at[Pos.to(m)] == Pos.NONE && (m & (Pos.EP | 7 << 12)) == 0;
            if (!pv && !check && top > -MATE + 200 && calm) {
                if (d <= 6 && tried > 3 + d * d / (up ? 1 : 2)) continue;
                if (d <= 6 && ev + 100 + 90 * d <= alpha && q < 1000000) continue;
            } else if (!pv && top > -MATE + 200 && q < 0 && d <= 5 && see(m) < -100 * d) continue;
            int mover = p.at[Pos.from(m)];
            if (!p.play(m)) continue;
            tried++;
            int v;
            if (tried == 1) v = -search(d - 1, ply + 1, -beta, -alpha, false);
            else {
                int s = 0;
                if (d >= 3 && tried > (pv ? 4 : 2) && (calm || q < 0) && !check) {
                    s = (int) (.6 + Math.log(d) * Math.log(tried) / 2.2);
                    if (pv) s--;
                    if (!up) s++;
                    if (calm) s -= Math.max(-2, Math.min(2, hist[mover][Pos.to(m)] / 5000));
                    if (q >= 1000000 && calm) s--;
                    s = Math.max(0, Math.min(d - 2, s));
                }
                v = -search(d - 1 - s, ply + 1, -alpha - 1, -alpha, false);
                if (v > alpha && s > 0) v = -search(d - 1, ply + 1, -alpha - 1, -alpha, false);
                if (v > alpha && v < beta) v = -search(d - 1, ply + 1, -beta, -alpha, false);
            }
            p.undo();
            if (out) return 0;
            if (v > top) {
                top = v;
                if (v > alpha) {
                    alpha = v;
                    chosen = m;
                    if (ply == 0) best = m;
                }
            }
            if (alpha >= beta) {
                if (calm) {
                    if (killer[ply][0] != m) { killer[ply][1] = killer[ply][0]; killer[ply][0] = m; }
                    if (prev != 0) reply[p.at[Pos.to(prev)]][Pos.to(prev)] = m;
                    int g = Math.min(1600, d * d * 16);
                    learn(mover, Pos.to(m), g);
                    for (int k = 0; k < i; k++) if (p.at[Pos.to(l[k])] == Pos.NONE && (l[k] & (Pos.EP | 7 << 12)) == 0) learn(p.at[Pos.from(l[k])], Pos.to(l[k]), -g);
                }
                break;
            }
        }
        if (tried == 0 && top == -MATE) return check ? -MATE + ply : 0;
        int v = top > MATE - 200 ? top + ply : top < -MATE + 200 ? top - ply : top;
        keys[at] = p.key;
        data[at] = (chosen != 0 ? chosen : move) | (long) (top >= beta ? 1 : top > a0 ? 0 : 2) << 17 | 1L << 19 | (long) Math.max(0, d) << 20 | (long) (v & 0xFFFF) << 32;
        return top;
    }

    private int last() { return p.move(p.n - 1); }

    private void learn(int piece, int to, int g) { hist[piece][to] += g - hist[piece][to] * Math.abs(g) / 16000; }

    private int rate(int m, int first, int ply, int answer) {
        if (m == first) return 1 << 30;
        int c = (m & Pos.EP) != 0 ? 0 : p.at[Pos.to(m)], f = p.at[Pos.from(m)];
        if (c != Pos.NONE || Pos.promo(m) == Pos.Q) {
            int v = WORTH[c] * 16 - WORTH[f] / 16 + (Pos.promo(m) == Pos.Q ? 12000 : 0);
            return (c == Pos.NONE || WORTH[c] >= WORTH[f] && f % 6 != Pos.K || see(m) >= 0 ? 2000000 : -2000000) + v;
        }
        if (m == killer[ply][0]) return 1000002;
        if (m == killer[ply][1]) return 1000001;
        if (m == answer) return 1000000;
        return Pos.promo(m) != 0 ? -3000000 : hist[f][Pos.to(m)];
    }

    /** Yalnız almalar sürdükçe. */
    private int quiet(int ply, int alpha, int beta) {
        if (over()) return 0;
        if (p.draw()) return 0;
        boolean check = p.check();
        int top = -MATE + ply;
        if (ply >= MAX_PLY) return Eval.score(p);
        if (!check) {
            top = Eval.score(p);
            if (top >= beta) return top;
            alpha = Math.max(alpha, top);
        }
        int[] l = list[ply], r = rank[ply];
        int n = p.pseudo(l, check), stand = top;
        for (int i = 0; i < n; i++) r[i] = rate(l[i], 0, ply, 0);
        for (int i = 0; i < n; i++) {
            int j = i;
            for (int k = i + 1; k < n; k++) if (r[k] > r[j]) j = k;
            int m = l[j], q = r[j];
            l[j] = l[i]; r[j] = r[i];
            if (!check) {
                if (q < 0) break; // kaybettiren alma
                int c = (m & Pos.EP) != 0 ? 0 : p.at[Pos.to(m)];
                if (stand + WORTH[c] + (Pos.promo(m) != 0 ? 850 : 0) + 200 <= alpha) continue;
            }
            if (!p.play(m)) continue;
            int v = -quiet(ply + 1, -beta, -alpha);
            p.undo();
            if (out) return 0;
            if (v > top) {
                top = v;
                if (v > alpha) alpha = v;
                if (alpha >= beta) break;
            }
        }
        return top;
    }

    /** Karedeki karşılıklı almaların sonucu. */
    private int see(int m) {
        int t = Pos.to(m), s = Pos.from(m), c = 1 - p.stm, d = 0;
        long occ = (p.side[0] | p.side[1]) & ~(1L << s);
        int[] g = gain;
        g[0] = (m & Pos.EP) != 0 ? 100 : WORTH[p.at[t]];
        if ((m & Pos.EP) != 0) occ &= ~(1L << (t ^ 8));
        int on = WORTH[p.at[s]];
        while (true) {
            long a = p.attackers(t, occ) & occ & p.side[c];
            if (a == 0) break;
            int k = 0;
            while ((a & p.bb[c * 6 + k]) == 0) k++;
            if (k == Pos.K && (p.attackers(t, occ) & occ & p.side[1 - c]) != 0) break;
            d++;
            g[d] = on - g[d - 1];
            on = WORTH[k];
            long b = a & p.bb[c * 6 + k];
            occ &= ~(b & -b);
            c = 1 - c;
        }
        for (; d > 0; d--) g[d - 1] = -Math.max(-g[d - 1], g[d]);
        return g[0];
    }

    private final int[] gain = new int[34];
}

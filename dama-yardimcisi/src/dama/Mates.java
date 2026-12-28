package dama;

/** Arkada arayan iş parçacıkları: asıl motorla aynı belleği doldururlar. Tek iş parçacığından yönetilir. */
final class Mates {
    private final Engine main;
    private final Engine[] all;
    private Thread[] busy = {};

    Mates(Engine main, int n) {
        this.main = main;
        all = new Engine[n];
        for (int i = 0; i < n; i++) all[i] = new Engine(main);
    }

    /** Asıl motorun şimdiki konumuna en çok bu kadar süre bakılır. Sıra bendeyse hepsi, rakipteyse yalnız biri çalışır. */
    void start(boolean mine, final long millis) {
        busy = new Thread[mine ? all.length : 1];
        for (int i = 0; i < busy.length; i++) {
            final Engine e = all[i];
            e.copy(main);
            e.contempt = mine ? main.contempt : -main.contempt; // beraberlikten kaçınan hep benim
            e.keep = mine ? main.keep : -main.keep;
            e.thrift = mine ? main.thrift : -main.thrift;
            e.combo = mine ? main.combo : -main.combo;
            e.stop = false;
            busy[i] = new Thread("dama" + i) {
                @Override public void run() { e.go(millis, 60, Long.MAX_VALUE); }
            };
            busy[i].setUncaughtExceptionHandler(Thread.currentThread().getUncaughtExceptionHandler());
            busy[i].start();
        }
    }

    /** Hepsini durdurur, durmalarını bekler; en derine inmiş olanı (eşitse asıl motoru) döndürür. */
    Engine stop() {
        Engine best = main;
        for (int i = 0; i < busy.length; i++) all[i].stop = true;
        for (int i = 0; i < busy.length; i++) {
            boolean cut = false;
            while (true)
                try { busy[i].join(); break; } catch (InterruptedException e) { cut = true; }
            if (cut) Thread.currentThread().interrupt();
            if (all[i].depth > best.depth) best = all[i];
        }
        busy = new Thread[0];
        return best;
    }

    /** Asıl motorun şimdiki konumuna bakan var mı? */
    boolean on() {
        return busy.length > 0 && busy[0].isAlive() && all[0].own() == main.own() && all[0].opp() == main.opp() && all[0].kings() == main.kings();
    }
}

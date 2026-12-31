package it.educk.climo;

import android.app.AlarmManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import androidx.core.graphics.ColorUtils;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/* Disegno dei widget: ogni widget è un'immagine disegnata qui, con lo stile scelto dall'utente */
class Disegno {
    static final int ADESSO = 0, ORE = 1, GIORNI = 2, OROLOGIO = 3;

    static class Op { String citta = ""; int stile = 0, testo = 0, sfondo = 0, cornice = 50; boolean sveglia = false; }

    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private Canvas c;
    private float w, h;
    private int col, col2;
    private boolean chiaroBg, ombra;
    private Op op;
    private String nome;
    private JSONObject cur, H, D;
    private int hi;          // indice dell'ora attuale nell'elenco orario
    private float nowH;      // ora attuale con i minuti (es. 8.93)
    private int code;
    private int oggi;        // indice di oggi nei dati giornalieri (se i dati sono di ieri sera, è 1)
    private boolean giorno;
    private String vecchi = "";   // "agg. 09:15" se i dati hanno più di 2 ore

    /* rende il widget in un'immagine; w e h in dp */
    static Bitmap rendi(Context ctx, int tipo, Op op, WidgetDati.Citta ct, JSONObject m, float wdp, float hdp) {
        float dens = ctx.getResources().getDisplayMetrics().density;
        float f = 1f;
        double px = (double) wdp * dens * hdp * dens;
        if (px > 1100000d) f = (float) Math.sqrt(1100000d / px);
        int bw = Math.max(40, Math.round(wdp * dens * f)), bh = Math.max(40, Math.round(hdp * dens * f));
        Bitmap bm = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        cv.scale(bw / wdp, bh / hdp);
        Disegno d = new Disegno();
        d.c = cv; d.w = wdp; d.h = hdp; d.op = op; d.nome = ct == null ? "" : ct.nome;
        try { d.disegna(ctx, tipo, m); }
        catch (Exception e) { d.vuoto(); }
        return bm;
    }

    /* come rendi, ma per l'anteprima nelle impostazioni: l'orario, che nel widget scrive Android, qui è disegnato */
    static Bitmap anteprima(Context ctx, int tipo, Op op, WidgetDati.Citta ct, JSONObject m, float wdp, float hdp) {
        Bitmap bm = rendi(ctx, tipo, op, ct, m, wdp, hdp);
        if (tipo != OROLOGIO) return bm;
        Canvas cv = new Canvas(bm);
        cv.scale(bm.getWidth() / wdp, bm.getHeight() / hdp);
        Disegno d = new Disegno();
        d.c = cv; d.w = wdp; d.h = hdp; d.op = op;
        d.colori(false, 0, false);
        float s = scalaOrologio(wdp, hdp), x = wdp - 16 * s;
        Date ora = new Date();
        d.testo(new SimpleDateFormat("EEEE d MMMM", Locale.ITALIAN).format(ora), x, 19 * s, 14 * s, d.col, Paint.Align.RIGHT, false);
        d.testo(new SimpleDateFormat("HH:mm", Locale.ITALIAN).format(ora), x, 75 * s, 56 * s, d.col, Paint.Align.RIGHT, true);
        return bm;
    }

    static Bitmap messaggio(Context ctx, Op op, float wdp, float hdp, String t) {
        float dens = ctx.getResources().getDisplayMetrics().density;
        Bitmap bm = Bitmap.createBitmap(Math.max(40, Math.round(wdp * dens / 2)), Math.max(40, Math.round(hdp * dens / 2)), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        cv.scale(bm.getWidth() / wdp, bm.getHeight() / hdp);
        Disegno d = new Disegno();
        d.c = cv; d.w = wdp; d.h = hdp; d.op = op; d.nome = "";
        d.colori(false, 0, true);
        d.fondo();
        d.testo(t, wdp / 2, hdp / 2, 13, d.col, Paint.Align.CENTER, false);
        d.cornice();
        return bm;
    }

    private void vuoto() {
        colori(false, 0, true);
        fondo();
        testo("Dati non disponibili", w / 2, h / 2, 13, col2, Paint.Align.CENTER, false);
    }

    /* ---------- colori e fondo ---------- */
    private void colori(boolean gior, int cod, boolean sempre) {
        ombra = false; chiaroBg = false;
        switch (op.stile) {
            case 1: col = 0xFFF5F5F7; break;
            case 2: col = 0xFF1A1A1A; chiaroBg = true; break;
            case 3: col = 0xFFFFFFFF; ombra = true; break;
            default: col = op.testo == 1 ? 0xFF1A1A1A : 0xFFFFFFFF; ombra = op.testo != 1; chiaroBg = op.testo == 1; break;
        }
        col2 = ColorUtils.setAlphaComponent(col, 185);
    }

    private void fondo() {
        int a = Math.max(0, Math.min(100, op.sfondo)) * 255 / 100;
        RectF r = new RectF(0, 0, w, h);
        float rad = 16;
        Path cl = new Path();
        cl.addRoundRect(r, rad, rad, Path.Direction.CW);
        c.clipPath(cl);
        p.setStyle(Paint.Style.FILL);
        p.setShader(null);
        if (op.stile == 3) {
            int[] g = cielo();
            p.setShader(new LinearGradient(0, 0, 0, h, ColorUtils.setAlphaComponent(g[0], a), ColorUtils.setAlphaComponent(g[1], a), Shader.TileMode.CLAMP));
            c.drawRect(r, p);
            p.setShader(null);
        } else if (a > 0) {
            int base = op.stile == 1 ? 0xFF12151C : op.stile == 2 ? 0xFFF8F9FA : (op.testo == 1 ? 0xFFFFFFFF : 0xFF000000);
            p.setColor(ColorUtils.setAlphaComponent(base, a));
            c.drawRect(r, p);
        }
    }

    private void cornice() {
        int al = Math.max(0, Math.min(100, op.cornice)) * 255 / 100;
        if (al == 0) return;
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.5f);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setColor(ColorUtils.setAlphaComponent(col, al));
        float m = 0.75f, r = 15.25f, bh = w * 0.58f, bv = h * 0.55f;
        // due angoli opposti, con i bracci allungati: in alto a sinistra e in basso a destra
        Path a = new Path();
        a.moveTo(m + bh, m);
        a.lineTo(m + r, m);
        a.arcTo(new RectF(m, m, m + 2 * r, m + 2 * r), 270, -90);
        a.lineTo(m, m + bv);
        c.drawPath(a, p);
        Path b = new Path();
        b.moveTo(w - m - bh, h - m);
        b.lineTo(w - m - r, h - m);
        b.arcTo(new RectF(w - m - 2 * r, h - m - 2 * r, w - m, h - m), 90, -90);
        b.lineTo(w - m, h - m - bv);
        c.drawPath(b, p);
        p.setStyle(Paint.Style.FILL);
    }

    private int[] cielo() {
        if (!giorno) return new int[]{0xFF0B1020, 0xFF1C2540};
        int t = Icone.tipo(code);
        switch (t) {
            case 0: return new int[]{0xFF3A7BD5, 0xFF8FC3F5};
            case 1: return new int[]{0xFF4F86C8, 0xFF9DBFE0};
            case 3: return new int[]{0xFF8A949E, 0xFFC3CAD1};
            case 4: return new int[]{0xFF3C4A5E, 0xFF6C7F99};
            case 5: return new int[]{0xFF8FA3B8, 0xFFDCE5EE};
            case 6: return new int[]{0xFF2A2F42, 0xFF59627E};
            default: return new int[]{0xFF5F7388, 0xFFA9B6C6};
        }
    }

    /* ---------- testo ---------- */
    private void testo(String s, float x, float y, float size, int colore, Paint.Align al, boolean leggero) {
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        p.setTypeface(Typeface.create(leggero ? "sans-serif-light" : "sans-serif", Typeface.NORMAL));
        p.setTextSize(size);
        p.setColor(colore);
        p.setTextAlign(al);
        if (ombra) p.setShadowLayer(3, 0, 1, 0x80000000); else p.clearShadowLayer();
        c.drawText(s, x, y, p);
        p.clearShadowLayer();
    }

    /* colore della temperatura: blu, azzurro, bianco caldo, giallo, arancio, rosso (senza verde); più scuro su fondo chiaro */
    private static final double[] ST = {-5, 0, 10, 14, 18, 26, 34};
    private static final int[] SC = {0xFF7FA8FF, 0xFF8EC5FF, 0xFF86D0F0, 0xFFE3E8EC, 0xFFFFE07A, 0xFFFFB259, 0xFFFF7A59};
    /* riscrive un testo con il colore della forma, solo dentro le forme dell'icona */
    private void tinta(java.util.List<Icone.Forma> fs, String str, float x, float y, float size, boolean leggero) {
        if (fs == null) return;
        for (Icone.Forma f : fs) {
            c.save();
            c.clipPath(f.path);
            boolean o = ombra; ombra = false;
            testo(str, x, y, size, f.tinta, Paint.Align.LEFT, leggero);
            ombra = o;
            c.restore();
        }
    }

    private static int tc(double t, boolean chiaro) {
        int col = SC[SC.length - 1];
        if (t <= ST[0]) col = SC[0];
        else for (int k = 1; k < ST.length; k++) if (t <= ST[k]) { col = ColorUtils.blendARGB(SC[k - 1], SC[k], (float) ((t - ST[k - 1]) / (ST[k] - ST[k - 1]))); break; }
        return chiaro ? ColorUtils.blendARGB(col, 0xFF000000, 0.38f) : col;
    }

    /* colori che devono leggersi anche su sfondo chiaro */
    private int freddo() { return chiaroBg ? 0xFF2A6DAE : 0xFFBFE3FF; }
    private int caldo() { return chiaroBg ? 0xFFA84E0A : 0xFFFFC98A; }

    private float largo(String s, float size) {
        p.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
        p.setTextSize(size);
        return p.measureText(s);
    }

    /* accorcia con i puntini il testo che non entra */
    private String entro(String s, float size, float max) {
        if (largo(s, size) <= max) return s;
        while (s.length() > 1 && largo(s + "…", size) > max) s = s.substring(0, s.length() - 1);
        return s.trim() + "…";
    }

    /* linea morbida in un pezzo solo: niente nodi tra un'ora e l'altra; prima di "fino" è attenuata */
    private void curva(float[] x, float[] y, double[] t, float spessore, float fino) {
        int n = x.length;
        Path q = new Path();
        q.moveTo(x[0], y[0]);
        for (int i = 1; i < n; i++) {
            float k = (x[i] - x[i - 1]) / 3;
            float s0 = (y[i] - y[Math.max(0, i - 2)]) / 6, s1 = (y[Math.min(n - 1, i + 1)] - y[i - 1]) / 6;
            q.cubicTo(x[i - 1] + k, y[i - 1] + s0, x[i] - k, y[i] - s1, x[i], y[i]);
        }
        java.util.List<Float> pos = new java.util.ArrayList<>();
        java.util.List<Integer> tinte = new java.util.ArrayList<>();
        float lung = x[n - 1] - x[0];
        for (int i = 0; i < n; i++) {
            int tinta = tc(t[i], chiaroBg);
            if (i > 0 && x[i - 1] < fino && x[i] >= fino) {
                float f = (fino - x[0]) / lung;
                pos.add(f); tinte.add(ColorUtils.setAlphaComponent(tinta, 125));
                pos.add(Math.min(1, f + 0.001f)); tinte.add(tinta);
            }
            float f = (x[i] - x[0]) / lung;
            if (!pos.isEmpty() && f <= pos.get(pos.size() - 1)) continue;
            pos.add(f); tinte.add(x[i] < fino ? ColorUtils.setAlphaComponent(tinta, 125) : tinta);
        }
        int[] cc = new int[pos.size()]; float[] pp = new float[pos.size()];
        for (int i = 0; i < cc.length; i++) { cc[i] = tinte.get(i); pp[i] = pos.get(i); }
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(spessore);
        p.setColor(0xFFFFFFFF);
        p.setShader(new LinearGradient(x[0], 0, x[n - 1], 0, cc, pp, Shader.TileMode.CLAMP));
        c.drawPath(q, p);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
    }

    private static String g(double t) { return Math.round(t) + "°"; }

    private static String oraDa(String t) { return t.substring(11, 16); }

    private static String nomeGiorno(String data) {
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(data);
            String s = new SimpleDateFormat("EEE", Locale.ITALIAN).format(d);
            return s.substring(0, 1).toUpperCase(Locale.ITALIAN) + s.substring(1);
        } catch (Exception e) { return data; }
    }

    /* ---------- dati ---------- */
    private void leggi(JSONObject m) throws Exception {
        cur = m.getJSONObject("current"); H = m.getJSONObject("hourly"); D = m.getJSONObject("daily");
        code = cur.getInt("weather_code"); giorno = cur.getInt("is_day") == 1;
        /* se nel quarto d'ora attuale piove o nevica, l'icona non resta "nuvoloso" */
        JSONObject q = m.optJSONObject("minutely_15");
        if (q != null && code < 51) {
            JSONArray pq = q.optJSONArray("precipitation");
            double mm = 0;
            if (pq != null) for (int i = 0; i < Math.min(2, pq.length()); i++) mm = Math.max(mm, pq.optDouble(i, 0));
            if (mm >= 0.1) {
                boolean neve = cur.optDouble("temperature_2m", 5) <= 1;
                code = neve ? (mm >= 1 ? 73 : 71) : (mm >= 1.5 ? 65 : mm >= 0.5 ? 63 : 61);
            }
        }
        java.util.Calendar k = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"));
        k.setTimeInMillis(System.currentTimeMillis() + m.optLong("utc_offset_seconds", 0) * 1000L);
        String t = String.format(Locale.US, "%04d-%02d-%02dT%02d:%02d", k.get(java.util.Calendar.YEAR), k.get(java.util.Calendar.MONTH) + 1,
            k.get(java.util.Calendar.DAY_OF_MONTH), k.get(java.util.Calendar.HOUR_OF_DAY), k.get(java.util.Calendar.MINUTE));
        nowH = k.get(java.util.Calendar.HOUR_OF_DAY) + k.get(java.util.Calendar.MINUTE) / 60f;
        JSONArray ht = H.getJSONArray("time"), dt = D.getJSONArray("time");
        hi = 0;
        for (int i = 0; i < ht.length(); i++) if (ht.getString(i).substring(0, 13).compareTo(t.substring(0, 13)) >= 0) { hi = i; break; }
        long tDati = m.optLong("_t", 0), eta = System.currentTimeMillis() - tDati;
        if (tDati > 0 && eta > 2 * 3600000L) {
            Calendar x = Calendar.getInstance(); int gOggi = x.get(Calendar.DAY_OF_YEAR); x.setTimeInMillis(tDati);
            vecchi = "agg. " + (x.get(Calendar.DAY_OF_YEAR) == gOggi ? new SimpleDateFormat("HH:mm", Locale.ITALIAN) : new SimpleDateFormat("d MMM", Locale.ITALIAN)).format(new Date(tDati));
        }
        oggi = 0;
        for (int i = 0; i < dt.length(); i++) if (dt.getString(i).equals(t.substring(0, 10))) { oggi = i; break; }
    }

    /* ---------- disegni ---------- */
    private void disegna(Context ctx, int tipo, JSONObject m) throws Exception {
        leggi(m);
        colori(giorno, code, false);
        fondo();
        switch (tipo) {
            case ADESSO: adesso(); break;
            case ORE: ore(); break;
            case GIORNI: giorni(); break;
            default: orologio(ctx); break;
        }
        cornice();
    }

    private void adesso() throws Exception {
        float s = Math.min(w, h) / 150f;
        double raf = cur.optDouble("wind_gusts_10m", 0);
        java.util.List<Icone.Forma> fs = new java.util.ArrayList<>();
        Icone.forme = fs;
        if (Icone.chiave(code, raf) == Icone.SERENO) Icone.disegna(c, code, giorno, raf, 28 * s, 22 * s, 140 * s, chiaroBg);
        else Icone.disegna(c, code, giorno, raf, 44 * s, 54 * s, 120 * s, chiaroBg);
        Icone.forme = null;
        String tg = g(cur.getDouble("temperature_2m"));
        testo(tg, 50 * s, 78 * s, 48 * s, col, Paint.Align.LEFT, true);
        tinta(fs, tg, 50 * s, 78 * s, 48 * s, true);
        testo(Icone.desc(code, giorno, raf), 14 * s, h - 28 * s, 12 * s, col, Paint.Align.LEFT, false);
        String mm = "↑" + g(D.getJSONArray("temperature_2m_max").getDouble(oggi)) + "  ↓" + g(D.getJSONArray("temperature_2m_min").getDouble(oggi));
        testo(mm, 14 * s, h - 11 * s, 12 * s, col2, Paint.Align.LEFT, false);
        /* il nome sta accanto a minima e massima se entra, altrimenti ha una riga sua */
        if (largo(mm, 12 * s) + largo(nome, 11 * s) + 36 * s <= w) testo(nome, w - 12 * s, h - 11 * s, 11 * s, col2, Paint.Align.RIGHT, false);
        else testo(entro(nome, 11 * s, w - 26 * s), 14 * s, h - 44 * s, 11 * s, col2, Paint.Align.LEFT, false);
        if (!vecchi.isEmpty()) testo(vecchi, w - 12 * s, 17 * s, 10 * s, col2, Paint.Align.RIGHT, false);
    }

    private void ore() throws Exception {
        float s = Math.min(w / 340f, h / 130f);
        JSONArray T = H.getJSONArray("temperature_2m"), P = H.getJSONArray("precipitation_probability");
        JSONArray K = H.getJSONArray("weather_code"), Dd = H.getJSONArray("is_day"), ht = H.getJSONArray("time");
        int n = Math.min(24, T.length() - hi);
        if (n < 6) throw new Exception("poche ore");
        /* widget basso, una casella: niente curva, solo ora, icona e gradi in grande */
        if (h < 110) {
            s = Math.min(w / 340f, h / 84f);
            int quante = Math.max(4, Math.min(8, (int) (w / 42f))), passo = Math.max(1, Math.min(3, (n - 1) / (quante - 1)));
            float cella = (w - 16 * s) / quante;
            c.save();
            c.translate(0, (h - 84 * s) / 2);
            for (int i = 0; i < quante && i * passo < n; i++) {
                int k = hi + i * passo;
                float x = 8 * s + cella * (i + 0.5f);
                testo(i == 0 ? "Ora" : ht.getString(k).substring(11, 13), x, 21 * s, 13 * s, col2, Paint.Align.CENTER, false);
                Icone.disegna(c, K.getInt(k), Dd.getInt(k) == 1, x, 42 * s, 31 * s, chiaroBg);
                testo(g(T.getDouble(k)), x, 76 * s, 16 * s, col, Paint.Align.CENTER, false);
            }
            c.restore();
            return;
        }
        testo(entro(nome, 12 * s, w * 0.55f), 14 * s, 20 * s, 12 * s, col2, Paint.Align.LEFT, false);
        testo(!vecchi.isEmpty() ? vecchi : "Prossime 24 ore", w - 14 * s, 20 * s, 12 * s, col2, Paint.Align.RIGHT, false);
        float x0 = 20 * s, x1 = w - 20 * s, yt = 66 * s, yb = h - 28 * s;
        double mn = 1e9, mx = -1e9;
        for (int i = 0; i < n; i++) { double v = T.getDouble(hi + i); mn = Math.min(mn, v); mx = Math.max(mx, v); }
        if (mx - mn < 3) { mx += 1.5; mn -= 1.5; }
        for (int i = 0; i < n; i++) {
            float x = x0 + i * (x1 - x0) / (n - 1);
            int pr = P.optInt(hi + i, 0);
            if (pr >= 15) {
                p.setColor(ColorUtils.setAlphaComponent(0xFF6FB6FF, 90 + pr));
                float bh = pr * 0.18f * s;
                c.drawRoundRect(new RectF(x - 3 * s, h - 20 * s - bh, x + 3 * s, h - 20 * s), 2 * s, 2 * s, p);
            }
        }
        float[] cx = new float[n], cy = new float[n]; double[] ct = new double[n];
        for (int i = 0; i < n; i++) {
            ct[i] = T.getDouble(hi + i);
            cx[i] = x0 + i * (x1 - x0) / (n - 1);
            cy[i] = (float) (yb - (ct[i] - mn) / (mx - mn) * (yb - yt));
        }
        curva(cx, cy, ct, 3.2f * s, x0);
        for (int i = 0; i < n; i += 3) {
            float x = x0 + i * (x1 - x0) / (n - 1);
            float y = (float) (yb - (T.getDouble(hi + i) - mn) / (mx - mn) * (yb - yt));
            Icone.disegna(c, K.getInt(hi + i), Dd.getInt(hi + i) == 1, x, 40 * s, 26 * s, chiaroBg);
            testo(g(T.getDouble(hi + i)), x, y - 8 * s, 11 * s, col, Paint.Align.CENTER, false);
            testo(i == 0 ? "Ora" : ht.getString(hi + i).substring(11, 13), x, h - 6 * s, 11 * s, col2, Paint.Align.CENTER, false);
        }
        p.setColor(col);
        c.drawCircle(x0, (float) (yb - (T.getDouble(hi) - mn) / (mx - mn) * (yb - yt)), 4 * s, p);
    }

    private void giorni() throws Exception {
        float s = Math.min(w / 340f, 1.4f);
        JSONArray dt = D.getJSONArray("time"), mn = D.getJSONArray("temperature_2m_min"), mx = D.getJSONArray("temperature_2m_max");
        JSONArray cd = D.getJSONArray("weather_code"), pp = D.getJSONArray("precipitation_probability_max");
        /* si parte da oggi: con dati scaricati ieri il primo giorno in elenco è già passato */
        int n = Math.min(dt.length() - oggi, Math.max(3, (int) ((h - 40 * s) / (31 * s))));
        float rh = (h - 38 * s) / n;
        double gmin = 1e9, gmax = -1e9;
        for (int i = 0; i < n; i++) { gmin = Math.min(gmin, mn.getDouble(oggi + i)); gmax = Math.max(gmax, mx.getDouble(oggi + i)); }
        if (gmax - gmin < 4) gmax = gmin + 4;
        testo(entro(nome, 12 * s, w * 0.55f), 14 * s, 22 * s, 12 * s, col2, Paint.Align.LEFT, false);
        testo(!vecchi.isEmpty() ? vecchi : "Prossimi giorni", w - 14 * s, 22 * s, 12 * s, col2, Paint.Align.RIGHT, false);
        float bx0 = w * 0.47f, bx1 = w - 52 * s;
        for (int r = 0; r < n; r++) {
            int i = oggi + r;
            float cy = 34 * s + rh * r + rh / 2;
            testo(r == 0 ? "Oggi" : nomeGiorno(dt.getString(i)), 14 * s, cy + 5 * s, 14 * s, col, Paint.Align.LEFT, false);
            Icone.disegna(c, cd.getInt(i), true, 74 * s, cy, 26 * s, chiaroBg);
            int pr = pp.optInt(i, 0);
            if (pr >= 20) testo(pr + "%", 100 * s, cy + 4 * s, 11 * s, chiaroBg ? 0xFF2A6DAE : 0xFF7CB9F2, Paint.Align.LEFT, false);
            testo(g(mn.getDouble(i)), bx0 - 6 * s, cy + 4 * s, 12 * s, col2, Paint.Align.RIGHT, false);
            float a = (float) (bx0 + (mn.getDouble(i) - gmin) / (gmax - gmin) * (bx1 - bx0));
            float b = (float) (bx0 + (mx.getDouble(i) - gmin) / (gmax - gmin) * (bx1 - bx0));
            p.setShader(null);
            p.setColor(ColorUtils.setAlphaComponent(col, 40));
            c.drawRoundRect(new RectF(bx0, cy - 2.5f * s, bx1, cy + 2.5f * s), 3 * s, 3 * s, p);
            p.setShader(new LinearGradient(a, 0, Math.max(a + 4, b), 0, tc(mn.getDouble(i), chiaroBg), tc(mx.getDouble(i), chiaroBg), Shader.TileMode.CLAMP));
            c.drawRoundRect(new RectF(a, cy - 2.5f * s, Math.max(a + 5 * s, b), cy + 2.5f * s), 3 * s, 3 * s, p);
            p.setShader(null);
            testo(g(mx.getDouble(i)), w - 14 * s, cy + 5 * s, 14 * s, col, Paint.Align.RIGHT, false);
        }
    }

    /* l'orologio: il sole sull'angolo, i gradi, la giornata; l'orario lo scrive Android (TextClock) sopra questa immagine */
    static float scalaOrologio(float w, float h) { return Math.min(w / 320f, h / 176f); }

    private void orologio(Context ctx) throws Exception {
        float s = scalaOrologio(w, h);
        JSONArray T = H.getJSONArray("temperature_2m"), P = H.getJSONArray("precipitation_probability");
        JSONArray mn = D.getJSONArray("temperature_2m_min"), mx = D.getJSONArray("temperature_2m_max");
        // livello 1: sole nell'angolo, gradi, descrizione
        double raf = cur.optDouble("wind_gusts_10m", 0);
        java.util.List<Icone.Forma> fs = new java.util.ArrayList<>();
        Icone.forme = fs;
        boolean astro = Icone.chiave(code, raf) == Icone.SERENO;
        if (astro) Icone.disegna(c, code, giorno, raf, 34 * s, 16 * s, 150 * s, chiaroBg);
        else Icone.disegna(c, code, giorno, raf, 54 * s, 57 * s, 130 * s, chiaroBg);   // nuvole intere dentro il widget
        Icone.forme = null;
        String tg = g(cur.getDouble("temperature_2m"));
        testo(tg, 56 * s, 66 * s, 56 * s, col, Paint.Align.LEFT, true);
        tinta(fs, tg, 56 * s, 66 * s, 56 * s, true);
        String ds = Icone.desc(code, giorno, raf).replace("Parzialmente", "Parz.");   // accanto c'è l'orario
        testo(ds, 60 * s, 84 * s, 13 * s, col, Paint.Align.LEFT, false);
        tinta(fs, ds, 60 * s, 84 * s, 13 * s, false);
        if (op.sveglia) {
            try {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                AlarmManager.AlarmClockInfo ai = am.getNextAlarmClock();
                if (ai != null) {
                    Calendar cal = Calendar.getInstance(); cal.setTimeInMillis(ai.getTriggerTime());
                    testo("Sveglia " + String.format(Locale.ITALIAN, "%02d:%02d", cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE)),
                        60 * s, 97 * s, 12 * s, col2, Paint.Align.LEFT, false);
                }
            } catch (Exception e) { }
        }
        // livello 2: la giornata
        float y0 = 96 * s, x0 = 14 * s, x1 = w - 14 * s;
        int primaPioggia = -1;
        for (int i = (int) Math.max(0, Math.ceil(nowH - 1)); i < 24 && oggi * 24 + i < P.length() && primaPioggia < 0; i++)
            if (P.optInt(oggi * 24 + i, 0) >= 50) primaPioggia = i;
        String pioggia = primaPioggia < 0 ? "" : primaPioggia <= nowH ? "Pioggia in corso" : String.format(Locale.ITALIAN, "Pioggia dalle %d", primaPioggia);
        if (!vecchi.isEmpty()) pioggia = pioggia.isEmpty() ? vecchi : pioggia + " · " + vecchi;
        /* con la scritta della pioggia la curva parte un po' più in basso, per lasciarle posto */
        float lineY = h - 24 * s, top = y0 + (pioggia.isEmpty() ? 16 : 21) * s, bot = lineY - 8 * s;
        double lo = mn.getDouble(oggi), hiT = mx.getDouble(oggi);
        if (hiT - lo < 3) { hiT += 1.5; lo -= 1.5; }
        double[] tt = new double[24];
        for (int i = 0; i < 24 && oggi * 24 + i < T.length(); i++) tt[i] = T.getDouble(oggi * 24 + i);
        float[] ys = new float[24], xs = new float[24];
        for (int i = 0; i < 24; i++) {
            xs[i] = x0 + i * (x1 - x0) / 23f;
            ys[i] = (float) (bot - (tt[i] - lo) / (hiT - lo) * (bot - top));
        }
        curva(xs, ys, tt, 3.6f * s, x0 + Math.min(23f, nowH) / 23f * (x1 - x0));
        // gocce nelle ore di pioggia
        int gocce = 0;
        for (int i = 0; i < 24 && oggi * 24 + i < P.length(); i++) {
            if (P.optInt(oggi * 24 + i, 0) >= 50) {
                if (gocce < 8 && i >= nowH - 1) {
                    float x = x0 + i * (x1 - x0) / 23f, y = ys[i] - 9 * s;
                    p.setColor(freddo());
                    Path d = new Path();
                    d.moveTo(x, y - 5 * s);
                    d.cubicTo(x + 3 * s, y - 1 * s, x + 3.2f * s, y + 0.5f * s, x, y + 1.5f * s);
                    d.cubicTo(x - 3.2f * s, y + 0.5f * s, x - 3 * s, y - 1 * s, x, y - 5 * s);
                    c.drawPath(d, p);
                    gocce++;
                }
            }
        }
        if (!pioggia.isEmpty()) testo(pioggia, x1, y0 + 3 * s, 12 * s, col, Paint.Align.RIGHT, false);
        // la linea con alba e tramonto
        p.setColor(ColorUtils.setAlphaComponent(col, 110)); p.setStrokeWidth(1.2f);
        p.setStyle(Paint.Style.STROKE);
        c.drawLine(x0, lineY, x1, lineY, p);
        p.setStyle(Paint.Style.FILL);
        String[] se = {D.getJSONArray("sunrise").getString(oggi), D.getJSONArray("sunset").getString(oggi)};
        for (String t : se) {
            float hh = Integer.parseInt(t.substring(11, 13)) + Integer.parseInt(t.substring(14, 16)) / 60f;
            float x = x0 + Math.min(23f, hh) / 23f * (x1 - x0);
            p.setColor(Icone.GIALLO);
            c.drawCircle(x, lineY, 3.6f * s, p);
            testo(oraDa(t), x, h - 8 * s, 11 * s, col, Paint.Align.CENTER, false);
        }
        // minima e massima sotto la linea, ai due capi
        testo("↓" + g(mn.getDouble(oggi)), x0, h - 8 * s, 13 * s, freddo(), Paint.Align.LEFT, false);
        testo("↑" + g(mx.getDouble(oggi)), x1, h - 8 * s, 13 * s, caldo(), Paint.Align.RIGHT, false);
        // il puntino dell'ora attuale
        /* stessa scala della curva: l'ora i sta a i/23 della larghezza */
        float hn = Math.min(23f, nowH);
        float xn = x0 + hn / 23f * (x1 - x0);
        int i0 = Math.min(22, (int) hn);
        float yn = ys[i0] + (ys[i0 + 1] - ys[i0]) * (hn - i0);
        p.setColor(ColorUtils.setAlphaComponent(col, 80));
        c.drawCircle(xn, yn, 10f * s, p);
        p.setColor(col);
        c.drawCircle(xn, yn, 6f * s, p);
        /* "Ora" solo se non finisce sulla scritta della pioggia */
        if (pioggia.isEmpty() || xn + 14 * s < x1 - largo(pioggia, 12 * s) || yn - 25 * s > y0 + 5 * s) testo("Ora", xn, yn - 15 * s, 11 * s, col, Paint.Align.CENTER, false);
    }
}

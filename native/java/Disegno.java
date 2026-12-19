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
        testo(nome, w - 12 * s, h - 11 * s, 11 * s, col2, Paint.Align.RIGHT, false);
        String tg = g(cur.getDouble("temperature_2m"));
        testo(tg, 50 * s, 78 * s, 48 * s, col, Paint.Align.LEFT, true);
        tinta(fs, tg, 50 * s, 78 * s, 48 * s, true);
        testo(Icone.desc(code, giorno, raf), 14 * s, h - 28 * s, 12 * s, col, Paint.Align.LEFT, false);
        testo("↑" + g(D.getJSONArray("temperature_2m_max").getDouble(oggi)) + "  ↓" + g(D.getJSONArray("temperature_2m_min").getDouble(oggi)),
            14 * s, h - 11 * s, 12 * s, col2, Paint.Align.LEFT, false);
    }

    private void ore() throws Exception {
        float s = Math.min(w / 340f, h / 130f);
        JSONArray T = H.getJSONArray("temperature_2m"), P = H.getJSONArray("precipitation_probability");
        JSONArray K = H.getJSONArray("weather_code"), Dd = H.getJSONArray("is_day"), ht = H.getJSONArray("time");
        int n = Math.min(24, T.length() - hi);
        if (n < 6) throw new Exception("poche ore");
        testo(nome, 14 * s, 20 * s, 12 * s, col2, Paint.Align.LEFT, false);
        testo("Prossime 24 ore", w - 14 * s, 20 * s, 12 * s, col2, Paint.Align.RIGHT, false);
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
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(3.2f * s); p.setStrokeCap(Paint.Cap.ROUND); p.setShader(null);
        float px = 0, py = 0;
        for (int i = 0; i < n; i++) {
            float x = x0 + i * (x1 - x0) / (n - 1);
            float y = (float) (yb - (T.getDouble(hi + i) - mn) / (mx - mn) * (yb - yt));
            if (i > 0) { p.setColor(tc(T.getDouble(hi + i), chiaroBg)); c.drawLine(px, py, x, y, p); }
            px = x; py = y;
        }
        p.setStyle(Paint.Style.FILL);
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
        int n = Math.max(3, Math.min(dt.length(), (int) ((h - 40 * s) / (31 * s))));
        float rh = (h - 38 * s) / n;
        double gmin = 1e9, gmax = -1e9;
        for (int i = 0; i < n; i++) { gmin = Math.min(gmin, mn.getDouble(i)); gmax = Math.max(gmax, mx.getDouble(i)); }
        if (gmax - gmin < 4) gmax = gmin + 4;
        testo(nome, 14 * s, 22 * s, 12 * s, col2, Paint.Align.LEFT, false);
        testo("Prossimi giorni", w - 14 * s, 22 * s, 12 * s, col2, Paint.Align.RIGHT, false);
        float bx0 = w * 0.47f, bx1 = w - 52 * s;
        for (int i = 0; i < n; i++) {
            float cy = 34 * s + rh * i + rh / 2;
            testo(i == 0 ? "Oggi" : nomeGiorno(dt.getString(i)), 14 * s, cy + 5 * s, 14 * s, col, Paint.Align.LEFT, false);
            Icone.disegna(c, cd.getInt(i), true, 74 * s, cy, 26 * s, chiaroBg);
            int pr = pp.optInt(i, 0);
            if (pr >= 20) testo(pr + "%", 100 * s, cy + 4 * s, 11 * s, 0xFF7CB9F2, Paint.Align.LEFT, false);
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
        String ds = Icone.desc(code, giorno, raf);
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
        float lineY = h - 24 * s, top = y0 + 16 * s, bot = lineY - 8 * s;
        double lo = mn.getDouble(oggi), hiT = mx.getDouble(oggi);
        if (hiT - lo < 3) { hiT += 1.5; lo -= 1.5; }
        double[] tt = new double[24];
        for (int i = 0; i < 24 && oggi * 24 + i < T.length(); i++) tt[i] = T.getDouble(oggi * 24 + i);
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(3.6f * s);
        float px = 0, py = 0;
        float[] ys = new float[24];
        for (int i = 0; i < 24; i++) {
            float x = x0 + i * (x1 - x0) / 23f;
            ys[i] = (float) (bot - (tt[i] - lo) / (hiT - lo) * (bot - top));
            if (i > 0) {
                p.setColor(ColorUtils.setAlphaComponent(tc((tt[i] + tt[i - 1]) / 2, chiaroBg), i < nowH ? 125 : 255));
                c.drawLine(px, py, x, ys[i], p);
            }
            px = x; py = ys[i];
        }
        p.setStyle(Paint.Style.FILL);
        // gocce nelle ore di pioggia
        int gocce = 0; int primaPioggia = -1;
        for (int i = 0; i < 24 && oggi * 24 + i < P.length(); i++) {
            if (P.optInt(oggi * 24 + i, 0) >= 50) {
                if (primaPioggia < 0 && i + 1 > nowH - 1) primaPioggia = i;
                if (gocce < 8 && i >= nowH - 1) {
                    float x = x0 + i * (x1 - x0) / 23f, y = ys[i] - 13 * s;
                    p.setColor(0xFFBFE3FF);
                    Path d = new Path();
                    d.moveTo(x, y - 5 * s);
                    d.cubicTo(x + 3 * s, y - 1 * s, x + 3.2f * s, y + 0.5f * s, x, y + 1.5f * s);
                    d.cubicTo(x - 3.2f * s, y + 0.5f * s, x - 3 * s, y - 1 * s, x, y - 5 * s);
                    c.drawPath(d, p);
                    gocce++;
                }
            }
        }
        if (primaPioggia >= 0) testo(primaPioggia <= nowH && nowH - primaPioggia < 1.2f ? "Pioggia in corso" : String.format(Locale.ITALIAN, "Pioggia dalle %d", primaPioggia),
            x1, y0 + 8 * s, 12 * s, col, Paint.Align.RIGHT, false);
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
        testo("↓" + g(mn.getDouble(oggi)), x0, h - 8 * s, 13 * s, 0xFFBFE3FF, Paint.Align.LEFT, false);
        testo("↑" + g(mx.getDouble(oggi)), x1, h - 8 * s, 13 * s, 0xFFFFC98A, Paint.Align.RIGHT, false);
        // il puntino dell'ora attuale
        /* stessa scala della curva: l'ora i sta a i/23 della larghezza */
        float hn = Math.min(23f, nowH);
        float xn = x0 + hn / 23f * (x1 - x0);
        int i0 = Math.min(22, (int) hn);
        float yn = ys[i0] + (ys[i0 + 1] - ys[i0]) * (hn - i0);
        p.setColor(ColorUtils.setAlphaComponent(0xFFFFFFFF, 80));
        c.drawCircle(xn, yn, 10f * s, p);
        p.setColor(0xFFFFFFFF);
        c.drawCircle(xn, yn, 6f * s, p);
        testo("Ora", xn, yn - 15 * s, 11 * s, col, Paint.Align.CENTER, false);
    }
}

package it.educk.climo;

import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import java.util.List;

/* Icone meteo del set "morbido": 20 situazioni, piatte a due toni, giorno e notte.
   Disegnate in un quadrato di 64 unità e portate alla grandezza richiesta.
   Se "forme" non è null, raccoglie le forme piene con il colore da dare al testo che ci passa sopra. */
class Icone {
    static final int GIALLO = 0xFFFFD36B, BLU = 0xFF6FB8FF;

    static class Forma { final Path path; final int tinta; Forma(Path p, int t) { path = p; tinta = t; } }
    static List<Forma> forme;

    static final int SERENO = 0, PONU = 1, NUVOL = 2, COPERTO = 3, NEBBIA = 4, PIOVIG = 5, PDEB = 6, PIOGGIA = 7, PFORTE = 8,
        ROVESCI = 9, NDEB = 10, NEVE = 11, MISTO = 12, TEMPORALE = 13, GRANDINE = 14, VENTO = 15;

    static int chiave(int code, double raffica) {
        if (raffica >= 50 && code < 51 && code != 45 && code != 48) return VENTO;
        switch (code) {
            case 0: return SERENO;
            case 1: return PONU;
            case 2: return NUVOL;
            case 3: return COPERTO;
            case 45: case 48: return NEBBIA;
            case 51: case 53: case 55: return PIOVIG;
            case 56: case 57: case 66: case 67: case 77: return MISTO;
            case 61: return PDEB;
            case 63: return PIOGGIA;
            case 65: case 82: return PFORTE;
            case 80: case 81: return ROVESCI;
            case 71: case 85: return NDEB;
            case 73: case 75: case 86: return NEVE;
            case 95: return TEMPORALE;
            case 96: case 99: return GRANDINE;
        }
        return COPERTO;
    }

    /* categoria larga, per i colori del cielo dinamico */
    static int tipo(int code) {
        if (code == 0) return 0;
        if (code <= 2) return 1;
        if (code == 3) return 2;
        if (code == 45 || code == 48) return 3;
        if (code >= 51 && code <= 67 || code >= 80 && code <= 82) return 4;
        if (code >= 71 && code <= 77 || code == 85 || code == 86) return 5;
        if (code >= 95) return 6;
        return 2;
    }

    static String desc(int code, boolean giorno, double raffica) {
        if (chiave(code, raffica) == VENTO) return "Vento forte";
        return desc(code, giorno);
    }

    static String desc(int code, boolean giorno) {
        switch (code) {
            case 0: return giorno ? "Soleggiato" : "Sereno";
            case 1: return "Poco nuvoloso";
            case 2: return "Nuvoloso";
            case 3: return "Coperto";
            case 45: case 48: return "Nebbia";
            case 51: case 53: case 55: return "Pioviggine";
            case 56: case 57: case 66: case 67: return "Pioggia gelata";
            case 61: return "Pioggia debole";
            case 63: return "Pioggia";
            case 65: return "Pioggia forte";
            case 71: return "Neve debole";
            case 73: case 75: return "Neve";
            case 77: return "Nevischio";
            case 80: case 81: return "Rovesci";
            case 82: return "Rovesci forti";
            case 85: case 86: return "Rovesci di neve";
            case 95: return "Temporale";
            case 96: case 99: return "Temporale con grandine";
        }
        return "Variabile";
    }

    /* ---------- disegno ---------- */
    private Canvas c;
    private Matrix M;
    private boolean chiaro;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private int W, B, DW, DB, FW, FB, BIANCO, NEB, TN;

    static void disegna(Canvas c, int code, boolean giorno, float cx, float cy, float d, boolean chiaro) {
        disegna(c, code, giorno, 0, cx, cy, d, chiaro);
    }

    static void disegna(Canvas c, int code, boolean giorno, double raffica, float cx, float cy, float d, boolean chiaro) {
        Icone i = new Icone();
        i.c = c; i.chiaro = chiaro;
        i.M = new Matrix();
        i.M.setScale(d / 64f, d / 64f);
        i.M.postTranslate(cx - d / 2f, cy - d / 2f);
        i.W = chiaro ? 0xFFAEBBCC : 0xFFF7F9FC; i.B = chiaro ? 0xFF7B889C : 0xFF97A6BC;
        i.DW = chiaro ? 0xFF8C99AC : 0xFFDDE4EE; i.DB = chiaro ? 0xFF5F6C80 : 0xFF6F7E98;
        i.FW = chiaro ? 0xFF9AA8BB : 0xFFDFE6EF; i.FB = chiaro ? 0xFF75839A : 0xFF97A6BB;
        i.BIANCO = chiaro ? 0xFF9FB3CC : 0xFFFFFFFF; i.NEB = chiaro ? 0xFF8C99AC : 0xFFF4F7FB;
        i.TN = chiaro ? 0xFFFFFFFF : 0xFF2C3A4E;
        i.icona(chiave(code, raffica), giorno);
    }

    private void icona(int k, boolean g) {
        switch (k) {
            case SERENO: astro(g, 32, 32, 1); break;
            case PONU: astro(g, 28, 26, .95f); nube(18, 14, .62f, W, B); break;
            case NUVOL: if (g) astro(true, 22, 22, .75f); else astro(false, 23, 22, .72f); nube(4, 6, .92f, W, B); break;
            case COPERTO: nube(10, -8, .8f, DW, DB); nube(-2, 4, .95f, W, B); break;
            case NEBBIA: nube(4, -10, .85f, W, B); linea(14, 50, 46, 50, 4, NEB, 255); linea(22, 58, 52, 58, 4, NEB, 255); break;
            case PIOVIG: alta(W, B); for (float[] q : new float[][]{{20, 52}, {30, 58}, {38, 51}, {47, 57}}) cerchio(q[0], q[1], 2.1f, BLU, false); break;
            case PDEB: alta(W, B); goccia(18, 46); goccia(38, 52); linea(29, 47, 27, 52, 3, BLU, 140); linea(49, 47, 47, 53, 3, BLU, 140); break;
            case PIOGGIA: alta(W, B); scrosci(0, 0); break;
            case PFORTE:
                nube(4, -10, .95f, FW, FB);
                for (int x = 16; x <= 49; x += 11) linea(x, 46, x - 7, 62, 4, BLU, 255);
                linea(6, 63, 12, 63, 2, BIANCO, 180); linea(17, 63, 23, 63, 2, BIANCO, 180); linea(28, 63, 34, 63, 2, BIANCO, 180);
                break;
            case ROVESCI:
                if (g) astro(true, 15, 14, .7f); else astro(false, 15, 13, .7f);
                nube(6, -4, .88f, W, B); scrosci(2, -2); break;
            case NDEB: alta(W, B); fiocco(21, 54, 1); fiocco(42, 56, 1); break;
            case NEVE: alta(DW, DB); fiocco(17, 52, .9f); fiocco(31, 58, 1); fiocco(45, 52, .9f); fiocco(24, 63, .7f); fiocco(40, 64, .7f); break;
            case MISTO: alta(W, B); linea(22, 47, 17, 60, 4, BLU, 255); linea(44, 47, 39, 60, 4, BLU, 255); fiocco(33, 56, 1); break;
            case TEMPORALE: alta(DW, DB); lampo(); break;
            case GRANDINE: alta(DW, DB); lampo(); cerchio(16, 54, 3.4f, BIANCO, false); cerchio(50, 52, 3.4f, BIANCO, false); cerchio(46, 62, 2.6f, BIANCO, false); break;
            default: vento();
        }
    }

    /* ---------- pezzi ---------- */
    private Path in(Path q) { Path o = new Path(); q.transform(M, o); return o; }

    private void piena(Path q64, int colore, int tinta) {
        Path q = in(q64);
        p.setStyle(Paint.Style.FILL); p.setColor(colore);
        c.drawPath(q, p);
        if (forme != null && tinta != 0) forme.add(new Forma(q, tinta));
    }

    private void sfumata(Path q64, int alto, int basso, int tinta) {
        Path q = in(q64);
        RectF b = new RectF(); q.computeBounds(b, true);
        p.setStyle(Paint.Style.FILL);
        p.setColor(0xFFFFFFFF);   // opaca: la sfumatura non deve ereditare la trasparenza del colore precedente
        p.setShader(new android.graphics.LinearGradient(0, b.top, 0, b.bottom, alto, basso, android.graphics.Shader.TileMode.CLAMP));
        c.drawPath(q, p);
        p.setShader(null);
        if (forme != null && tinta != 0) forme.add(new Forma(q, tinta));
    }

    private void cerchio(float x, float y, float r, int colore, boolean forma) {
        Path q = new Path(); q.addCircle(x, y, r, Path.Direction.CW);
        piena(q, colore, forma ? TN : 0);
    }

    private void linea(float x1, float y1, float x2, float y2, float spess, int colore, int alfa) {
        Path q = new Path(); q.moveTo(x1, y1); q.lineTo(x2, y2);
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeWidth(spess * M.mapRadius(1));
        p.setColor((colore & 0x00FFFFFF) | (alfa << 24));
        c.drawPath(in(q), p);
        p.setStyle(Paint.Style.FILL);
    }

    private void astro(boolean giorno, float x, float y, float k) {
        if (giorno) {
            Path a = new Path(); a.addCircle(x, y, 25 * k, Path.Direction.CW);
            piena(a, 0x38FFB547, 0);
            Path s = new Path(); s.addCircle(x, y, 18 * k, Path.Direction.CW);
            Path sc = in(s);
            float[] cc = {x - 5 * k, y - 6 * k}; M.mapPoints(cc);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFFFFFFFF);
            p.setShader(new android.graphics.RadialGradient(cc[0], cc[1], M.mapRadius(23 * k),
                new int[]{0xFFFFF6C9, 0xFFFFC94D, 0xFFFF8F3D}, new float[]{0, .5f, 1}, android.graphics.Shader.TileMode.CLAMP));
            c.drawPath(sc, p);
            p.setShader(null);
            if (forme != null) forme.add(new Forma(sc, chiaro ? 0xFFFFFFFF : 0xFF5A3500));
        } else {
            Path a = new Path(); a.addCircle(x, y, 22 * k, Path.Direction.CW);
            piena(a, 0x59EADFFF, 0);
            Path disco = new Path(); disco.addCircle(x, y, 18 * k, Path.Direction.CW);
            Path morso = new Path(); morso.addCircle(x + 10 * k, y - 8 * k, 15 * k, Path.Direction.CW);
            disco.op(morso, Path.Op.DIFFERENCE);
            piena(disco, chiaro ? 0xFFCFC2EA : 0xFFEFE6FF, chiaro ? 0xFFFFFFFF : 0xFF4A3A70);
            float[][] crateri = {{-7, 6, 3.6f}, {-10, -5, 2.2f}, {-1, 12, 1.8f}, {2, 3, 1.3f}};
            for (float[] cr : crateri) {
                Path q = new Path(); q.addCircle(x + cr[0] * k, y + cr[1] * k, cr[2] * k, Path.Direction.CW);
                q.op(disco, Path.Op.INTERSECT);
                Path t = in(q);
                p.setStyle(Paint.Style.FILL); p.setColor(chiaro ? 0xFFB3A5D6 : 0xFFD9CCF2);
                c.drawPath(t, p);
            }
        }
    }

    /* la nuvola: tre lobi e una base, come nelle icone dell'app */
    private static Path formaNube() {
        Path n = new Path();
        Path a = new Path(); a.addCircle(19.5f, 34, 12, Path.Direction.CW);
        Path b = new Path(); b.addCircle(35.5f, 24, 14, Path.Direction.CW);
        Path d = new Path(); d.addCircle(48, 36, 10, Path.Direction.CW);
        Path r = new Path(); r.addRect(19.5f, 34, 48, 46, Path.Direction.CW);
        n.op(a, Path.Op.UNION); n.op(b, Path.Op.UNION); n.op(d, Path.Op.UNION); n.op(r, Path.Op.UNION);
        return n;
    }

    private void nube(float dx, float dy, float k, int fronte, int dietro) {
        Matrix m = new Matrix(); m.setScale(k, k); m.postTranslate(dx, dy);
        Path dietroP = formaNube(); dietroP.offset(-4, -4); dietroP.transform(m);
        Path fronteP = formaNube(); fronteP.transform(m);
        boolean scura = fronte == DW || fronte == FW;
        sfumata(dietroP, scura ? (chiaro ? 0xFF6F7C90 : 0xFF8593AB) : (chiaro ? 0xFF8C99AC : 0xFFA9B7CC),
                         scura ? (chiaro ? 0xFF4F5B6E : 0xFF56637A) : (chiaro ? 0xFF6D7A8E : 0xFF6F7E98), TN);
        Path om = new Path(fronteP); om.offset(1.2f, 2.4f);
        p.setShader(null); p.setStyle(Paint.Style.FILL); p.setColor(0x47142034);
        c.drawPath(in(om), p);
        sfumata(fronteP, scura ? (chiaro ? 0xFF9AA7BA : 0xFFE2E8F2) : (chiaro ? 0xFFB9C6D6 : 0xFFFFFFFF),
                         scura ? (chiaro ? 0xFF7C899C : 0xFF9AA8BE) : (chiaro ? 0xFF97A5B8 : 0xFFC9DCF2), TN);
        /* filo di luce sul lobo grande */
        Path luce = new Path(); luce.addArc(new RectF(23.5f, 12, 47.5f, 36), 200, 75); luce.transform(m);
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(2.2f * k * M.mapRadius(1));
        p.setColor(chiaro ? 0x99FFFFFF : 0xE6FFFFFF);
        c.drawPath(in(luce), p);
        p.setStyle(Paint.Style.FILL);
    }

    private void alta(int f, int b) { nube(2, -8, .95f, f, b); }

    private void scrosci(float ox, float oy) {
        linea(20 + ox, 47 + oy, 15 + ox, 60 + oy, 4, BLU, 255);
        linea(31 + ox, 48 + oy, 28 + ox, 55 + oy, 3.4f, BLU, 205);
        linea(41 + ox, 47 + oy, 35 + ox, 62 + oy, 4, BLU, 255);
        linea(51 + ox, 47 + oy, 48 + ox, 55 + oy, 3.4f, BLU, 205);
    }

    private void goccia(float x, float y) {
        Path q = new Path();
        q.moveTo(x, y);
        q.cubicTo(x + 3, y + 5, x + 4.5f, y + 7.5f, x + 4.5f, y + 9.5f);
        q.arcTo(new RectF(x - 4.5f, y + 5, x + 4.5f, y + 14), 0, 180);
        q.cubicTo(x - 4.5f, y + 7.5f, x - 3, y + 5, x, y);
        q.close();
        sfumata(q, 0xFFD2EEFF, 0xFF3D9BFF, 0);
    }

    private void fiocco(float x, float y, float s) {
        linea(x, y - 5 * s, x, y + 5 * s, 2.4f, BIANCO, 255);
        linea(x - 4.3f * s, y - 2.5f * s, x + 4.3f * s, y + 2.5f * s, 2.4f, BIANCO, 255);
        linea(x - 4.3f * s, y + 2.5f * s, x + 4.3f * s, y - 2.5f * s, 2.4f, BIANCO, 255);
    }

    private void lampo() {
        Path q = new Path();
        q.moveTo(35, 40); q.lineTo(26, 53); q.lineTo(33, 53); q.lineTo(30, 63);
        q.lineTo(41, 48); q.lineTo(34, 48); q.lineTo(38, 40); q.close();
        sfumata(q, 0xFFFFF1A8, 0xFFFF9F1C, 0);
    }

    private void vento() {
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeWidth(4 * M.mapRadius(1)); p.setColor(NEB);
        Path a = new Path(); a.moveTo(8, 24); a.lineTo(38, 24); a.arcTo(new RectF(31, 10, 45, 24), 90, -270);
        Path b = new Path(); b.moveTo(8, 36); b.lineTo(52, 36); b.arcTo(new RectF(45, 36, 59, 50), -90, 270);
        Path d = new Path(); d.moveTo(8, 48); d.lineTo(30, 48); d.arcTo(new RectF(24, 48, 36, 60), -90, 270);
        c.drawPath(in(a), p); c.drawPath(in(b), p);
        p.setAlpha(190); c.drawPath(in(d), p);
        p.setStyle(Paint.Style.FILL);
    }
}

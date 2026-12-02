package it.educk.climo;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;

/* Icone meteo disegnate a mano: piatte, morbide, a due toni. Giorno e notte. */
class Icone {
    static final int GIALLO = 0xFFFFD36B;

    static int tipo(int code) {
        if (code == 0) return 0;
        if (code <= 2) return 1;
        if (code == 3) return 2;
        if (code == 45 || code == 48) return 3;
        if (code >= 51 && code <= 67) return 4;
        if (code >= 71 && code <= 77) return 5;
        if (code >= 80 && code <= 82) return 4;
        if (code == 85 || code == 86) return 5;
        if (code >= 95) return 6;
        return 2;
    }

    static String desc(int code, boolean giorno) {
        switch (code) {
            case 0: return giorno ? "Soleggiato" : "Sereno";
            case 1: return "Poco nuvoloso";
            case 2: return "Parzialmente nuvoloso";
            case 3: return "Coperto";
            case 45: case 48: return "Nebbia";
            case 51: case 53: case 55: case 56: case 57: return "Pioviggine";
            case 61: return "Pioggia debole";
            case 63: case 65: case 66: case 67: return "Pioggia";
            case 71: case 73: case 75: case 77: return "Neve";
            case 80: case 81: case 82: return "Rovesci";
            case 85: case 86: return "Rovesci di neve";
            case 95: case 96: case 99: return "Temporale";
        }
        return "Variabile";
    }

    private static Paint fill(int colore) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.FILL);
        p.setColor(colore);
        return p;
    }

    private static void nuvola(Canvas c, float cx, float cy, float d, int fronte, int dietro) {
        for (int k = 0; k < 2; k++) {
            float ox = k == 0 ? -0.07f * d : 0, oy = k == 0 ? -0.07f * d : 0;
            Paint p = fill(k == 0 ? dietro : fronte);
            float x = cx + ox, y = cy + oy;
            c.drawCircle(x - 0.17f * d, y + 0.04f * d, 0.19f * d, p);
            c.drawCircle(x + 0.04f * d, y - 0.08f * d, 0.25f * d, p);
            c.drawCircle(x + 0.25f * d, y + 0.05f * d, 0.17f * d, p);
            c.drawRoundRect(new RectF(x - 0.36f * d, y + 0.0f * d, x + 0.42f * d, y + 0.23f * d), 0.115f * d, 0.115f * d, p);
        }
    }

    private static void sole(Canvas c, float cx, float cy, float d) {
        c.drawCircle(cx, cy, 0.5f * d, fill(0x4DFFD36B));
        c.drawCircle(cx, cy, 0.34f * d, fill(GIALLO));
    }

    private static void luna(Canvas c, float cx, float cy, float d) {
        c.drawCircle(cx, cy, 0.5f * d, fill(0x33CFDCFF));
        Path a = new Path(), b = new Path();
        a.addCircle(cx, cy, 0.33f * d, Path.Direction.CW);
        b.addCircle(cx + 0.17f * d, cy - 0.1f * d, 0.29f * d, Path.Direction.CW);
        a.op(b, Path.Op.DIFFERENCE);
        c.drawPath(a, fill(0xFFEAF0FF));
    }

    /* centrata in (cx, cy), dentro un quadrato di lato d; chiaro = sfondo chiaro (nuvole più scure) */
    static void disegna(Canvas c, int code, boolean giorno, float cx, float cy, float d, boolean chiaro) {
        int t = tipo(code);
        int fronte = chiaro ? 0xFFAEBBCC : 0xFFF4F7FB, dietro = chiaro ? 0xFF8693A6 : 0xFFB6C3D6;
        if (t == 6 || t == 4 && code >= 63) { fronte = chiaro ? 0xFF8C99AC : 0xFFD3DCE8; dietro = chiaro ? 0xFF6D7A8E : 0xFF8F9DB3; }
        switch (t) {
            case 0:
                if (giorno) sole(c, cx, cy, d); else luna(c, cx, cy, d);
                break;
            case 1:
                if (giorno) sole(c, cx - 0.15f * d, cy - 0.15f * d, d * 0.7f); else luna(c, cx - 0.15f * d, cy - 0.15f * d, d * 0.7f);
                nuvola(c, cx + 0.06f * d, cy + 0.1f * d, d * 0.8f, fronte, dietro);
                break;
            case 2:
                nuvola(c, cx, cy, d, fronte, dietro);
                break;
            case 3: {
                nuvola(c, cx, cy - 0.12f * d, d * 0.85f, fronte, dietro);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setColor(fronte); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(0.06f * d); p.setStrokeCap(Paint.Cap.ROUND);
                c.drawLine(cx - 0.34f * d, cy + 0.24f * d, cx + 0.3f * d, cy + 0.24f * d, p);
                c.drawLine(cx - 0.2f * d, cy + 0.38f * d, cx + 0.38f * d, cy + 0.38f * d, p);
                break;
            }
            case 4: {
                nuvola(c, cx, cy - 0.14f * d, d * 0.9f, fronte, dietro);
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setColor(0xFF8EC9FF); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(0.07f * d); p.setStrokeCap(Paint.Cap.ROUND);
                for (int k = -1; k <= 1; k++) {
                    float x = cx + k * 0.21f * d, y = cy + 0.22f * d;
                    c.drawLine(x + 0.04f * d, y, x - 0.03f * d, y + 0.17f * d, p);
                }
                break;
            }
            case 5: {
                nuvola(c, cx, cy - 0.14f * d, d * 0.9f, fronte, dietro);
                Paint p = fill(chiaro ? 0xFF9FB3CC : 0xFFFFFFFF);
                for (int k = -1; k <= 1; k++) c.drawCircle(cx + k * 0.22f * d, cy + 0.27f * d + (k == 0 ? 0.06f * d : 0), 0.05f * d, p);
                break;
            }
            default: {
                nuvola(c, cx, cy - 0.15f * d, d * 0.9f, fronte, dietro);
                Path b = new Path();
                b.moveTo(cx + 0.06f * d, cy + 0.08f * d);
                b.lineTo(cx - 0.12f * d, cy + 0.34f * d);
                b.lineTo(cx - 0.01f * d, cy + 0.34f * d);
                b.lineTo(cx - 0.07f * d, cy + 0.5f * d);
                b.lineTo(cx + 0.16f * d, cy + 0.22f * d);
                b.lineTo(cx + 0.04f * d, cy + 0.22f * d);
                b.close();
                c.drawPath(b, fill(GIALLO));
            }
        }
    }
}

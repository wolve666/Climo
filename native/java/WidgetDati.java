package it.educk.climo;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/* Dati dei widget: elenco città (scritto dall'app), opzioni di ogni widget, previsioni scaricate qui */
class WidgetDati {
    static final String PREF = "climo_w";

    static class Citta { String id = "", nome = ""; double lat, lon; }

    static SharedPreferences pref(Context c) { return c.getSharedPreferences(PREF, Context.MODE_PRIVATE); }

    static List<Citta> citta(Context c) {
        List<Citta> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(pref(c).getString("citta", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                Citta x = new Citta();
                x.id = o.getString("id"); x.nome = o.optString("nome", ""); x.lat = o.getDouble("lat"); x.lon = o.getDouble("lon");
                out.add(x);
            }
        } catch (Exception e) { }
        return out;
    }

    static Citta trova(Context c, String id) {
        List<Citta> l = citta(c);
        for (Citta x : l) if (x.id.equals(id)) return x;
        return l.isEmpty() ? null : l.get(0);
    }

    static Disegno.Op opzioni(Context c, int widgetId) {
        Disegno.Op op = new Disegno.Op();
        try {
            JSONObject o = new JSONObject(pref(c).getString("w" + widgetId, "{}"));
            op.citta = o.optString("citta", "");
            op.stile = o.optInt("stile", 0);
            op.testo = o.optInt("testo", 0);
            op.sfondo = o.optInt("sfondo", 0);
            op.cornice = o.optInt("cornice", 50);
            op.sveglia = o.optBoolean("sveglia", false);
        } catch (Exception e) { }
        return op;
    }

    static void salvaOpzioni(Context c, int widgetId, Disegno.Op op) {
        try {
            JSONObject o = new JSONObject();
            o.put("citta", op.citta); o.put("stile", op.stile); o.put("testo", op.testo);
            o.put("sfondo", op.sfondo); o.put("cornice", op.cornice); o.put("sveglia", op.sveglia);
            pref(c).edit().putString("w" + widgetId, o.toString()).apply();
        } catch (Exception e) { }
    }

    /* previsione già in memoria, senza scaricare nulla (per l'anteprima); "_t" è l'ora in cui è stata scaricata */
    static JSONObject inMemoria(Context c, Citta ct) {
        SharedPreferences p = pref(c);
        try { return new JSONObject(p.getString("d_" + ct.id, "")).put("_t", p.getLong("t_" + ct.id, 0)); }
        catch (Exception e) { return null; }
    }

    private static JSONObject scarica(String u, int attesa) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        try {
            h.setConnectTimeout(attesa);
            h.setReadTimeout(attesa);
            if (h.getResponseCode() != 200) throw new Exception("risposta");
            StringBuilder sb = new StringBuilder(); String riga;
            try (BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), "UTF-8"))) {
                while ((riga = r.readLine()) != null) sb.append(riga);
            }
            return new JSONObject(sb.toString());
        } finally { h.disconnect(); }
    }

    /* dato di contorno (modelli, scenari): si riscarica di rado per non pesare su rete e batteria;
       se la rete manca vale quello vecchio, fino a 12 ore */
    private static JSONObject contorno(SharedPreferences p, String chiave, String u, long minuti, boolean scenari) {
        long eta = System.currentTimeMillis() - p.getLong(chiave + "_t", 0);
        String s = p.getString(chiave, null);
        try {
            if (s != null && eta < minuti * 60000L) return new JSONObject(s);
            JSONObject o = scarica(u, 9000);
            if (scenari) o = WidgetConsenso.probabilita(o);
            p.edit().putString(chiave, o.toString()).putLong(chiave + "_t", System.currentTimeMillis()).apply();
            return o;
        } catch (Throwable e) {
            try { return s != null && eta < 12 * 3600000L ? new JSONObject(s) : null; } catch (Exception e2) { return null; }
        }
    }

    /* previsioni di una città: dalla memoria se recenti, altrimenti scaricate (da chiamare fuori dal thread principale).
       Una alla volta: più widget della stessa città usano lo stesso scaricamento */
    static synchronized JSONObject meteo(Context c, Citta ct, boolean forza) {
        final SharedPreferences p = pref(c);
        final String modello = p.getString("modello", "consenso");
        long eta = System.currentTimeMillis() - p.getLong("t_" + ct.id, 0);
        JSONObject vecchio = inMemoria(c, ct);
        boolean stesso = modello.equals(p.getString("k_" + ct.id, "")) && String.format(Locale.US, "%.2f,%.2f", ct.lat, ct.lon).equals(p.getString("l_" + ct.id, ""));
        if (vecchio != null && stesso && eta >= 0 && eta < (forza ? 1 : 20) * 60000L) return vecchio;
        try {
            final String q = String.format(Locale.US, "latitude=%.4f&longitude=%.4f&timezone=auto", ct.lat, ct.lon);
            final String chi = ct.id + String.format(Locale.US, "_%.2f_%.2f", ct.lat, ct.lon).hashCode();
            final JSONObject[] extra = new JSONObject[2];
            final long fm = forza ? 10 : 60, fs = forza ? 60 : 180;
            Thread a = null, b = null;
            if (modello.equals("consenso")) {
                a = new Thread(() -> extra[0] = contorno(p, "m_" + chi, WidgetConsenso.urlModelli(q), fm, false));
                b = new Thread(() -> extra[1] = contorno(p, "s_" + chi, WidgetConsenso.urlScenari(q), fs, true));
            } else if (modello.equals("italia")) {
                a = new Thread(() -> { try { extra[0] = scarica(WidgetConsenso.urlItalia(q), 9000); } catch (Exception e) { } });
            }
            if (a != null) a.start();
            if (b != null) b.start();
            JSONObject o = scarica("https://api.open-meteo.com/v1/forecast?" + q
                + "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_gusts_10m"
                + "&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day"
                + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset"
                + "&minutely_15=precipitation&forecast_minutely_15=4&forecast_days=7&wind_speed_unit=kmh", 12000);
            if (a != null) a.join(12000);
            if (b != null) b.join(6000);
            JSONObject prima = new JSONObject(o.toString());
            try {
                if (modello.equals("consenso")) WidgetConsenso.applica(o, extra[0], extra[1]);
                else if (modello.equals("italia")) WidgetConsenso.unisci(o, extra[0]);
            } catch (Throwable e) { o = prima; }   // meglio la previsione di base che un widget vuoto
            long ora = System.currentTimeMillis();
            p.edit().putString("d_" + ct.id, o.toString()).putLong("t_" + ct.id, ora).putString("k_" + ct.id, modello)
                .putString("l_" + ct.id, String.format(Locale.US, "%.2f,%.2f", ct.lat, ct.lon)).apply();
            return o.put("_t", ora);
        } catch (Exception e) {
            return vecchio;
        }
    }
}

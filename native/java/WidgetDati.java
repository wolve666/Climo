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

    /* previsioni di una città: dalla memoria se recenti, altrimenti scaricate (da chiamare fuori dal thread principale) */
    static JSONObject meteo(Context c, Citta ct, boolean forza) {
        SharedPreferences p = pref(c);
        String chiave = "d_" + ct.id;
        long t = p.getLong("t_" + ct.id, 0);
        String vecchio = p.getString(chiave, null);
        if (!forza && vecchio != null && System.currentTimeMillis() - t < 20 * 60 * 1000) {
            try { return new JSONObject(vecchio); } catch (Exception e) { }
        }
        HttpURLConnection h = null;
        try {
            String u = String.format(Locale.US, "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&timezone=auto"
                + "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_gusts_10m"
                + "&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day"
                + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset"
                + "&minutely_15=precipitation&forecast_minutely_15=4&forecast_days=7&wind_speed_unit=kmh", ct.lat, ct.lon);
            h = (HttpURLConnection) new URL(u).openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(15000);
            if (h.getResponseCode() != 200) throw new Exception("risposta");
            BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder(); String riga;
            while ((riga = r.readLine()) != null) sb.append(riga);
            r.close();
            JSONObject o = new JSONObject(sb.toString());
            p.edit().putString(chiave, sb.toString()).putLong("t_" + ct.id, System.currentTimeMillis()).apply();
            return o;
        } catch (Exception e) {
            try { if (vecchio != null) return new JSONObject(vecchio); } catch (Exception e2) { }
            return null;
        } finally {
            if (h != null) h.disconnect();
        }
    }
}

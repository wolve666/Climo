package it.educk.climo;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/* Consenso tra modelli per i widget: stesse regole di www/js/consenso.js, così app e widget dicono la stessa cosa.
   Se cambi pesi o soglie da una parte, cambiale anche dall'altra. */
class WidgetConsenso {
    static final String[] MODELLI = {"italia_meteo_arpae_icon_2i", "ecmwf_ifs025", "ecmwf_aifs025_single", "icon_seamless",
        "meteofrance_seamless", "ukmo_seamless", "gfs_seamless"};
    static final double[] PESI = {3, 2.5, 2, 2, 1.5, 1.5, 1};

    static String urlModelli(String q) {
        StringBuilder m = new StringBuilder();
        for (String x : MODELLI) m.append(m.length() > 0 ? "," : "").append(x);
        return "https://api.open-meteo.com/v1/forecast?" + q + "&models=" + m
            + "&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=7";
    }

    static String urlScenari(String q) {
        return "https://ensemble-api.open-meteo.com/v1/ensemble?" + q
            + "&models=ecmwf_ifs025,google_weathernext2_ensemble&hourly=precipitation&forecast_days=7";
    }

    static String urlItalia(String q) {
        return "https://api.open-meteo.com/v1/forecast?" + q + "&models=italia_meteo_arpae_icon_2i"
            + "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_gusts_10m"
            + "&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day"
            + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset"
            + "&forecast_days=3&wind_speed_unit=kmh";
    }

    private static String famiglia(int c) {
        return c >= 95 ? "temporale" : c >= 71 && c <= 77 || c == 85 || c == 86 ? "neve"
            : c >= 51 && c <= 67 || c >= 80 && c <= 82 ? "pioggia" : c == 45 || c == 48 ? "nebbia" : c >= 2 ? "nuvole" : "sereno";
    }

    /* mediana pesata: v[i][0] valore, v[i][1] peso */
    private static double mediana(List<double[]> l) {
        l.sort((a, b) -> Double.compare(a[0], b[0]));
        double tot = 0, acc = 0;
        for (double[] x : l) tot += x[1];
        for (double[] x : l) { acc += x[1]; if (acc >= tot / 2) return x[0]; }
        return l.get(l.size() - 1)[0];
    }

    /* voto pesato: vince la famiglia di cielo con più peso, poi il codice più votato dentro la famiglia */
    private static int voto(List<double[]> l) {
        Map<String, Double> fam = new java.util.LinkedHashMap<>();
        for (double[] x : l) fam.merge(famiglia((int) x[0]), x[1], Double::sum);
        String vince = null;
        for (Map.Entry<String, Double> e : fam.entrySet()) if (vince == null || e.getValue() > fam.get(vince)) vince = e.getKey();
        Map<Integer, Double> cod = new java.util.TreeMap<>();
        for (double[] x : l) if (famiglia((int) x[0]).equals(vince)) cod.merge((int) x[0], x[1], Double::sum);
        Integer c = null;
        for (Map.Entry<Integer, Double> e : cod.entrySet()) if (c == null || e.getValue() > cod.get(c)) c = e.getKey();
        return c;
    }

    private static List<double[]> valori(JSONObject sez, String v, int k, boolean[] usa) {
        List<double[]> l = new ArrayList<>();
        for (int i = 0; i < MODELLI.length; i++) {
            JSONArray a = usa[i] ? sez.optJSONArray(v + "_" + MODELLI[i]) : null;
            if (a != null && k < a.length() && !a.isNull(k)) l.add(new double[]{a.optDouble(k), PESI[i]});
        }
        return l;
    }

    private static Map<String, Integer> posizioni(JSONArray t) {
        Map<String, Integer> m = new HashMap<>();
        for (int i = 0; i < t.length(); i++) m.put(t.optString(i), i);
        return m;
    }

    /* dagli scenari alle probabilità, in forma compatta: {"h": {ora: %}, "d": {giorno: %}} */
    static JSONObject probabilita(JSONObject e) throws Exception {
        JSONObject eh = e.getJSONObject("hourly");
        JSONArray t = eh.getJSONArray("time");
        int n = t.length();
        int[] si = new int[n], su = new int[n];
        Map<String, int[]> giorni = new java.util.LinkedHashMap<>();
        for (Iterator<String> it = eh.keys(); it.hasNext(); ) {
            String chiave = it.next();
            if (!chiave.startsWith("precipitation")) continue;
            JSONArray a = eh.getJSONArray(chiave);
            Map<String, Double> somma = new HashMap<>();
            for (int k = 0; k < n && k < a.length(); k++) {
                if (a.isNull(k)) continue;
                double v = a.getDouble(k);
                su[k]++; if (v >= .1) si[k]++;
                somma.merge(t.getString(k).substring(0, 10), v, Double::sum);
            }
            for (Map.Entry<String, Double> g : somma.entrySet()) {
                int[] c = giorni.computeIfAbsent(g.getKey(), x -> new int[2]);
                c[1]++; if (g.getValue() >= .5) c[0]++;
            }
        }
        JSONObject h = new JSONObject(), d = new JSONObject();
        for (int k = 0; k < n; k++) if (su[k] > 0) h.put(t.getString(k), Math.round(si[k] * 100f / su[k]));
        for (Map.Entry<String, int[]> g : giorni.entrySet()) d.put(g.getKey(), Math.round(g.getValue()[0] * 100f / g.getValue()[1]));
        return new JSONObject().put("h", h).put("d", d);
    }

    /* applica modelli e probabilità alla previsione di base; ciò che manca resta com'è */
    static void applica(JSONObject base, JSONObject m, JSONObject prob) throws Exception {
        JSONObject h = base.getJSONObject("hourly"), d = base.getJSONObject("daily");
        JSONArray ht = h.getJSONArray("time"), dt = d.getJSONArray("time");
        JSONObject mh = m == null ? null : m.optJSONObject("hourly"), md = m == null ? null : m.optJSONObject("daily");
        if (mh == null) return;
        boolean[] usa = new boolean[MODELLI.length];
        int quanti = 0;
        for (int i = 0; i < MODELLI.length; i++) {
            JSONArray a = mh.optJSONArray("temperature_2m_" + MODELLI[i]);
            for (int k = 0; a != null && k < a.length() && !usa[i]; k++) usa[i] = !a.isNull(k);
            if (usa[i]) quanti++;
        }
        if (quanti < 3) return;
        Map<String, Integer> pos = posizioni(mh.getJSONArray("time"));
        for (int j = 0; j < ht.length(); j++) {
            Integer k = pos.get(ht.getString(j));
            if (k == null) continue;
            List<double[]> l = valori(mh, "temperature_2m", k, usa);
            if (!l.isEmpty()) h.getJSONArray("temperature_2m").put(j, mediana(l));
            l = valori(mh, "weather_code", k, usa);
            if (!l.isEmpty()) h.getJSONArray("weather_code").put(j, voto(l));
        }
        if (md != null) {
            pos = posizioni(md.getJSONArray("time"));
            for (int j = 0; j < dt.length(); j++) {
                Integer k = pos.get(dt.getString(j));
                if (k == null) continue;
                List<double[]> l = valori(md, "weather_code", k, usa);
                if (l.size() < 2) continue;
                d.getJSONArray("weather_code").put(j, voto(l));
                for (String v : new String[]{"temperature_2m_max", "temperature_2m_min"}) {
                    l = valori(md, v, k, usa);
                    if (!l.isEmpty()) d.getJSONArray(v).put(j, mediana(l));
                }
            }
        }
        if (prob != null) {
            JSONObject ph = prob.getJSONObject("h"), pd = prob.getJSONObject("d");
            for (int j = 0; j < ht.length(); j++) if (ph.has(ht.getString(j))) h.getJSONArray("precipitation_probability").put(j, ph.getInt(ht.getString(j)));
            for (int j = 0; j < dt.length(); j++) if (pd.has(dt.getString(j))) d.getJSONArray("precipitation_probability_max").put(j, pd.getInt(dt.getString(j)));
        }
        /* il cielo di adesso segue il consenso dell'ora corrente */
        String ora = base.getJSONObject("current").getString("time").substring(0, 13);
        for (int j = 0; j < ht.length(); j++) if (ht.getString(j).substring(0, 13).compareTo(ora) >= 0) {
            base.getJSONObject("current").put("weather_code", h.getJSONArray("weather_code").getInt(j));
            break;
        }
    }

    /* modello italiano: sostituisce i valori dei primi giorni dove disponibili */
    static void unisci(JSONObject base, JSONObject it) throws Exception {
        if (it == null) return;
        JSONObject cb = base.getJSONObject("current"), ci = it.optJSONObject("current");
        if (ci != null) for (Iterator<String> k = ci.keys(); k.hasNext(); ) {
            String v = k.next();
            if (!v.equals("time") && !v.equals("interval") && !ci.isNull(v)) cb.put(v, ci.get(v));
        }
        for (String sez : new String[]{"hourly", "daily"}) {
            JSONObject b = base.getJSONObject(sez), x = it.optJSONObject(sez);
            if (x == null) continue;
            Map<String, Integer> pos = posizioni(b.getJSONArray("time"));
            JSONArray t = x.getJSONArray("time");
            for (Iterator<String> k = x.keys(); k.hasNext(); ) {
                String v = k.next();
                JSONArray da = x.optJSONArray(v), a = b.optJSONArray(v);
                if (v.equals("time") || da == null || a == null) continue;
                for (int i = 0; i < da.length(); i++) {
                    Integer j = pos.get(t.getString(i));
                    if (j != null && !da.isNull(i)) a.put(j, da.get(i));
                }
            }
        }
    }
}

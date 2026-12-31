package it.educk.climo;

import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowInsetsControllerCompat;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/* Ponte tra l'app e Android: aggiornamenti dentro l'app e link esterni */
@CapacitorPlugin(name = "Meteo")
public class MeteoPlugin extends Plugin {

    /* all'avvio: se l'aggiornamento scaricato è già installato, l'APK si cancella */
    @Override
    public void load() {
        new Thread(() -> {
            try {
                File apk = new File(cartella(), "aggiornamento.apk");
                if (!apk.exists()) return;
                android.content.pm.PackageManager pm = getContext().getPackageManager();
                android.content.pm.PackageInfo a = pm.getPackageArchiveInfo(apk.getPath(), 0), i = pm.getPackageInfo(getContext().getPackageName(), 0);
                if (a == null || a.versionCode <= i.versionCode) apk.delete();
            } catch (Exception ignored) { }
        }).start();
    }

    private File cartella() {
        File dir = new File(getContext().getCacheDir(), "aggiornamento");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    /* scarica la nuova APK nella memoria temporanea dell'app, cancellando quella precedente;
       manda l'evento "progresso" con p da 0 a 100 */
    @PluginMethod
    public void scaricaApk(PluginCall call) {
        final String indirizzo = call.getString("url");
        if (indirizzo == null) { call.reject("Indirizzo mancante"); return; }
        new Thread(() -> {
            File dir = cartella();
            File[] vecchi = dir.listFiles();
            if (vecchi != null) for (File f : vecchi) f.delete();
            File apk = new File(dir, "aggiornamento.apk");
            HttpURLConnection c = null;
            try {
                URL u = new URL(indirizzo);
                int salti = 0;
                while (true) {
                    c = (HttpURLConnection) u.openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(30000);
                    int code = c.getResponseCode();
                    if (code >= 300 && code < 400 && salti++ < 5) {
                        u = new URL(u, c.getHeaderField("Location"));
                        c.disconnect();
                        continue;
                    }
                    if (code != 200) throw new Exception("risposta " + code);
                    break;
                }
                long tot = c.getContentLengthLong(), letti = 0;
                int ultimo = -1;
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        letti += n;
                        int p = tot > 0 ? (int) (letti * 100 / tot) : -1;
                        if (p != ultimo) {
                            ultimo = p;
                            JSObject ev = new JSObject();
                            ev.put("p", p);
                            notifyListeners("progresso", ev);
                        }
                    }
                }
                call.resolve();
            } catch (Exception e) {
                apk.delete();
                call.reject("Download non riuscito: " + e.getMessage());
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    /* apre l'installatore di Android con l'APK scaricata;
       se manca il permesso, apre la schermata per concederlo e risponde "permesso" */
    @PluginMethod
    public void installaApk(PluginCall call) {
        File apk = new File(cartella(), "aggiornamento.apk");
        if (!apk.exists()) { call.reject("File non trovato"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(s);
            call.reject("permesso");
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Installazione non avviata: " + e.getMessage());
        }
    }

    /* apre un indirizzo nel browser del telefono */
    @PluginMethod
    public void apriLink(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url", "")));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /* colore della barra di stato e della barra di navigazione, con icone chiare o scure leggibili */
    @PluginMethod
    public void barre(PluginCall call) {
        final String alto = call.getString("alto", "#0F1115"), basso = call.getString("basso", "#0F1115");
        final boolean chiaro = Boolean.TRUE.equals(call.getBoolean("chiaro", false));
        getActivity().runOnUiThread(() -> {
            try {
                Window w = getActivity().getWindow();
                w.setStatusBarColor(Color.parseColor(alto));
                w.setNavigationBarColor(Color.parseColor(basso));
                WindowInsetsControllerCompat c = new WindowInsetsControllerCompat(w, w.getDecorView());
                c.setAppearanceLightStatusBars(chiaro);
                c.setAppearanceLightNavigationBars(chiaro);
            } catch (Exception ignored) {}
            call.resolve();
        });
    }

    /* tema del telefono: true se Android è in modalità scura */
    @PluginMethod
    public void temaSistema(PluginCall call) {
        int m = getContext().getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        JSObject r = new JSObject();
        r.put("scuro", m == Configuration.UI_MODE_NIGHT_YES);
        call.resolve(r);
    }

    /* elenco delle città e fonte delle previsioni per i widget: li scrive l'app, lo leggono i widget */
    @PluginMethod
    public void salvaCitta(PluginCall call) {
        String j = call.getString("citta", "[]");
        getContext().getSharedPreferences(WidgetDati.PREF, android.content.Context.MODE_PRIVATE).edit()
            .putString("citta", j).putString("modello", call.getString("modello", "consenso")).apply();
        call.resolve();
    }

    /* chiede a tutti i widget di ridisegnarsi con dati freschi */
    @PluginMethod
    public void aggiornaWidget(PluginCall call) {
        android.content.Context c = getContext();
        WidgetLavoro.programma(c);
        Class<?>[] tutti = {ProvAdesso.class, ProvOre.class, ProvGiorni.class, ProvOrologio.class};
        for (Class<?> k : tutti) {
            Intent i = new Intent(WidgetBase.AZIONE);
            i.setComponent(new android.content.ComponentName(c, k));
            c.sendBroadcast(i);
        }
        call.resolve();
    }

    /* città del widget toccato (una sola volta) */
    @PluginMethod
    public void apertura(PluginCall call) {
        JSObject r = new JSObject();
        Intent i = getActivity().getIntent();
        String id = i == null ? null : i.getStringExtra("citta");
        if (id != null && !id.isEmpty()) { r.put("citta", id); i.removeExtra("citta"); }
        call.resolve(r);
    }

    /* stato dei widget: ultimo ridisegno e se Android limita l'app in background */
    @PluginMethod
    public void statoWidget(PluginCall call) {
        android.content.Context c = getContext();
        JSObject r = new JSObject();
        r.put("ultimo", WidgetDati.pref(c).getLong("ultimo", 0));
        android.os.PowerManager pm = (android.os.PowerManager) c.getSystemService(android.content.Context.POWER_SERVICE);
        r.put("libero", pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        call.resolve(r);
    }

    /* apre la pagina dell'app nelle impostazioni di Android (Batteria -> Senza restrizioni) */
    @PluginMethod
    public void apriBatteria(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) { }
        call.resolve();
    }
}

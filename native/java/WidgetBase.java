package it.educk.climo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.util.TypedValue;
import android.widget.RemoteViews;
import org.json.JSONObject;

/* Base comune dei quattro widget: disegna l'immagine, la mette nel widget e gestisce tocco e aggiornamenti */
public abstract class WidgetBase extends AppWidgetProvider {
    static final String AZIONE = "it.educk.climo.AGGIORNA_WIDGET";
    static final String RIDISEGNA = "it.educk.climo.RIDISEGNA_WIDGET";

    abstract int tipo();

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { WidgetLavoro.programma(c); aggiornaAsync(c, m, ids, false); }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { aggiornaAsync(c, m, new int[]{id}, false); }

    @Override
    public void onReceive(Context c, Intent i) {
        if (AZIONE.equals(i.getAction()) || RIDISEGNA.equals(i.getAction())) {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            aggiornaAsync(c, m, m.getAppWidgetIds(new ComponentName(c, getClass())), AZIONE.equals(i.getAction()));
        } else super.onReceive(c, i);
    }

    /* prossimo ridisegno tra 10 minuti: allarme che non sveglia il telefono,
       scatta appena lo schermo è acceso, così il puntino dell'ora è sempre al suo posto */
    private void programma(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            android.app.AlarmManager am = (android.app.AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            Intent i = new Intent(RIDISEGNA).setComponent(new ComponentName(c, getClass()));
            PendingIntent pi = PendingIntent.getBroadcast(c, tipo() + 100, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (m.getAppWidgetIds(new ComponentName(c, getClass())).length == 0) { am.cancel(pi); return; }
            am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 15 * 60 * 1000L, pi);
        } catch (Exception e) { }
    }

    @Override
    public void onDisabled(Context c) {
        android.app.AlarmManager am = (android.app.AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(RIDISEGNA).setComponent(new ComponentName(c, getClass()));
        am.cancel(PendingIntent.getBroadcast(c, tipo() + 100, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        android.content.SharedPreferences.Editor e = WidgetDati.pref(c).edit();
        for (int id : ids) e.remove("w" + id);
        e.apply();
    }

    private void aggiornaAsync(final Context ctx, final AppWidgetManager m, final int[] ids, final boolean forza) {
        final PendingResult pr = goAsync();
        final Context c = ctx.getApplicationContext();
        new Thread(() -> {
            try { for (int id : ids) aggiorna(c, m, id, tipo(), forza); }
            catch (Exception e) { }
            finally { programma(c); if (pr != null) pr.finish(); }
        }).start();
    }

    /* disegna e invia un widget; chiamabile anche dalla schermata di impostazioni */
    static void aggiorna(Context c, AppWidgetManager m, int id, int tipo, boolean forza) {
        Disegno.Op op = WidgetDati.opzioni(c, id);
        WidgetDati.Citta ct = WidgetDati.trova(c, op.citta);
        Bundle o = m.getAppWidgetOptions(id);
        boolean vert = c.getResources().getConfiguration().orientation != Configuration.ORIENTATION_LANDSCAPE;
        float w = o.getInt(vert ? AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 250);
        float h = o.getInt(vert ? AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
        if (w < 60) w = 250;
        if (h < 60) h = 110;
        boolean orologio = tipo == Disegno.OROLOGIO;
        RemoteViews rv = new RemoteViews(c.getPackageName(), orologio ? R.layout.widget_orologio : R.layout.widget_img);
        if (ct == null) {
            rv.setImageViewBitmap(R.id.img, messaggio(c, w, h, "Apri Climo per scegliere le città"));
        } else {
            JSONObject mt = WidgetDati.meteo(c, ct, forza);
            Bitmap bm = mt == null ? messaggio(c, w, h, "Dati non disponibili") : Disegno.rendi(c, tipo, op, ct, mt, w, h);
            rv.setImageViewBitmap(R.id.img, bm);
        }
        if (orologio) {
            float dens = c.getResources().getDisplayMetrics().density;
            float s = Disegno.scalaOrologio(w, h);
            int col = op.stile == 2 || (op.stile == 0 && op.testo == 1) ? 0xFF1A1A1A : (op.stile == 1 ? 0xFFF5F5F7 : 0xFFFFFFFF);
            rv.setTextColor(R.id.data, col);
            rv.setTextColor(R.id.ora, col);
            rv.setTextViewTextSize(R.id.data, TypedValue.COMPLEX_UNIT_DIP, 14 * s);
            rv.setTextViewTextSize(R.id.ora, TypedValue.COMPLEX_UNIT_DIP, 56 * s);
            /* app Orologio: prima quella Samsung, poi quella standard di Android */
            Intent sv = c.getPackageManager().getLaunchIntentForPackage("com.sec.android.app.clockpackage");
            if (sv == null) sv = new Intent(android.provider.AlarmClock.ACTION_SHOW_ALARMS);
            sv.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            rv.setOnClickPendingIntent(R.id.txt, PendingIntent.getActivity(c, 5000 + id, sv, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            rv.setViewPadding(R.id.txt, 0, Math.round(6 * s * dens), Math.round(16 * s * dens), 0);
        }
        Intent in = new Intent(c, MainActivity.class);
        in.putExtra("citta", ct == null ? "" : ct.id);
        in.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        rv.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, id, in, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(id, rv);
        WidgetDati.pref(c).edit().putLong("ultimo", System.currentTimeMillis()).apply();
    }

    private static Bitmap messaggio(Context c, float w, float h, String testo) {
        Disegno.Op op = new Disegno.Op();
        op.stile = 1; op.sfondo = 60;
        return Disegno.messaggio(c, op, w, h, testo);
    }
}

package it.educk.climo;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;

/* Aggiorna tutti i widget ogni 15 minuti circa: è il canale che Android (e Samsung) rispettano di più */
public class WidgetLavoro extends JobService {
    static final int ID = 7310;

    static void programma(Context c) {
        try {
            JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js.getPendingJob(ID) != null) return;
            js.schedule(new JobInfo.Builder(ID, new ComponentName(c, WidgetLavoro.class))
                .setPeriodic(15 * 60 * 1000L)
                .setPersisted(true)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_NONE)
                .build());
        } catch (Exception e) { }
    }

    static void ferma(Context c) {
        try { ((JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE)).cancel(ID); } catch (Exception e) { }
    }

    @Override
    public boolean onStartJob(final JobParameters jp) {
        final Context c = getApplicationContext();
        new Thread(() -> {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            Class<?>[] tutti = {ProvAdesso.class, ProvOre.class, ProvGiorni.class, ProvOrologio.class};
            int[] tipi = {Disegno.ADESSO, Disegno.ORE, Disegno.GIORNI, Disegno.OROLOGIO};
            for (int k = 0; k < tutti.length; k++)
                for (int id : m.getAppWidgetIds(new ComponentName(c, tutti[k])))
                    try { WidgetBase.aggiorna(c, m, id, tipi[k], false); } catch (Exception e) { }
            jobFinished(jp, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters jp) { return true; }
}

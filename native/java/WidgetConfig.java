package it.educk.climo;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.List;

/* Impostazioni di un widget: città, stile, trasparenza dello sfondo, cornice */
public class WidgetConfig extends Activity {
    private int id = AppWidgetManager.INVALID_APPWIDGET_ID;
    private int tipo = Disegno.ADESSO;
    private List<WidgetDati.Citta> citta;
    private Spinner sCitta, sStile, sTesto;
    private SeekBar bSfondo, bCornice;
    private CheckBox cSveglia;
    private TextView tSfondo, tCornice;
    private android.widget.ImageView vista;
    private float pw, ph;                 // misura dell'anteprima, in dp
    private String scaricate = " ";       // città già richieste in questa apertura

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private TextView etichetta(String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(13);
        t.setPadding(0, dp(14), 0, dp(2));
        return t;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setResult(RESULT_CANCELED);
        Intent in = getIntent();
        if (in.getExtras() != null) id = in.getExtras().getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return; }
        AppWidgetProviderInfo info = AppWidgetManager.getInstance(this).getAppWidgetInfo(id);
        String cls = info == null ? "" : info.provider.getClassName();
        if (cls.endsWith("ProvOre")) tipo = Disegno.ORE;
        else if (cls.endsWith("ProvGiorni")) tipo = Disegno.GIORNI;
        else if (cls.endsWith("ProvOrologio")) tipo = Disegno.OROLOGIO;
        citta = WidgetDati.citta(this);
        if (citta.isEmpty()) {
            Toast.makeText(this, "Apri prima Climo, poi aggiungi il widget", Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        setTitle("Impostazioni widget");
        Disegno.Op op = WidgetDati.opzioni(this, id);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(20), dp(12), dp(20), dp(20));

        /* anteprima su uno sfondo metà scuro e metà chiaro, per giudicare la trasparenza su ogni sfondo */
        float[][] mis = {{165, 180}, {330, 172}, {330, 250}, {330, 172}};
        float posto = getResources().getDisplayMetrics().widthPixels / getResources().getDisplayMetrics().density - 64;
        float riduci = Math.min(1f, posto / mis[tipo][0]);
        pw = mis[tipo][0]; ph = mis[tipo][1];
        vista = new android.widget.ImageView(this);
        vista.setContentDescription("Anteprima del widget");
        vista.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);
        vista.setPadding(dp(12), dp(12), dp(12), dp(12));
        android.graphics.drawable.GradientDrawable sf = new android.graphics.drawable.GradientDrawable(
            android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT, new int[]{0xFF27506B, 0xFF7A8FA6, 0xFFE4DED6});
        sf.setCornerRadius(dp(16));
        vista.setBackground(sf);
        col.addView(vista, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(Math.round(ph * riduci) + 24)));

        col.addView(etichetta("Città"));
        sCitta = new Spinner(this);
        List<String> nomi = new ArrayList<>();
        int sel = 0;
        for (int i = 0; i < citta.size(); i++) {
            nomi.add(citta.get(i).id.equals("gps") ? citta.get(i).nome + " (posizione attuale)" : citta.get(i).nome);
            if (citta.get(i).id.equals(op.citta)) sel = i;
        }
        sCitta.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, nomi));
        sCitta.setSelection(sel);
        col.addView(sCitta);

        col.addView(etichetta("Stile"));
        sStile = new Spinner(this);
        sStile.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item,
            new String[]{"Trasparente", "Scuro", "Chiaro", "Cielo dinamico"}));
        sStile.setSelection(op.stile);
        col.addView(sStile);

        col.addView(etichetta("Colore del testo (stile trasparente)"));
        sTesto = new Spinner(this);
        sTesto.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, new String[]{"Bianco", "Nero"}));
        sTesto.setSelection(op.testo);
        col.addView(sTesto);

        tSfondo = etichetta("");
        col.addView(tSfondo);
        bSfondo = new SeekBar(this);
        bSfondo.setMax(100);
        bSfondo.setProgress(op.sfondo);
        col.addView(bSfondo);

        tCornice = etichetta("");
        col.addView(tCornice);
        bCornice = new SeekBar(this);
        bCornice.setMax(100);
        bCornice.setProgress(op.cornice);
        col.addView(bCornice);

        cSveglia = new CheckBox(this);
        cSveglia.setText("Mostra la prossima sveglia");
        cSveglia.setChecked(op.sveglia);
        if (tipo == Disegno.OROLOGIO) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.topMargin = dp(14);
            col.addView(cSveglia, lp);
        }

        SeekBar.OnSeekBarChangeListener l = new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int v, boolean u) { testi(); }
            public void onStartTrackingTouch(SeekBar s) { }
            public void onStopTrackingTouch(SeekBar s) { }
        };
        bSfondo.setOnSeekBarChangeListener(l);
        bCornice.setOnSeekBarChangeListener(l);
        sStile.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            public void onItemSelected(AdapterView<?> a, View v, int pos, long idd) {
                /* uno stile con sfondo non si vede a trasparenza zero: lo porto a un valore sensato */
                if (pos != 0 && bSfondo.getProgress() == 0) bSfondo.setProgress(85);
                testi();
            }
            public void onNothingSelected(AdapterView<?> a) { }
        });
        AdapterView.OnItemSelectedListener scelta = new AdapterView.OnItemSelectedListener() {
            public void onItemSelected(AdapterView<?> a, View v, int pos, long idd) { anteprima(); }
            public void onNothingSelected(AdapterView<?> a) { }
        };
        sCitta.setOnItemSelectedListener(scelta);
        sTesto.setOnItemSelectedListener(scelta);
        cSveglia.setOnCheckedChangeListener((x, si) -> anteprima());
        testi();

        Button salva = new Button(this);
        salva.setText("Salva");
        salva.setOnClickListener(v -> salva());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(24);
        col.addView(salva, lp);

        ScrollView sv = new ScrollView(this);
        sv.addView(col);
        setContentView(sv);
    }

    private void testi() {
        tSfondo.setText("Sfondo: " + bSfondo.getProgress() + "%  (0 = completamente trasparente)");
        tCornice.setText("Cornice: " + bCornice.getProgress() + "%  (0 = nessuna)");
        anteprima();
    }

    /* le scelte fatte finora nella schermata */
    private Disegno.Op scelte() {
        Disegno.Op op = new Disegno.Op();
        op.citta = citta.get(Math.max(0, sCitta.getSelectedItemPosition())).id;
        op.stile = sStile.getSelectedItemPosition();
        op.testo = sTesto.getSelectedItemPosition();
        op.sfondo = bSfondo.getProgress();
        op.cornice = bCornice.getProgress();
        op.sveglia = cSveglia.isChecked();
        return op;
    }

    private void anteprima() {
        if (vista == null || cSveglia == null) return;
        Disegno.Op op = scelte();
        final WidgetDati.Citta ct = citta.get(Math.max(0, sCitta.getSelectedItemPosition()));
        org.json.JSONObject m = WidgetDati.inMemoria(this, ct);
        if (m != null) { vista.setImageBitmap(Disegno.anteprima(this, tipo, op, ct, m, pw, ph)); return; }
        vista.setImageBitmap(Disegno.messaggio(this, op, pw, ph, scaricate.contains(" " + ct.id + " ") ? "Dati non disponibili" : "Scarico le previsioni…"));
        if (scaricate.contains(" " + ct.id + " ")) return;
        scaricate += ct.id + " ";
        final android.content.Context c = getApplicationContext();
        new Thread(() -> { WidgetDati.meteo(c, ct, false); runOnUiThread(() -> { if (!isFinishing()) anteprima(); }); }).start();
    }

    private void salva() {
        Disegno.Op op = scelte();
        WidgetDati.salvaOpzioni(this, id, op);
        final AppWidgetManager m = AppWidgetManager.getInstance(this);
        final int t = tipo, wid = id;
        final android.content.Context c = getApplicationContext();
        new Thread(() -> WidgetBase.aggiorna(c, m, wid, t, false)).start();
        Intent r = new Intent();
        r.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        setResult(RESULT_OK, r);
        finish();
    }
}

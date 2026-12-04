# Aggiunge al manifest Android: posizione (facoltativa), installazione degli aggiornamenti e widget
p = 'android/app/src/main/AndroidManifest.xml'
s = open(p, encoding='utf-8').read()
perm = ('<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n'
        '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n'
        '    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n'
        '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n'
        '    <uses-permission android:name="com.android.alarm.permission.SET_ALARM" />\n'
        '    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />\n'
        '    <queries><intent><action android:name="android.intent.action.SHOW_ALARMS" /></intent><package android:name="com.sec.android.app.clockpackage" /></queries>\n')
if 'ACCESS_COARSE_LOCATION' not in s:
    s = s.replace('<application', perm + '    <application', 1)

def ricevitore(nome, xml, etichetta):
    return ('        <receiver android:name=".%s" android:exported="true" android:label="%s">\n'
            '            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>\n'
            '            <meta-data android:name="android.appwidget.provider" android:resource="@xml/%s" />\n'
            '        </receiver>\n') % (nome, etichetta, xml)

widget = (ricevitore('ProvAdesso', 'widget_adesso', 'Climo · Adesso')
          + ricevitore('ProvOre', 'widget_ore', 'Climo · Ora per ora')
          + ricevitore('ProvGiorni', 'widget_giorni', 'Climo · Prossimi giorni')
          + ricevitore('ProvOrologio', 'widget_orologio', 'Climo · Orologio')
          + '        <service android:name=".WidgetLavoro" android:permission="android.permission.BIND_JOB_SERVICE" android:exported="false" />\n'
          + '        <activity android:name=".WidgetConfig" android:exported="true" android:theme="@android:style/Theme.Material.Light.Dialog">\n'
            '            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_CONFIGURE" /></intent-filter>\n'
            '        </activity>\n')
if 'ProvOrologio' not in s:
    s = s.replace('</application>', widget + '    </application>', 1)
open(p, 'w', encoding='utf-8').write(s)
print('manifest ok')

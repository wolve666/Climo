# Aggiunge al manifest Android: posizione (facoltativa) e installazione degli aggiornamenti
p = 'android/app/src/main/AndroidManifest.xml'
s = open(p, encoding='utf-8').read()
perm = ('<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n'
        '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n'
        '    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n'
        '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n')
if 'ACCESS_COARSE_LOCATION' not in s:
    s = s.replace('<application', perm + '    <application', 1)
open(p, 'w', encoding='utf-8').write(s)
print('manifest ok')

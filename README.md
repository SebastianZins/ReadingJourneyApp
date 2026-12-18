# ReadingJourneyApp
## Entwicklung

Im Verzeichnis App mit Node 26 zuerst `npm ci`, dann `npm start` ausführen.
Der Entwicklungsproxy leitet /api an http://localhost:5000 weiter.
Ohne API bleibt die Anmeldung mit einem Hinweis sichtbar. Es gibt keinen Demo-Zugang.
Die HTTP-Testantworten existieren nur in den Spec-Dateien.

- `npm test` startet die Tests einmalig.
- `npm run lint` prüft den Angular-Code.
- `npm run build` erzeugt dist/reading-journey/browser.
- `npm run android:sync` baut die App und synchronisiert Capacitor.
- `npx cap open android` öffnet das native Projekt in Android Studio.

GitHub Actions testet bei Push und Pull Request vor dem Web-Build.
PrimeNG 22 benötigt einen gültigen Schlüssel in src/app/app.config.ts (license).
Siehe [PrimeUI Community License](https://primeui.dev/licenses/community).

## API-Vertrag

Vor dem ersten POST ruft Angular GET /api/v1/auth/xsrf auf. Alle folgenden Endpunkte erwarten POST unter /api/v1/auth/. Anfragen ohne Parameter senden {}.
User enthält id, name, mail (Strings) und mfaActive (Boolean).

| Pfad | Eingabe | Erfolg |
| --- | --- | --- |
| check | {} | status authenticated mit user oder unauthenticated, alternativ 401 bei fehlender Sitzung |
| register | name, mail, password | 204, anschließend regulär anmelden |
| login | mail, password, rememberMe | status authenticated mit user oder mfaRequired |
| mfa/verify | code als sechsstelliger String | status authenticated mit user |
| mfa/cancel | {} | 204, nur die offene Challenge verwerfen |
| refresh | {} | 204 und neue Cookies |
| logout | {} | 204, Sitzung widerrufen und Cookies löschen |

Beispiel für einen vollständigen Login

```json
{"status":"authenticated","user":{"id":"123","name":"Alex","mail":"alex@example.org","mfaActive":true}}
```

- Der Server setzt JWT und rotierendes Refresh-Token als Secure HttpOnly Cookies mit passendem SameSite und Pfad. Bei MFA bis zur Bestätigung nur die kurzlebige Challenge ausstellen. Remember Me serverseitig an die Challenge binden.
- Ohne Remember Me Sitzungscookies ohne Max-Age und Expires verwenden. Reload und neue Tabs teilen sich die Sitzung. Browser können Sitzungscookies beim Wiederherstellen der letzten Sitzung behalten. Mit Remember Me darf der Server persistente Cookies ausstellen und bei check verlängern. Absolute Laufzeit und Inaktivitätslimit immer serverseitig erzwingen.
- Beim Start einmal check ausführen. Für abgelaufene Access Tokens mit gültiger Sitzung das gemeinsame Verhalten bei Reload und neuen Tabs serverseitig berücksichtigen. Interne Navigation verwendet den Signal-State.
- GET /api/v1/auth/xsrf stellt das Token bereit. Lesbares Cookie RJ-XSRF-TOKEN mit Path=/ und Header X-RJ-XSRF-TOKEN serverseitig validieren. Token während eines Refreshs stabil halten, da wartende Requests ihren Header behalten. Auch Login und Logout schützen.
- Nur geschützte API-Aufrufe lösen Refresh aus. 401 vor Seiteneffekten zurückgeben, fehlende Berechtigung als 403 melden. Schreibende Operationen gegen doppelte Ausführung absichern. Bei fehlgeschlagenem Refresh wird auch bei Netzfehlern lokal abgemeldet.
- Web Locks serialisieren Auth-Aufrufe in unterstützten Browsern. BroadcastChannel verwirft bei Logout oder Kontowechsel den bisherigen lokalen Zustand. Die API muss parallele Zugriffe und Token-Rotation auch ohne diese Browserfunktionen absichern.
- Beim Web-Hosting den Angular-Router auf index.html zurückführen und /api separat behandeln. Die CSP in src/index.html erlaubt lokale Skripte und blockiert Inline-Skripte, eval und fremde Skriptquellen. Inline-Stile bleiben für Angular und PrimeNG erlaubt. Serverseitig zusätzlich frame-ancestors 'none' per CSP-Header setzen. Keine unkontrollierten Dateien als Skripte unter derselben Origin ausliefern.

## Nächste Schritte

- Android verwendet vorläufig app.readingjourney.mobile. Vor Veröffentlichung bestätigen. Die relative Web-API benötigt für die native WebView noch ein HTTPS-Ziel samt passender CSP, Credentials, XSRF- und Cookie-Konfiguration. Login, Refresh, Neustart und Logout auf dem Gerät testen.
- Die Primärfarben in src/theme.scss später pro Benutzer und Modus auswählbar machen. Kontrast von Text, Hover- und Fokuszuständen berücksichtigen.

# ExtraJob per Android

Il progetto Android nativo è nella cartella `android/` ed è gestito da Capacitor.

L'app carica `https://www.extrajobs.app`, mantenendo attivi il backend Next.js, Supabase e Stripe esistenti. Per questo motivo è necessaria una connessione internet.

## Sviluppo

1. Installa Android Studio con un JDK incluso.
2. Esegui `npm run android:sync` dopo ogni modifica a `capacitor.config.ts` o all'integrazione nativa.
3. Esegui `npm run android:open` per aprire il progetto in Android Studio.
4. Avvia l'app su un emulatore o un dispositivo Android.

## Pubblicazione su Play Store

1. Prima della prima pubblicazione, conferma l'identificativo definitivo in `capacitor.config.ts` (`appId`). Non modificarlo dopo aver pubblicato l'app.
2. In Android Studio, seleziona **Build > Generate Signed Bundle / APK > Android App Bundle**.
3. Crea e conserva in modo sicuro la chiave di firma, quindi carica il file `.aab` risultante nella Google Play Console.
4. Personalizza icona, splash screen, schermate dello store e informativa privacy prima dell'invio in revisione.

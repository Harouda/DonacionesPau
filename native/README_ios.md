# iOS wrapper (Capacitor) + CoreNFC — Guía rápida

Objetivo
- Ejecutar la UI web (`DonacionesPau`) en un `WKWebView` dentro de una app nativa iOS y leer tags NFC reales con CoreNFC.
- Comunicación: plugin nativo (Swift) expone lectura NFC a la UI mediante la bridge de Capacitor.

Requisitos
- Mac con Xcode (>=12). Una versión reciente de Xcode es necesaria.
- Node.js + npm (para Capacitor). 
- (Opcional para distribución) Apple Developer account para firmar y distribuir (TestFlight o ad-hoc).
- Dispositivo iOS con NFC (tu iPad 13 Pro tiene NFC y es compatible con CoreNFC).

Resumen de pasos
1. Preparar el proyecto web (carpeta `www` o usar el código existente en `DonacionesPau`).
2. Inicializar Capacitor en una copia del proyecto web.
3. Añadir la plataforma iOS: `npx cap add ios`.
4. Crear un plugin nativo (o añadir código Swift en App) que use `NFCNDEFReaderSession`.
5. Añadir permisos en `Info.plist` y habilitar la capability "Near Field Communication Tag Reading".
6. Compilar en Xcode y ejecutar en tu iPad conectado.

Comandos (ejemplo)
```bash
# desde una carpeta temporal o dentro del repo
cd "C:/Users/Mohamed/Desktop/DonacionesPau"
# instalar Capacitor globalmente (opcional)
npm install @capacitor/cli @capacitor/core --save-dev
# inicializar (si no existe package.json crear con npm init -y)
# npm init -y
npx cap init DonacionesPau com.tuorg.donaciones --web-dir=.
# añadir iOS
npx cap add ios
# abrir workspace en Xcode
npx cap open ios
```

Notas:
- `--web-dir=.` usa los archivos estáticos del directorio actual. En proyectos más organizados conviene copiarlos a `www/` o buildar.
- Tras cualquier cambio en los archivos web, ejecutar `npx cap copy ios` para sincronizar y luego `npx cap open ios`.

Ejemplo de plugin Swift (simplificado)
- Añade un archivo Swift nuevo al target iOS (por ejemplo `NFCPlugin.swift`) y usa el siguiente código como base:

```swift
import Foundation
import Capacitor
import CoreNFC

@objc(NFCPlugin)
public class NFCPlugin: CAPPlugin, NFCNDEFReaderSessionDelegate {
    var nfcSession: NFCNDEFReaderSession?
    var resolve: CAPPluginCall?

    @objc func startScan(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard NFCNDEFReaderSession.readingAvailable else {
                call.reject("NFC no disponible en este dispositivo")
                return
            }
            self.resolve = call
            self.nfcSession = NFCNDEFReaderSession(delegate: self, queue: nil, invalidateAfterFirstRead: true)
            self.nfcSession?.alertMessage = "Acerca el tag NFC al lector"
            self.nfcSession?.begin()
        }
    }

    public func readerSession(_ session: NFCNDEFReaderSession, didInvalidateWithError error: Error) {
        if let call = self.resolve {
            call.reject("Session invalidada: \(error.localizedDescription)")
            self.resolve = nil
        }
        self.nfcSession = nil
    }

    public func readerSession(_ session: NFCNDEFReaderSession, didDetectNDEFs messages: [NFCNDEFMessage]) {
        // Procesar el primer mensaje y devolver registros
        guard let msg = messages.first else { return }
        var records: [[String:Any]] = []
        for rec in msg.records {
            let payload = String(data: rec.payload, encoding: .utf8) ?? ""
            records.append(["tnf": rec.typeNameFormat.rawValue, "type": String(data: rec.type, encoding: .utf8) ?? "", "payload": payload])
        }
        if let call = self.resolve {
            call.resolve(["records": records])
            self.resolve = nil
        }
    }
}
```

Cómo exponer el plugin a JavaScript
- Registra el plugin en `Capacitor` (si usas la estructura de plugin oficial o simplemente llamas desde la `Bridge`):

JS ejemplo para llamar desde la UI
```js
import { Plugins } from '@capacitor/core';
const { NFCPlugin } = Plugins;

async function scanNfc(){
  try{
    const res = await NFCPlugin.startScan();
    console.log('NFC data', res);
    // procesar res.records
  }catch(err){
    console.error(err);
    alert('Error NFC: ' + err);
  }
}
```

Info.plist y capacidades
- Añadir clave `NFCReaderUsageDescription` con texto explicativo (por ejemplo: "Usamos NFC para leer el identificador del donante al acercar la tarjeta").
- En Xcode, en el target > Signing & Capabilities, añadir "Near Field Communication Tag Reading".

Limitaciones y distribución
- Necesitas compilar con Xcode en un Mac y ejecutar en el iPad conectado (o distribuir vía TestFlight / ad-hoc con Apple Developer account).
- No existe Web NFC en Safari iOS (limitado), por eso necesitamos la app nativa.

Alternativa si no quieres compilar:
- Usar un lector NFC externo que envíe eventos a un servidor accesible desde la PWA (requiere hardware adicional y configuración).

Siguiente paso que puedo hacer aquí
- A: crear un esqueleto de plugin Swift (`native/NFCPlugin.swift`) y un `native/README_ios.md` (he añadido este README).
- B: generar un `capacitor.config.json` y `package.json` de ejemplo en `native/` para que puedas ejecutar `npx cap add ios` más fácilmente desde un Mac.

Dime si quieres que genere el esqueleto del plugin y los archivos `package.json`/`capacitor.config.json` en `native/` para que los copies a un Mac y ejecutes los comandos allí. Si sí, los crearé ahora.
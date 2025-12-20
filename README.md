Proyecto: Interfaz minimalista de donaciones

Contenido generado:
- index.html — interfaz principal (usa logo.png).
- styles.css — estilos con estética árabe/musulmana (fuentes Amiri/Cairo).
- script.js — interacción mínima (selección de cantidad, modal de confirmación).

Instrucciones rápidas:
1) Guarda el logo que adjuntaste como `logo.png` en la carpeta `images/` del proyecto (ruta: `images/logo.png`).
	- Ya creé la carpeta `images/` en el repositorio; copia allí `logo.png`.
2) Abre `index.html` en un navegador para ver la interfaz.

Siguientes pasos sugeridos (confírmame cuál quieres que haga):
- Integrar pasarela de pago: puedo añadir un `server.js` de ejemplo para Stripe o PayPal y conectar el frontend.
- Localización completa (traducciones definitivas: árabe/español) y adaptar direccionalidad RTL completa.

El diseño actual muestra una aleyah principal y otra que aparece tras completar la donación, incluye animación de celebración (confetti) y enlaces de contacto.

Prueba rápida local:
```bash
# abre el archivo index.html en tu navegador o sirve la carpeta con un servidor estático
# por ejemplo (python 3):
python -m http.server 8000
# luego abre http://localhost:8000
```

Quitar fondo del logo (opcional):

Si tu logo tiene un fondo cuadrado y quieres obtener una versión con fondo transparente, hay un script simple incluido que intenta eliminar píxeles casi blancos:

```bash
pip install pillow
python scripts/remove_bg.py images/logo.png images/logo_clean.png
```

El `index.html` intenta cargar `images/logo_clean.png` y, si no existe, usa `images/logo.png` como fallback. Si el resultado no es perfecto, te recomiendo usar un editor (Photopea, remove.bg o Photoshop) para obtener un PNG/SVG con fondo transparente.

Notas para la tablet mural (recomendaciones):
- Coloca la tablet en orientación vertical y fija la pantalla para que el navegador abra `index.html` en modo kiosco.
- La UI está adaptada para una tablet de pared: botones grandes, colores contrastados y fondo oscuro para mejor visibilidad.
- Si quieres, puedo generar un `kiosk` README con pasos para configurar una tablet Android o un iPad en modo quiosco.

Notas sobre las aleyas: por respeto y exactitud, te recomiendo confirmar las referencias (Sura:versículo) que quieres mostrar; puedo incorporarlas tal cual una vez me digas.

Aleyas sugeridas incluidas (puedo cambiarlas si quieres):
- Sura 2:261 — Parábla de la caridad (ejemplo de la semilla que produce siete espigas).
- Sura 2:274 — Los que gastan día y noche, en secreto y en público.
- Sura 3:92  — No alcanzaréis la piedad hasta que deis de lo que amáis.
- Sura 9:60  — Destinatarios del zakat (pobres, necesitados, etc.).
- Sura 57:18 — Recompensa de los caritativos.

Pasarela de pago (pendiente):
- He añadido un archivo con un ejemplo de integración con Stripe: `payments/stripe_example.md`.
- El flujo está preparado en `script.js` donde la función `startPayment(amount)` actúa como placeholder. Si confirmas Stripe o PayPal, puedo generar el servidor de ejemplo y conectar el frontend.
 - He añadido un archivo con un ejemplo de integración con Stripe: `payments/stripe_example.md`.
 - El flujo está preparado en `script.js` donde la función `startPayment(amount)` actúa ahora llamando a `/create-checkout-session`.

Integración Stripe (ejemplo):
 - He añadido `payments/server.js`, un servidor de ejemplo con Express que crea sesiones de Stripe Checkout.

Prueba local rápida:
```bash
# 1) Inicializa y instala dependencias (en la raíz del proyecto):
npm init -y
npm install express stripe body-parser cors

# 2) Exporta tu clave secreta de Stripe (PowerShell):
$env:STRIPE_SECRET_KEY="sk_test_TU_CLAVE"

# 3) Inicia el servidor de ejemplo:
node payments/server.js

# 4) Sirve el frontend y abre en la tablet:
python -m http.server 8000
open http://localhost:8000
```

Notas:
 - El endpoint es `/create-checkout-session` y devuelve una URL de Stripe Checkout a la que el frontend redirige.
 - Configura `SUCCESS_URL` y `CANCEL_URL` con URLs públicas si pruebas en producción.
 - El servidor es un ejemplo educativo; en producción añade verificación, HTTPS y registro adecuado.

Si quieres, hago commit de estos archivos o creo una versión con carga de imagen embebida (data URI).
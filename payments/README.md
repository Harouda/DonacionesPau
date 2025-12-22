# Payments server — configuración y pruebas (Stripe)

Este servidor de ejemplo (`payments/server.js`) puede funcionar en dos modos:

- **Simulación**: si no defines `STRIPE_SECRET_KEY`, el servidor devolverá respuestas simuladas para facilitar pruebas locales.
- **Real (Stripe)**: si defines `STRIPE_SECRET_KEY` con tu clave secreta Stripe, el servidor usará la API de Stripe para crear Checkout Sessions y PaymentIntents.

Rutas principales

- `POST /create-checkout-session`  
  Cuerpo JSON: `{ "amount": 10 }` (importe en euros).  
  Respuesta (simulada): `{ "simulated": true, "message": "..." }`  
  Respuesta (real): `{ "url": "https://checkout.stripe.com/...." }`

- `POST /create-payment-intent`  
  Cuerpo JSON: `{ "amount": 10 }` (importe en euros).  
  Respuesta (simulada): `{ "client_secret": "simulated_client_secret_12345" }`  
  Respuesta (real): `{ "client_secret": "pi_..._secret_..." }`

- `POST /webhook`  
  Placeholder para recibir eventos de Stripe; en producción debes validar la firma del webhook.

Instalación y ejecución local

1. Instala dependencias:

```bash
cd payments
npm install
```

2. Ejecuta el servidor en modo simulado (por defecto):

```bash
node server.js
# Escuchará en el puerto 4242 por defecto
```

3. Prueba la ruta desde otra terminal (ejemplo con curl):

```bash
curl -X POST http://localhost:4242/create-checkout-session -H "Content-Type: application/json" -d '{"amount":10}'
```

Activar modo real con Stripe

1. Obtén tu `STRIPE_SECRET_KEY` desde el Dashboard de Stripe (modo test para pruebas).
2. Exporta la variable de entorno y reinicia el servidor:

Windows (PowerShell):
```powershell
$env:STRIPE_SECRET_KEY = "sk_test_..."
node server.js
```

Linux/macOS:
```bash
export STRIPE_SECRET_KEY=sk_test_...
node server.js
```

3. Con llave real, `POST /create-checkout-session` devolverá un `url` de Stripe Checkout. El frontend redirigirá a esa URL.

Webhooks y pruebas con Stripe CLI

Para probar webhooks en local usa la Stripe CLI y reenvía eventos:

```bash
# instala stripe CLI (si no lo tienes)
# luego, en otra terminal
stripe listen --forward-to http://localhost:4242/webhook
```

En producción debes validar la cabecera `Stripe-Signature` usando `STRIPE_WEBHOOK_SECRET`.

Integración con frontend

- El frontend ya llama a `POST /create-checkout-session` y mostrará el modal contactless mientras intenta la petición.
- En modo simulado el endpoint devuelve `{ simulated: true }` y el flujo se completará localmente.
- En modo real el servidor devolverá `url` y el frontend redirigirá al Checkout de Stripe.

Notas de seguridad

- Nunca pongas tu `STRIPE_SECRET_KEY` en el cliente.
- Usa HTTPS en producción.
- Para pagos online revisa la documentación de Stripe y PCI.

Si quieres, puedo añadir instrucciones para desplegar en Heroku/Render/Vercel y cómo configurar `SUCCESS_URL`/`CANCEL_URL` desde el dashboard de Stripe.
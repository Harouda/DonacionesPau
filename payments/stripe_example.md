Integración de pasarela — ejemplo (Stripe)

Este archivo explica cómo añadir una pasarela de pago (ejemplo con Stripe) y deja la integración pendiente para que la completes con tus credenciales.

1) Resumen
- Frontend: se envía la cantidad al backend (`/create-payment-intent`).
- Backend: crea un `PaymentIntent` y devuelve el `client_secret` al frontend.
- Frontend: usa `stripe.js` para completar el pago o redirigir a Checkout.

2) Ejemplo rápido (Node.js + Express)

```js
// payments/server.js (ejemplo)
// npm install express stripe body-parser
const express = require('express');
const Stripe = require('stripe');
const bodyParser = require('body-parser');
const app = express();
app.use(bodyParser.json());

// PENDIENTE: reemplaza con tu clave secreta de Stripe en entorno
const stripe = Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_TU_CLAVE_AQUI');

app.post('/create-payment-intent', async (req, res) => {
  const { amount } = req.body; // amount en euros
  if(!amount || amount <=0) return res.status(400).json({error:'Invalid amount'});
  try{
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // pasar a céntimos
      currency: 'eur',
      // optionally metadata like mosque name
      metadata: {organisation: 'Centre Cultural Islàmic - La Pau'}
    });
    res.json({clientSecret: paymentIntent.client_secret});
  }catch(e){
    console.error(e);
    res.status(500).json({error:'payment error'});
  }
});

app.listen(4242, ()=> console.log('Payment server running on http://localhost:4242'));
```

3) Frontend
- Llamar a `/create-payment-intent` con la `amount` seleccionada.
- Usar `clientSecret` con `stripe.confirmCardPayment(clientSecret, {...})` o redirigir a `Stripe Checkout`.

4) Notas y próximos pasos (pendiente)
- Añadir HTTPS y configurar claves en variables de entorno.
- Implementar webhooks para confirmar pagos y registrar donaciones en base de datos.
- Alternativa: integrar PayPal Checkout si preferís no usar Stripe.

Si queréis, puedo generar el `server.js` real y actualizar el frontend para llamar al endpoint y usar `stripe.js` — dime si queréis Stripe o PayPal como preferencia.
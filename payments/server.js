// Example Stripe Checkout server (Node.js + Express)
// Usage:
// 1) npm init -y
// 2) npm install express stripe body-parser cors
// 3) Set env STRIPE_SECRET_KEY to your secret key
// 4) node payments/server.js

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();

app.use(bodyParser.json());
app.use(cors());

const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || null;
let stripe = null;
if(STRIPE_KEY){
  try{
    stripe = require('stripe')(STRIPE_KEY);
    console.log('Stripe mode: REAL (secret key present)');
  }catch(err){
    console.warn('Stripe library not available or invalid key, falling back to simulated mode', err);
    stripe = null;
  }
} else {
  console.log('Stripe mode: SIMULATION (no secret key)');
}

// Create Checkout Session (real if stripe configured, otherwise simulated)
app.post('/create-checkout-session', async (req, res) => {
  const { amount } = req.body || {};
  if(!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  if(stripe){
    try{
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        line_items: [{ price_data: { currency: 'eur', product_data: { name: 'Donación — Centre Cultural La Pau' }, unit_amount: Math.round(amount*100) }, quantity: 1 }],
        success_url: req.headers.origin + '/?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: req.headers.origin + '/'
      });
      return res.json({ url: session.url });
    }catch(err){
      console.error('Stripe error', err);
      return res.status(500).json({ error: 'Stripe error' });
    }
  }

  // Simulation mode: return simulated flag
  return res.json({ simulated: true, message: 'Simulated checkout session (no Stripe key configured)' });
});

// Create PaymentIntent (for Payment Element flow) - simulated if no key
app.post('/create-payment-intent', async (req, res) => {
  const { amount } = req.body || {};
  if(!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  if(stripe){
    try{
      const pi = await stripe.paymentIntents.create({ amount: Math.round(amount*100), currency: 'eur' });
      return res.json({ client_secret: pi.client_secret });
    }catch(err){
      console.error('Stripe PI error', err);
      return res.status(500).json({ error: 'Stripe error' });
    }
  }

  // Simulation mode: return fake client_secret
  return res.json({ client_secret: 'simulated_client_secret_12345' });
});

// Webhook endpoint placeholder
app.post('/webhook', bodyParser.raw({type: 'application/json'}), (req, res) => {
  // In real deployment validate stripe signature using STRIPE_WEBHOOK_SECRET
  console.log('Received webhook (raw body length):', req.body && req.body.length);
  res.status(200).send('ok');
});

const port = process.env.PORT || 4242;
app.listen(port, () => console.log(`Payment server listening on http://localhost:${port}`));

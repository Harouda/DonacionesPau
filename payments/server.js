// Example Stripe Checkout server (Node.js + Express)
// Usage:
// 1) npm init -y
// 2) npm install express stripe body-parser cors
// 3) Set env STRIPE_SECRET_KEY to your secret key
// 4) node payments/server.js

const express = require('express');
const Stripe = require('stripe');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(bodyParser.json());
app.use(cors());

const stripe = Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_YOUR_SECRET_KEY');

// Create a Checkout Session and return the URL to redirect the payer to
app.post('/create-checkout-session', async (req, res) => {
  try{
    const { amount } = req.body; // amount in euros
    if(!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: { name: 'Donación — Centre Cultural La Pau' },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        }
      ],
      mode: 'payment',
      success_url: process.env.SUCCESS_URL || 'http://localhost:8000/success.html',
      cancel_url: process.env.CANCEL_URL || 'http://localhost:8000',
    });

    res.json({ url: session.url });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

const port = process.env.PORT || 4242;
app.listen(port, () => console.log(`Stripe example server listening on http://localhost:${port}`));

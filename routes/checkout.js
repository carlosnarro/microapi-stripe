const express = require('express');
const stripe = require('../lib/stripe');
const supabase = require('../lib/supabase');

const router = express.Router();

// Crear sesión de checkout
router.post('/create-checkout-session', async (req, res) => {
  try {
    const { priceId, userId, planType } = req.body;

    console.log('Creating checkout session:', { priceId, userId, planType });

    if (!priceId || !userId) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'priceId and userId are required'
      });
    }

    // Verificar que el usuario existe
    const { data: user, error: userError } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('id', userId)
      .single();

    if (userError || !user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'Invalid user ID'
      });
    }

    // Crear sesión de Stripe
    const session = await stripe.checkout.sessions.create({
      customer_email: user.email,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.CORS_ORIGIN || 'https://subscriptor.agenciadevoz.com'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CORS_ORIGIN || 'https://subscriptor.agenciadevoz.com'}/pricing`,
      metadata: {
        userId: userId,
        planType: planType || 'unknown'
      },
      subscription_data: {
        metadata: {
          userId: userId,
          planType: planType || 'unknown'
        }
      }
    });

    console.log('Checkout session created:', session.id);

    res.json({
      sessionId: session.id,
      url: session.url
    });

  } catch (error) {
    console.error('Checkout session error:', error);
    res.status(500).json({
      error: 'Failed to create checkout session',
      message: error.message
    });
  }
});

// Crear sesión de portal del cliente
router.post('/create-portal-session', async (req, res) => {
  try {
    const { customerId } = req.body;

    if (!customerId) {
      return res.status(400).json({
        error: 'Missing customerId',
        message: 'customerId is required'
      });
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.CORS_ORIGIN || 'https://subscriptor.agenciadevoz.com'}/account`,
    });

    res.json({
      url: portalSession.url
    });

  } catch (error) {
    console.error('Portal session error:', error);
    res.status(500).json({
      error: 'Failed to create portal session',
      message: error.message
    });
  }
});

module.exports = router;
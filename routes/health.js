const express = require('express');
const stripe = require('../lib/stripe');
const supabase = require('../lib/supabase');

const router = express.Router();

// Health check básico
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// Verificación completa de configuración
router.get('/config', async (req, res) => {
  try {
    const config = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      checks: {
        stripe: {
          configured: !!process.env.STRIPE_SECRET_KEY,
          webhook_configured: !!process.env.STRIPE_WEBHOOK_SECRET,
          publishable_key: !!process.env.STRIPE_PUBLISHABLE_KEY
        },
        supabase: {
          url_configured: !!process.env.SUPABASE_URL,
          service_key_configured: !!process.env.SUPABASE_SERVICE_ROLE_KEY
        }
      }
    };

    // Test Stripe connection
    try {
      const account = await stripe.accounts.retrieve();
      config.checks.stripe.connection = {
        success: true,
        account_id: account.id,
        country: account.country,
        charges_enabled: account.charges_enabled
      };
    } catch (error) {
      config.checks.stripe.connection = {
        success: false,
        error: error.message
      };
    }

    // Test Supabase connection
    try {
      const { data, error } = await supabase
        .from('user_subscriptions')
        .select('count')
        .limit(1);
      
      config.checks.supabase.connection = {
        success: !error,
        error: error?.message || null
      };
    } catch (error) {
      config.checks.supabase.connection = {
        success: false,
        error: error.message
      };
    }

    res.json(config);
  } catch (error) {
    console.error('Config check error:', error);
    res.status(500).json({
      error: 'Configuration check failed',
      message: error.message
    });
  }
});

module.exports = router;
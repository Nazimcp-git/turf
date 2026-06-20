const express = require('express');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');
const Razorpay = require('razorpay');

const app = express();

// Enable Cross-Origin Resource Sharing (CORS) for external frontend clients
app.use(cors());
app.use(express.json());

// Load Razorpay credentials from environment variables
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_YOUR_KEY_HERE';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'YOUR_SECRET_HERE';

// Initialize the Razorpay SDK
const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET
});

console.log('[Server] 💳 Razorpay initialized with Key ID:', RAZORPAY_KEY_ID);

// ─────────────────────────────────────────────────────────────────────────────
// 1. SECURE PAYMENT BACKEND API ENDPOINTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Endpoint: POST /api/payment/create-order
 * Description: Creates a secure Razorpay Order with automated Route split logic.
 * Expects body: { bookingNo, amount, platformFee, ownerAdvance, ownerAccountId }
 */
app.post('/api/payment/create-order', async (req, res) => {
  try {
    const { bookingNo, amount, platformFee, ownerAdvance, ownerAccountId } = req.body;

    console.log(`[Payment] 🔄 Creating split order for booking: ${bookingNo}`);
    console.log(`[Payment] 💵 Total checkout due: ₹${amount / 100}`);
    console.log(`[Payment] 🏷️ Admin platform fee (retained): ₹${platformFee / 100}`);
    console.log(`[Payment] 🌾 Owner advance (routed to ${ownerAccountId}): ₹${ownerAdvance / 100}`);

    // If using the simulated sandbox placeholder, or no account ID is configured,
    // we block live checkout to prevent failures.
    if (!ownerAccountId || ownerAccountId === 'acc_mock_owner_id' || ownerAccountId === 'acc_xxxxxx') {
      if (RAZORPAY_KEY_ID.startsWith('rzp_live')) {
        return res.status(400).json({
          error: 'Turf Owner has not configured their Razorpay Linked Account ID. Payout cannot be split.'
        });
      }
    }

    // Prepare Razorpay Order Options with Transfers payload
    const options = {
      amount: amount, // Total checkout due (platformFee + ownerAdvance) in paise (INR)
      currency: 'INR',
      receipt: `receipt_${bookingNo}`,
      transfers: [
        {
          account: ownerAccountId,     // Payout destination: Turf Owner's Linked Account ID
          amount: ownerAdvance,        // 20% advance portion in paise (INR)
          currency: 'INR',
          notes: {
            booking_no: bookingNo,
            purpose: 'Automated 20% Turf Advance Split Payout'
          },
          linked_transfer: true,
          on_hold: false              // Set to true if you want to hold settlement until match completion
        }
      ]
      // NOTE: The remainder (total amount minus ownerAdvance, which is the flat platformFee)
      // automatically remains in the main Admin account.
    };

    const order = await razorpay.orders.create(options);
    console.log(`[Payment] ✅ Razorpay Order created successfully. ID: ${order.id}`);
    
    res.status(200).json({ orderId: order.id });
  } catch (error) {
    console.error('[Payment] ❌ Razorpay Order creation failed:', error);
    res.status(500).json({ error: error.message || 'Razorpay order creation failed' });
  }
});

/**
 * Endpoint: POST /api/payment/verify-signature
 * Description: Cryptographically verifies the payment signature returned by Razorpay checkout.
 * Expects body: { razorpay_payment_id, razorpay_order_id, razorpay_signature }
 */
app.post('/api/payment/verify-signature', (req, res) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    console.log(`[Payment] 🔍 Verifying payment signature for Order ID: ${razorpay_order_id}`);

    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      console.log('[Payment] ✅ Signature verified successfully! Booking confirmed.');
      res.status(200).json({ success: true, message: 'Payment verified successfully.' });
    } else {
      console.warn('[Payment] ⚠️ Signature verification mismatch!');
      res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }
  } catch (error) {
    console.error('[Payment] ❌ Signature verification error:', error);
    res.status(500).json({ error: error.message || 'Signature verification error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. FRONTEND ROUTING & STATIC ASSETS HANDLER
// ─────────────────────────────────────────────────────────────────────────────

// Serve frontend assets and pages
app.use('/js', express.static(path.join(__dirname, 'js')));
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/manifest.json', (req, res) => res.sendFile(path.join(__dirname, 'manifest.json')));
app.get('/sw.js', (req, res) => res.sendFile(path.join(__dirname, 'sw.js')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// Fallback all other client requests to index.html for frontend router compatibility (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start the server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`
============================================================
🏃 TurfMate server is up and running!
🔗 Web access: http://localhost:${PORT}
📁 Static Assets: served from workspace directory
🔑 Razorpay Keys: using environment variables
============================================================
  `);
});

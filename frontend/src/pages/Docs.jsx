import React from 'react';
import { Link } from 'react-router-dom';

const Docs = () => {
    const theme = { bg: '#f3f4f6', primary: '#1e293b', accent: '#3b82f6', white: '#ffffff' };
    const styles = {
        wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif' },
        sidebar: { width: '260px', backgroundColor: theme.primary, color: 'white', padding: '30px 20px' },
        navLink: { display: 'block', padding: '12px 15px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px', marginBottom: '8px' },
        navActive: { backgroundColor: '#334155', color: 'white', fontWeight: '600' },
        main: { flex: 1, padding: '40px', maxWidth: '1000px' },
        section: { backgroundColor: 'white', padding: '30px', borderRadius: '12px', marginBottom: '30px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
        codeBlock: { backgroundColor: '#f1f5f9', padding: '20px', borderRadius: '8px', overflowX: 'auto', fontFamily: 'monospace', fontSize: '14px', lineHeight: '1.5' }
    };

    return (
        <div style={styles.wrapper}>
            <div style={styles.sidebar}>
                <div style={{ fontSize: '22px', fontWeight: '800', marginBottom: '40px', letterSpacing: '1px' }}>GATEWAY</div>
                <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
                <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
                <Link to="/dashboard/webhooks" style={styles.navLink}>Webhooks</Link>
                <Link to="/dashboard/docs" style={{ ...styles.navLink, ...styles.navActive }}>Docs</Link>
            </div>

            <div style={styles.main} data-test-id="api-docs">
                <h1>Integration Guide</h1>

                <div style={styles.section} data-test-id="section-create-order">
                    <h3>1. Create Order</h3>
                    <p style={{ color: '#666' }}>First, create an order from your backend.</p>
                    <pre data-test-id="code-snippet-create-order" style={styles.codeBlock}>
                        {`curl -X POST http://localhost:8000/api/v1/orders \\
  -H "X-Api-Key: key_test_abc123" \\
  -H "X-Api-Secret: secret_test_xyz789" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 50000,
    "currency": "INR",
    "receipt": "receipt_123"
  }'`}
                    </pre>
                </div>

                <div style={styles.section} data-test-id="section-sdk-integration">
                    <h3>2. SDK Integration</h3>
                    <p style={{ color: '#666' }}>Include our Checkout SDK on your frontend payment page.</p>
                    <pre data-test-id="code-snippet-sdk" style={styles.codeBlock}>
                        {`<script src="http://localhost:3001/checkout.js"></script>
<script>
const checkout = new PaymentGateway({
  key: 'key_test_abc123',
  orderId: 'order_xyz', // ID from Step 1
  onSuccess: (response) => {
    console.log('Payment ID:', response.paymentId);
  },
  onFailure: (error) => {
    console.error('Payment Failed:', error);
  }
});
checkout.open();
</script>`}
                    </pre>
                </div>

                <div style={styles.section} data-test-id="section-webhook-verification">
                    <h3>3. Verify Webhook Signature</h3>
                    <p style={{ color: '#666' }}>Securely verify events sent to your webhook endpoint.</p>
                    <pre data-test-id="code-snippet-webhook" style={styles.codeBlock}>
                        {`const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
  
  return signature === expectedSignature;
}`}
                    </pre>
                </div>
            </div>
        </div>
    );
};

export default Docs;

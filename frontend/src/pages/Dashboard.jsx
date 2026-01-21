
// import React, { useEffect, useState } from 'react';
// import { Link } from 'react-router-dom';

// const Dashboard = () => {
//     const [stats, setStats] = useState({ count: 0, totalAmount: 0, successRate: 0 });

//     // FORM STATE for "Initiate New Payment"
//     const [amount, setAmount] = useState(500);
//     const [loading, setLoading] = useState(false);

//     // Merchant Credentials
//     const apiKey = "key_test_abc123";
//     const apiSecret = "secret_test_xyz789";

//     /**
//      * Fetch Stats with Authentication Headers
//      * This fixes the "blank stats" issue by sending required API credentials.
//      */
//     useEffect(() => {
//         const fetchStats = async () => {
//             try {
//                 const res = await fetch('http://localhost:8000/api/v1/payments', {
//                     headers: {
//                         'x-api-key': apiKey,
//                         'x-api-secret': apiSecret
//                     }
//                 });

//                 const transactions = await res.json();

//                 // Ensure transactions is an array before processing
//                 if (Array.isArray(transactions)) {
//                     const totalCount = transactions.length;
//                     const successfulTx = transactions.filter(t => t.status === 'success');
//                     const totalVol = successfulTx.reduce((sum, t) => sum + parseInt(t.amount), 0);
//                     const rate = totalCount > 0 ? ((successfulTx.length / totalCount) * 100).toFixed(0) : 0;

//                     setStats({
//                         count: totalCount,
//                         totalAmount: totalVol,
//                         successRate: rate
//                     });
//                 }
//             } catch (err) {
//                 console.error("Dashboard Stats Fetch Error:", err);
//             }
//         };
//         fetchStats();
//     }, [apiKey, apiSecret]);

//     /**
//      * Initiate New Payment
//      * Creates an order on the backend and redirects the user to the checkout page on port 3001.
//      */
//     const handleProceedToPay = async (e) => {
//         e.preventDefault();
//         setLoading(true);

//         try {
//             const res = await fetch('http://localhost:8000/api/v1/orders', {
//                 method: 'POST',
//                 headers: {
//                     'Content-Type': 'application/json',
//                     'x-api-key': apiKey,
//                     'x-api-secret': apiSecret
//                 },
//                 body: JSON.stringify({
//                     amount: amount,
//                     currency: "INR"
//                 })
//             });

//             const data = await res.json();

//             if (res.ok) {
//                 // Redirect to Hosted Checkout Page
//                 window.location.href = `http://localhost:3001?order_id=${data.id}`;
//             } else {
//                 alert("Error creating order: " + (data.error?.description || "Unknown error"));
//                 setLoading(false);
//             }
//         } catch (err) {
//             alert("Server error connecting to API");
//             setLoading(false);
//         }
//     };

//     // --- STYLES ---
//     const theme = { bg: '#f3f4f6', primary: '#1e293b', accent: '#3b82f6', white: '#ffffff', text: '#1f2937' };

//     const styles = {
//         wrapper: { display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", backgroundColor: theme.bg },
//         sidebar: { width: '250px', backgroundColor: theme.primary, color: theme.white, display: 'flex', flexDirection: 'column', padding: '20px' },
//         brand: { fontSize: '24px', fontWeight: 'bold', marginBottom: '40px', letterSpacing: '1px' },
//         navLink: { display: 'block', padding: '12px 15px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px', marginBottom: '5px' },
//         navLinkActive: { backgroundColor: '#334155', color: theme.white, fontWeight: 'bold' },
//         main: { flex: 1, padding: '40px' },
//         header: { marginBottom: '30px' },
//         title: { fontSize: '32px', fontWeight: '800', color: theme.text },

//         // Cards
//         grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '25px', marginBottom: '40px' },
//         card: { backgroundColor: theme.white, padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' },
//         cardLabel: { fontSize: '14px', color: '#6b7280', textTransform: 'uppercase', fontWeight: '600' },
//         cardValue: { fontSize: '36px', fontWeight: 'bold', color: theme.primary, marginTop: '10px' },

//         // Generator Box
//         generatorBox: { backgroundColor: theme.white, padding: '30px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', marginBottom: '40px', borderLeft: `5px solid ${theme.accent}` },
//         inputGroup: { display: 'flex', gap: '10px', marginTop: '15px' },
//         input: { padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '16px', flex: 1 },
//         button: { padding: '12px 24px', backgroundColor: theme.accent, color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', minWidth: '150px' }
//     };

//     return (
//         <div style={styles.wrapper}>
//             {/* Sidebar Navigation */}
//             <div style={styles.sidebar}>
//                 <div style={styles.brand}>PAYMENT<span style={{ color: theme.accent }}>GATEWAY</span></div>
//                 <Link to="/dashboard" style={{ ...styles.navLink, ...styles.navLinkActive }}>Dashboard</Link>
//                 <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
//             </div>

//             {/* Main Content Area */}
//             <div style={styles.main} data-test-id="dashboard">
//                 <div style={styles.header}>
//                     <h1 style={styles.title}>Dashboard Overview</h1>
//                 </div>

//                 {/* Stats Grid */}
//                 <div data-test-id="stats-container" style={styles.grid}>
//                     <div style={styles.card}>
//                         <div style={styles.cardLabel}>Total Transactions</div>
//                         <div data-test-id="total-transactions" style={styles.cardValue}>{stats.count}</div>
//                     </div>
//                     <div style={styles.card}>
//                         <div style={styles.cardLabel}>Total Volume</div>
//                         <div data-test-id="total-amount" style={{ ...styles.cardValue, color: '#10b981' }}>₹{stats.totalAmount.toLocaleString()}</div>
//                     </div>
//                     <div style={styles.card}>
//                         <div style={styles.cardLabel}>Success Rate</div>
//                         <div data-test-id="success-rate" style={{ ...styles.cardValue, color: '#3b82f6' }}>{stats.successRate}%</div>
//                     </div>
//                 </div>

//                 {/* Action: Initiate New Payment */}
//                 <div style={styles.generatorBox}>
//                     <h3 style={{ margin: 0, color: theme.primary }}>⚡ Initiate New Payment</h3>
//                     <p style={{ color: '#6b7280', fontSize: '14px' }}>Create an order and proceed directly to the secure checkout page.</p>

//                     <form onSubmit={handleProceedToPay} style={styles.inputGroup}>
//                         <input
//                             type="number"
//                             value={amount}
//                             onChange={(e) => setAmount(e.target.value)}
//                             style={styles.input}
//                             placeholder="Enter Amount (e.g. 500)"
//                             min="100"
//                             required
//                         />
//                         <button type="submit" style={styles.button} disabled={loading}>
//                             {loading ? "Redirecting..." : "Proceed to Pay →"}
//                         </button>
//                     </form>
//                 </div>

//                 {/* Credentials Display */}
//                 <div data-test-id="api-credentials" style={{ ...styles.card, background: '#1e293b', color: 'white' }}>
//                     <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>Developer API Keys</h3>
//                     <div style={{ fontFamily: 'monospace', fontSize: '14px', opacity: 0.8 }}>
//                         Key: <span data-test-id="api-key">{apiKey}</span>
//                         <br />
//                         Secret: <span data-test-id="api-secret">{apiSecret}</span>
//                     </div>
//                 </div>

//                 <div style={styles.sidebar}>
//                     <div style={styles.brand}>PAYMENT<span style={{ color: '#3b82f6' }}>GATEWAY</span></div>
//                     <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
//                     <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
//                     <Link to="/dashboard/webhooks" style={styles.navLink}>Webhooks</Link> {/* ADD THIS LINE */}
//                 </div>

//             </div>
//         </div>

//     );
// };

// export default Dashboard;



import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState({ count: 0, totalAmount: 0, successRate: 0 });
  const [amount, setAmount] = useState(500);
  const [loading, setLoading] = useState(false);

  const apiKey = "key_test_abc123";
  const apiSecret = "secret_test_xyz789";

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/v1/payments', {
          headers: { 'x-api-key': apiKey, 'x-api-secret': apiSecret }
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          const success = data.filter(t => t.status === 'success');
          const totalVol = success.reduce((sum, t) => sum + parseInt(t.amount), 0);
          const rate = data.length > 0 ? ((success.length / data.length) * 100).toFixed(0) : 0;
          setStats({ count: data.length, totalAmount: totalVol, successRate: rate });
        }
      } catch (err) { console.error(err); }
    };
    fetchStats();
  }, []);

  const handleProceedToPay = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch('http://localhost:8000/api/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'x-api-secret': apiSecret },
      body: JSON.stringify({ amount, currency: "INR" })
    });
    const data = await res.json();
    if (res.ok) window.location.href = `http://localhost:3001/index.html?order_id=${data.id}`;
    else { alert("Error"); setLoading(false); }
  };

  const theme = { bg: '#f3f4f6', primary: '#1e293b', accent: '#3b82f6', white: '#ffffff' };
  const styles = {
    wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif' },
    sidebar: { width: '260px', backgroundColor: theme.primary, color: 'white', padding: '30px 20px' },
    navLink: { display: 'block', padding: '12px 15px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px', marginBottom: '8px' },
    navActive: { backgroundColor: '#334155', color: 'white', fontWeight: '600' },
    main: { flex: 1, padding: '40px' },
    card: { backgroundColor: 'white', padding: '25px', borderRadius: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: '25px' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.sidebar}>
        <div style={{ fontSize: '22px', fontWeight: '800', marginBottom: '40px', letterSpacing: '1px' }}>GATEWAY</div>
        <Link to="/dashboard" style={{ ...styles.navLink, ...styles.navActive }}>Dashboard</Link>
        <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
        <Link to="/dashboard/webhooks" style={styles.navLink}>Webhooks</Link>
        <Link to="/dashboard/docs" style={styles.navLink}>Docs</Link>
      </div>

      <div style={styles.main}>
        <h1>Dashboard Overview</h1>
        <div style={styles.grid}>
          <div style={styles.card}><h5>Total Payments</h5><h2>{stats.count}</h2></div>
          <div style={styles.card}><h5>Net Volume</h5><h2 style={{ color: '#10b981' }}>₹{stats.totalAmount.toLocaleString()}</h2></div>
          <div style={styles.card}><h5>Success Rate</h5><h2 style={{ color: theme.accent }}>{stats.successRate}%</h2></div>
        </div>

        <div style={styles.card}>
          <h3>⚡ Quick Checkout Generator</h3>
          <form onSubmit={handleProceedToPay} style={{ display: 'flex', gap: '15px', marginTop: '20px' }}>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd', flex: 1 }} />
            <button type="submit" style={{ padding: '12px 25px', background: theme.accent, color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }} disabled={loading}>
              {loading ? "Redirecting..." : "Proceed to Pay →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
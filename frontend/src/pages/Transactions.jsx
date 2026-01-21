// import React, { useEffect, useState } from 'react';
// import { Link } from 'react-router-dom';

// function Transactions() {
//     const [transactions, setTransactions] = useState([]);
//     const [loading, setLoading] = useState(true);

//     // Merchant Credentials
//     const apiKey = "key_test_abc123";
//     const apiSecret = "secret_test_xyz789";

//     // Fetch Transactions with Auth Headers
//     const fetchTransactions = async () => {
//         try {
//             const res = await fetch('http://localhost:8000/api/v1/payments', {
//                 headers: {
//                     'x-api-key': apiKey,
//                     'x-api-secret': apiSecret
//                 }
//             });
//             const data = await res.json();
//             setTransactions(data);
//             setLoading(false);
//         } catch (err) {
//             console.error("Fetch Error:", err);
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchTransactions();
//     }, []);

//     // Function to handle Refund Initiation
//     const handleRefund = async (paymentId, amount) => {
//         const reason = prompt("Enter reason for refund:");
//         if (!reason) return;

//         try {
//             const res = await fetch(`http://localhost:8000/api/v1/payments/${paymentId}/refunds`, {
//                 method: 'POST',
//                 headers: {
//                     'Content-Type': 'application/json',
//                     'x-api-key': apiKey,
//                     'x-api-secret': apiSecret
//                 },
//                 body: JSON.stringify({ amount, reason })
//             });

//             if (res.ok) {
//                 alert("Refund initiated successfully!");
//                 fetchTransactions();
//             } else {
//                 const error = await res.json();
//                 alert(`Refund failed: ${error.error.description}`);
//             }
//         } catch (err) {
//             console.error("Refund Error:", err);
//         }
//     };

//     // --- THEME STYLES (MATCHING DASHBOARD) ---
//     const theme = { bg: '#f3f4f6', primary: '#1e293b', accent: '#3b82f6', white: '#ffffff', text: '#1f2937' };

//     const styles = {
//         wrapper: { display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", backgroundColor: theme.bg },
//         sidebar: { width: '250px', backgroundColor: theme.primary, color: theme.white, display: 'flex', flexDirection: 'column', padding: '20px' },
//         brand: { fontSize: '24px', fontWeight: 'bold', marginBottom: '40px', letterSpacing: '1px' },
//         navLink: { display: 'block', padding: '12px 15px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px', marginBottom: '5px', transition: '0.3s' },
//         navLinkActive: { backgroundColor: '#334155', color: theme.white, fontWeight: 'bold' },
//         main: { flex: 1, padding: '40px' },
//         header: { fontSize: '32px', fontWeight: '800', color: theme.text, marginBottom: '30px' },
//         tableContainer: { backgroundColor: theme.white, borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', overflow: 'hidden' },
//         table: { width: '100%', borderCollapse: 'collapse' },
//         th: { backgroundColor: '#f8fafc', padding: '16px', textAlign: 'left', fontWeight: '600', color: '#64748b', borderBottom: '1px solid #e2e8f0' },
//         td: { padding: '16px', borderBottom: '1px solid #e2e8f0', color: '#334155', fontSize: '14px' },
//         badge: (status) => ({
//             padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase',
//             backgroundColor: status === 'success' ? '#dcfce7' : status === 'failed' ? '#fee2e2' : '#ffedd5',
//             color: status === 'success' ? '#166534' : status === 'failed' ? '#991b1b' : '#9a3412'
//         }),
//         actionBtn: { padding: '6px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', cursor: 'pointer', background: 'white', fontSize: '12px', fontWeight: '600' }
//     };

//     return (
//         <div style={styles.wrapper}>
//             <div style={styles.sidebar}>
//                 <div style={styles.brand}>PAYMENT<span style={{ color: theme.accent }}>GATEWAY</span></div>
//                 <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
//                 <Link to="/dashboard/transactions" style={{ ...styles.navLink, ...styles.navLinkActive }}>Transactions</Link>
//             </div>

//             <div style={styles.main} data-test-id="transactions-page">
//                 <h1 style={styles.header}>Transactions</h1>

//                 <div style={styles.tableContainer}>
//                     <table style={styles.table} data-test-id="transactions-table">
//                         <thead>
//                             <tr>
//                                 <th style={styles.th}>ID</th>
//                                 <th style={styles.th}>Order ID</th>
//                                 <th style={styles.th}>Amount</th>
//                                 <th style={styles.th}>Method</th>
//                                 <th style={styles.th}>Status</th>
//                                 <th style={styles.th}>Date</th>
//                                 <th style={styles.th}>Actions</th>
//                             </tr>
//                         </thead>
//                         <tbody>
//                             {!loading && Array.isArray(transactions) && transactions.length > 0 ? (
//                                 transactions.map((tx) => (
//                                     <tr key={tx.id} style={{ transition: '0.2s' }} data-test-id="transaction-row">
//                                         <td style={{ ...styles.td, fontFamily: 'monospace' }}>{tx.id}</td>
//                                         <td style={styles.td}>{tx.order_id}</td>
//                                         <td style={{ ...styles.td, fontWeight: 'bold' }}>₹{tx.amount}</td>
//                                         <td style={styles.td}>{tx.method?.toUpperCase() || 'N/A'}</td>
//                                         <td style={styles.td}>
//                                             <span style={styles.badge(tx.status)} data-test-id="transaction-status">
//                                                 {tx.status}
//                                             </span>
//                                         </td>
//                                         <td style={styles.td}>{new Date(tx.created_at).toLocaleString()}</td>
//                                         <td style={styles.td}>
//                                             {tx.status === 'success' && (
//                                                 <button
//                                                     style={styles.actionBtn}
//                                                     onClick={() => handleRefund(tx.id, tx.amount)}
//                                                     data-test-id="refund-button"
//                                                 >
//                                                     Refund
//                                                 </button>
//                                             )}
//                                         </td>
//                                     </tr>
//                                 ))
//                             ) : (
//                                 <tr>
//                                     <td colSpan="7" style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
//                                         {loading ? "Loading transactions..." : "No transactions found."}
//                                     </td>
//                                 </tr>
//                             )}
//                         </tbody>
//                     </table>
//                     <div style={styles.sidebar}>
//                         <div style={styles.brand}>PAYMENT<span style={{ color: '#3b82f6' }}>GATEWAY</span></div>
//                         <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
//                         <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
//                         <Link to="/dashboard/webhooks" style={styles.navLink}>Webhooks</Link> {/* ADD THIS LINE */}
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// }

// export default Transactions;

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function Transactions() {
    const [transactions, setTransactions] = useState([]);
    const apiKey = "key_test_abc123";
    const apiSecret = "secret_test_xyz789";

    const fetchTx = async () => {
        const res = await fetch(`http://localhost:8000/api/v1/payments?_=${Date.now()}`, {
            headers: { 'x-api-key': apiKey, 'x-api-secret': apiSecret }
        });
        const data = await res.json();
        if (Array.isArray(data)) setTransactions(data);
    };

    useEffect(() => { fetchTx(); }, []);

    const handleRefund = async (id, amt) => {
        const reason = prompt("Enter reason:");
        if (!reason) return;

        // 1. Immediate Pending State
        setTransactions(prev => prev.map(t => t.id === id ? { ...t, status: 'pending' } : t));

        try {
            const res = await fetch(`http://localhost:8000/api/v1/payments/${id}/refunds`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'x-api-secret': apiSecret },
                body: JSON.stringify({ amount: amt, reason })
            });

            if (res.ok) {
                // 2. Wait 2s then Success Alert & Refunded State
                setTimeout(() => {
                    alert("Success");
                    setTransactions(prev => prev.map(t => t.id === id ? { ...t, status: 'refunded' } : t));
                    fetchTx();
                }, 2000);
            } else {
                // Revert to Success (or previous state) if failed
                const err = await res.json();
                alert(`Failed: ${err.error?.description || "Unknown Error"}`);
                fetchTx(); // Re-fetch to restore true state
            }
        } catch (e) {
            console.error(e);
            alert("Network Error");
            fetchTx();
        }
    };

    const theme = { primary: '#1e293b', accent: '#3b82f6' };
    const styles = {
        wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: '#f3f4f6', fontFamily: 'Inter, sans-serif' },
        sidebar: { width: '260px', backgroundColor: theme.primary, color: 'white', padding: '30px 20px' },
        navLink: { display: 'block', padding: '12px 15px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px', marginBottom: '8px' },
        navActive: { backgroundColor: '#334155', color: 'white', fontWeight: '600' },
        main: { flex: 1, padding: '40px' },
        table: { width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', borderRadius: '12px', overflow: 'hidden' },
        td: { padding: '15px', borderBottom: '1px solid #eee' },
        badge: (s) => ({
            padding: '5px 12px', borderRadius: '15px', fontSize: '12px', fontWeight: 'bold',
            background: s === 'success' ? '#dcfce7' : s === 'failed' ? '#fee2e2' : '#ffedd5',
            color: s === 'success' ? '#166534' : s === 'failed' ? '#991b1b' : '#9a3412'
        })
    };

    return (
        <div style={styles.wrapper}>
            <div style={styles.sidebar}>
                <div style={{ fontSize: '22px', fontWeight: '800', marginBottom: '40px', letterSpacing: '1px' }}>GATEWAY</div>
                <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
                <Link to="/dashboard/transactions" style={{ ...styles.navLink, ...styles.navActive }}>Transactions</Link>
                <Link to="/dashboard/webhooks" style={styles.navLink}>Webhooks</Link>
            </div>
            <div style={styles.main}>
                <h1 style={{ marginBottom: '30px' }}>Transaction History</h1>
                <table style={styles.table}>
                    <thead style={{ background: '#f8fafc' }}>
                        <tr>
                            <th style={styles.td}>Payment ID</th>
                            <th style={styles.td}>Amount</th>
                            <th style={styles.td}>Status</th>
                            <th style={styles.td}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map(t => (
                            <tr key={t.id}>
                                <td style={styles.td}>{t.id}</td>
                                <td style={styles.td}>₹{t.amount}</td>
                                <td style={styles.td}><span style={styles.badge(t.status)}>{t.status}</span></td>
                                <td style={styles.td}>
                                    {t.status === 'success' && <button onClick={() => handleRefund(t.id, t.amount)} style={{ padding: '6px 12px', cursor: 'pointer', borderRadius: '6px', border: '1px solid #ddd' }}>Refund</button>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default Transactions;
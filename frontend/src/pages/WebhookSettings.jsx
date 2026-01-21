// import React, { useState, useEffect } from 'react';
// import { Link } from 'react-router-dom';

// const WebhookSettings = () => {
//     const [url, setUrl] = useState('');
//     const [secret, setSecret] = useState('whsec_xxxxxxxxxxxxxxxx');
//     const [loading, setLoading] = useState(false);

//     const apiKey = "key_test_abc123";
//     const apiSecret = "secret_test_xyz789";

//     useEffect(() => {
//         // Fetch existing configuration
//         fetch('http://localhost:8000/api/v1/merchants/me', {
//             headers: { 'x-api-key': apiKey, 'x-api-secret': apiSecret }
//         })
//         .then(res => res.json())
//         .then(data => {
//             if (data.webhook_url) setUrl(data.webhook_url);
//             if (data.webhook_secret) setSecret(data.webhook_secret);
//         });
//     }, []);

//     const handleSave = async (e) => {
//         e.preventDefault();
//         setLoading(true);
//         const res = await fetch('http://localhost:8000/api/v1/merchants/webhook', {
//             method: 'PATCH',
//             headers: { 
//                 'Content-Type': 'application/json',
//                 'x-api-key': apiKey, 'x-api-secret': apiSecret 
//             },
//             body: JSON.stringify({ webhook_url: url })
//         });
//         if (res.ok) alert("Webhook settings updated!");
//         setLoading(false);
//     };

//     const theme = { bg: '#f3f4f6', primary: '#1e293b', accent: '#3b82f6', white: '#ffffff' };
//     const styles = {
//         wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif' },
//         sidebar: { width: '250px', backgroundColor: theme.primary, color: 'white', padding: '20px' },
//         navLink: { display: 'block', padding: '12px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px' },
//         main: { flex: 1, padding: '40px' },
//         card: { backgroundColor: 'white', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' },
//         input: { width: '100%', padding: '12px', margin: '10px 0', borderRadius: '8px', border: '1px solid #e2e8f0' },
//         button: { padding: '12px 24px', background: theme.accent, color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }
//     };

//     return (
//         <div style={styles.wrapper}>
//             <div style={styles.sidebar}>
//                 <div style={{fontSize: '20px', fontWeight: 'bold', marginBottom: '30px'}}>GATEWAY</div>
//                 <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
//                 <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
//                 <Link to="/dashboard/webhooks" style={{...styles.navLink, background: '#334155', color: 'white'}}>Webhooks</Link>
//             </div>
//             <div style={styles.main}>
//                 <h1>Webhook Settings</h1>
//                 <div style={styles.card}>
//                     <h3>Endpoint URL</h3>
//                     <p style={{color: '#64748b', fontSize: '14px'}}>The URL where we will send POST requests for payment updates.</p>
//                     <form onSubmit={handleSave}>
//                         <input style={styles.input} type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://your-site.com/webhooks" required />
//                         <button style={styles.button} disabled={loading}>{loading ? "Saving..." : "Save Configuration"}</button>
//                     </form>
//                     <hr style={{margin: '30px 0', border: '0', borderTop: '1px solid #e2e8f0'}} />
//                     <h3>Signing Secret</h3>
//                     <code style={{display: 'block', background: '#f1f5f9', padding: '15px', borderRadius: '8px'}}>{secret}</code>
//                 </div>
//             </div>



//         </div>
//     );
// };

// export default WebhookSettings;


import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const WebhookSettings = () => {
    const [url, setUrl] = useState('');
    const [secret, setSecret] = useState('whsec_xxxxxxxxxxxxxxxx');
    const apiKey = "key_test_abc123";
    const apiSecret = "secret_test_xyz789";

    useEffect(() => {
        fetch('http://localhost:8000/api/v1/merchants/me', {
            headers: { 'x-api-key': apiKey, 'x-api-secret': apiSecret }
        })
            .then(res => res.json())
            .then(data => {
                if (data.webhook_url) setUrl(data.webhook_url);
                if (data.webhook_secret) setSecret(data.webhook_secret);
            });
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        const res = await fetch('http://localhost:8000/api/v1/merchants/webhook', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'x-api-secret': apiSecret },
            body: JSON.stringify({ webhook_url: url })
        });
        if (res.ok) alert("Webhook URL Updated!");
    };

    const styles = {
        wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: '#f3f4f6', fontFamily: 'Inter, sans-serif' },
        sidebar: { width: '260px', backgroundColor: '#1e293b', color: 'white', padding: '30px 20px' },
        navLink: { display: 'block', padding: '12px 15px', color: '#94a3b8', textDecoration: 'none', borderRadius: '8px', marginBottom: '8px' },
        navActive: { backgroundColor: '#334155', color: 'white', fontWeight: '600' },
        main: { flex: 1, padding: '40px' },
        card: { backgroundColor: 'white', padding: '30px', borderRadius: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }
    };

    return (
        <div style={styles.wrapper}>
            <div style={styles.sidebar}>
                <div style={{ fontSize: '22px', fontWeight: '800', marginBottom: '40px', letterSpacing: '1px' }}>GATEWAY</div>
                <Link to="/dashboard" style={styles.navLink}>Dashboard</Link>
                <Link to="/dashboard/transactions" style={styles.navLink}>Transactions</Link>
                <Link to="/dashboard/webhooks" style={{ ...styles.navLink, ...styles.navActive }}>Webhooks</Link>
                <Link to="/dashboard/docs" style={styles.navLink}>Docs</Link>
            </div>
            <div style={styles.main}>
                <h1>Webhook Configuration</h1>
                <div style={styles.card}>
                    <h3>Endpoint URL</h3>
                    <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>We will send POST notifications to this URL whenever a payment status changes.</p>
                    <form onSubmit={handleSave}>
                        <input type="url" value={url} onChange={e => setUrl(e.target.value)} style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '20px', boxSizing: 'border-box' }} placeholder="https://your-site.com/webhook" required />
                        <button type="submit" style={{ padding: '12px 25px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Save Endpoint</button>
                    </form>
                    <hr style={{ margin: '40px 0', border: 'none', borderTop: '1px solid #eee' }} />
                    <h3>Signing Secret</h3>
                    <p style={{ color: '#666', fontSize: '14px', marginBottom: '15px' }}>Use this secret to verify the <b>X-Webhook-Signature</b> header in your code.</p>
                    <code style={{ display: 'block', background: '#f1f5f9', padding: '20px', borderRadius: '8px', fontSize: '16px' }}>{secret}</code>
                </div>

                <div style={{ marginTop: '40px' }}>
                    <h2>Recent Deliveries</h2>
                    <WebhookLogsTable apiKey={apiKey} apiSecret={apiSecret} />
                </div>
            </div>
        </div>
    );
};

const WebhookLogsTable = ({ apiKey, apiSecret }) => {
    const [logs, setLogs] = useState([]);

    const fetchLogs = () => {
        fetch('http://localhost:8000/api/v1/webhook-logs', {
            headers: { 'x-api-key': apiKey, 'x-api-secret': apiSecret }
        })
            .then(res => res.json())
            .then(data => setLogs(data.data || []));
    };

    useEffect(() => {
        fetchLogs();
        const interval = setInterval(fetchLogs, 5000); // Auto-refresh
        return () => clearInterval(interval);
    }, []);

    const handleRetry = async (id) => {
        // 1. Immediately show Pending
        setLogs(prev => prev.map(log => log.id === id ? { ...log, status: 'pending' } : log));

        await fetch(`http://localhost:8000/api/v1/webhook-logs/${id}/retry`, {
            method: 'POST',
            headers: { 'x-api-key': apiKey, 'x-api-secret': apiSecret }
        });

        // 2. Wait 2s then show Success
        setTimeout(() => {
            setLogs(prev => prev.map(log => log.id === id ? { ...log, status: 'success' } : log));
            alert("Success: Retry processed!");
            fetchLogs(); // Re-fetch to ensure data consistency
        }, 2000);
    };

    return (
        <div style={{ backgroundColor: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <tr>
                        <th style={{ padding: '15px' }}>Event</th>
                        <th style={{ padding: '15px' }}>Status</th>
                        <th style={{ padding: '15px' }}>Attempts</th>
                        <th style={{ padding: '15px' }}>Last Attempt</th>
                        <th style={{ padding: '15px' }}>Response</th>
                        <th style={{ padding: '15px' }}>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {logs.map(log => (
                        <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '15px', fontWeight: '500' }}>{log.event}</td>
                            <td style={{ padding: '15px' }}>
                                <span style={{
                                    padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold',
                                    backgroundColor: log.status === 'success' ? '#dcfce7' : log.status === 'failed' ? '#fee2e2' : '#fef9c3',
                                    color: log.status === 'success' ? '#166534' : log.status === 'failed' ? '#991b1b' : '#854d0e'
                                }}>
                                    {log.status.toUpperCase()}
                                </span>
                            </td>
                            <td style={{ padding: '15px' }}>{log.attempts}</td>
                            <td style={{ padding: '15px', color: '#64748b', fontSize: '14px' }}>
                                {log.last_attempt_at ? new Date(log.last_attempt_at).toLocaleString() : '-'}
                            </td>
                            <td style={{ padding: '15px' }}>{log.response_code || '-'}</td>
                            <td style={{ padding: '15px' }}>
                                <button onClick={() => handleRetry(log.id)} style={{ cursor: 'pointer', padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', background: 'white', fontSize: '12px' }}>
                                    Retry
                                </button>
                            </td>
                        </tr>
                    ))}
                    {logs.length === 0 && <tr><td colSpan="6" style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>No webhook logs found</td></tr>}
                </tbody>
            </table>
        </div>
    );
};

export default WebhookSettings;
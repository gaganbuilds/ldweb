import { useEffect, useState } from 'react';
import { Loader2, Receipt } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { paymentService } from '../../services/paymentService';

export default function BillingHistoryPage() {
  const { user } = useAuth();
  const [data, setData] = useState({ transactions: [], invoices: [], refunds: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    paymentService.getBillingHistory(user?.id).then((res) => {
      setData(res);
      setLoading(false);
    });
  }, [user?.id]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Billing & Receipts</h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ld-muted)' }}>
          View your course purchases, membership payments, receipts, and refund statuses.
        </p>
      </div>

      {loading ? (
        <div className="ld-card" style={{ textAlign: 'center', padding: 36 }}>
          <Loader2 size={22} className="admin-spinner" />
        </div>
      ) : data.invoices.length === 0 && data.transactions.length === 0 ? (
        <div className="ld-card ld-empty-state">
          <Receipt size={30} color="#046848" />
          <h4>No billing records yet</h4>
          <p>Receipts and payment history for your course purchases and memberships will appear here.</p>
        </div>
      ) : (
        <>
          {data.invoices.length > 0 && (
            <section className="ld-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Receipts</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--ld-border)', textAlign: 'left' }}>
                      <th style={{ padding: '8px 10px' }}>Receipt #</th>
                      <th style={{ padding: '8px 10px' }}>Description</th>
                      <th style={{ padding: '8px 10px' }}>Amount</th>
                      <th style={{ padding: '8px 10px' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.invoices.map((inv) => (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #f1f5f3' }}>
                        <td style={{ padding: '10px' }}><code>{inv.receipt_number}</code></td>
                        <td style={{ padding: '10px' }}>{inv.description}</td>
                        <td style={{ padding: '10px', fontWeight: 700 }}>{inv.currency} {inv.total_amount}</td>
                        <td style={{ padding: '10px' }}>{new Date(inv.issued_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {data.transactions.length > 0 && (
            <section className="ld-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Transactions</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--ld-border)', textAlign: 'left' }}>
                      <th style={{ padding: '8px 10px' }}>Payment ID</th>
                      <th style={{ padding: '8px 10px' }}>Type</th>
                      <th style={{ padding: '8px 10px' }}>Amount</th>
                      <th style={{ padding: '8px 10px' }}>Status</th>
                      <th style={{ padding: '8px 10px' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.transactions.map((tx) => (
                      <tr key={tx.id} style={{ borderBottom: '1px solid #f1f5f3' }}>
                        <td style={{ padding: '10px' }}><code>{tx.razorpay_payment_id || tx.id.slice(0, 8)}</code></td>
                        <td style={{ padding: '10px' }}>{tx.membership_id ? 'Membership' : 'Course Purchase'}</td>
                        <td style={{ padding: '10px', fontWeight: 700 }}>{tx.currency} {tx.amount}</td>
                        <td style={{ padding: '10px', textTransform: 'capitalize' }}>{tx.status}</td>
                        <td style={{ padding: '10px' }}>{new Date(tx.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

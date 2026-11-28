'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { API_URL, TOKEN_DECIMALS, TOKEN_SYMBOL, EXPLORER } from '@/lib/config';
import { payOnChain } from '@/lib/wallet';
import { ethers } from 'ethers';

export default function CheckoutPage() {
  const params = useParams<{slug:string}>();
  const [link,setLink] = useState<any>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  useEffect(()=>{ fetch(`${API_URL}/payment-links/${params.slug}`).then(r=>{if(!r.ok) throw new Error('Payment link not found'); return r.json();}).then(setLink).catch(e=>setError(e.message)); },[params.slug]);
  async function pay() {
    setBusy(true); setError(''); setMessage('Approve the token in your wallet if requested, then confirm payment.');
    try {
      const ref = `sp-${params.slug}-${Date.now()}`;
      const result = await payOnChain(link.splitGroup.onChainGroupId, ethers.parseUnits(link.amount, TOKEN_DECIMALS), ref);
      const response = await fetch(`${API_URL}/transactions/record`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ paymentLinkSlug:params.slug, txHash:result.txHash, payerWallet:result.payer, amount:link.amount }) });
      if (!response.ok) throw new Error('Payment was confirmed on-chain, but the API could not record it. Keep your transaction hash: '+result.txHash);
      setMessage(`Payment confirmed. Transaction: ${result.txHash}`);
    } catch(e:any) { setError(e.shortMessage || e.message); setMessage(''); }
    finally { setBusy(false); }
  }
  if (!link && !error) return <main className="container">Loading payment link…</main>;
  return <main className="container" style={{maxWidth:560}}><section className="card stack"><p className="muted">SECURE QIE TESTNET CHECKOUT</p><h1>{link?.title || 'Checkout'}</h1><p className="muted">{link?.business?.name}</p><h1>{link?.amount} {TOKEN_SYMBOL}</h1><p className="muted">Split group #{link?.splitGroup?.onChainGroupId}</p><button className="btn" disabled={!link || busy} onClick={pay}>{busy?'Processing…':'Pay with wallet'}</button><small>You'll approve token spending and confirm the payment in MetaMask.</small>{message && <div className="notice success">{message} {message.includes('0x') && <a target="_blank" href={`${EXPLORER}/tx/${message.match(/0x[a-fA-F0-9]{64}/)?.[0]}`}>View on explorer ↗</a>}</div>}{error && <div className="notice error">{error}</div>}</section></main>;
}

'use client';
import { useState } from 'react';
import Link from 'next/link';
import { connectWallet, createOnChainSplit } from '@/lib/wallet';
import { TOKEN_SYMBOL, EXPLORER } from '@/lib/config';

export default function Home() {
  const [wallet, setWallet] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState('My first split');
  const [primary, setPrimary] = useState('');
  const [recipient1, setRecipient1] = useState('');
  const [recipient2, setRecipient2] = useState('');
  const [share1, setShare1] = useState('4000');
  const [share2, setShare2] = useState('3000');
  const [groupId, setGroupId] = useState('');

  async function onConnect() {
    setError(''); setStatus('');
    try { const w = await connectWallet(); setWallet(w.address); setStatus('Wallet connected to QIE Testnet.'); }
    catch (e: any) { setError(e.message); }
  }
  async function onCreate() {
    setError(''); setStatus('Confirm the transaction in MetaMask…');
    try {
      const result = await createOnChainSplit({ name, primary, type: 0, wallets: [recipient1, recipient2], values: [BigInt(share1), BigInt(share2)] });
      setStatus(`Split group transaction confirmed: ${result.txHash}`);
      setGroupId('Check the transaction receipt/event for the group ID. See README for ABI/event note.');
    } catch (e: any) { setError(e.shortMessage || e.message); setStatus(''); }
  }
  return <><header className="topbar"><div className="brand">Split<span style={{color:'#0765ff'}}>Payment</span></div><div className="row"><Link href="/checkout/demo" className="muted">Demo checkout</Link><button className="btn" onClick={onConnect}>{wallet ? wallet.slice(0,6)+'…'+wallet.slice(-4) : 'Connect wallet'}</button></div></header>
    <main className="container stack">
      <div><p className="muted">QIE TESTNET · {TOKEN_SYMBOL}</p><h1>Split payments, automatically.</h1><p className="muted">Create a reusable payment split and distribute one customer payment across multiple wallets.</p></div>
      <div className="grid">
        <section className="card stack"><h2>Create a percentage split</h2>
          <div className="field"><label>Split name</label><input value={name} onChange={e=>setName(e.target.value)} /></div>
          <div className="field"><label>Primary wallet (receives remainder)</label><input placeholder="0x…" value={primary} onChange={e=>setPrimary(e.target.value)} /></div>
          <div className="field"><label>Recipient A wallet · share in basis points</label><input placeholder="0x…" value={recipient1} onChange={e=>setRecipient1(e.target.value)} /><input style={{marginTop:8}} value={share1} onChange={e=>setShare1(e.target.value)} /></div>
          <div className="field"><label>Recipient B wallet · share in basis points</label><input placeholder="0x…" value={recipient2} onChange={e=>setRecipient2(e.target.value)} /><input style={{marginTop:8}} value={share2} onChange={e=>setShare2(e.target.value)} /></div>
          <small>4000 = 40%, 3000 = 30%. The primary wallet receives the remaining 30%. Total recipient shares must not exceed 10000.</small>
          <button className="btn" onClick={onCreate} disabled={!wallet}>Create split on QIE</button>
          {status && <div className="notice success">{status} {status.startsWith('Split group transaction') && <a target="_blank" href={`${EXPLORER}/tx/${status.split(': ').pop()}`}>View transaction ↗</a>}</div>}
          {error && <div className="notice error">{error}</div>}{groupId && <small>{groupId}</small>}
        </section>
        <section className="card stack"><h2>How it works</h2><p>1. Connect MetaMask to QIE Testnet.</p><p>2. Create a split group. Your wallet signs the transaction.</p><p>3. Create a payment link in the API after saving the on-chain group metadata.</p><p>4. Customer approves the token and calls `pay()`. The contract distributes the funds atomically.</p><div className="notice">Test token: mUSDC at <code>0xe289…7816</code>. This is a mock token with 18 decimals, not official QUSDC.</div><a href={`${EXPLORER}/address/0x2eA1a465993b28a8d38705972FF32408833d07eb`} target="_blank" className="muted">View deployed contract ↗</a></section>
      </div>
    </main></>;
}


'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ethers } from 'ethers';

import {
  connectWallet,
  createOnChainSplit,
} from '@/lib/wallet';

import {
  API_URL,
  TOKEN_ADDRESS,
  TOKEN_SYMBOL,
  EXPLORER,
} from '@/lib/config';

async function apiRequest(
  path: string,
  options?: RequestInit,
) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || 'Request failed',
    );
  }

  return data;
}

export default function Home() {
  const [wallet, setWallet] = useState('');
  const [businessId, setBusinessId] = useState('');

  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const [name, setName] = useState('My first split');
  const [primary, setPrimary] = useState('');
  const [recipient1, setRecipient1] = useState('');
  const [recipient2, setRecipient2] = useState('');

  const [share1, setShare1] = useState('4000');
  const [share2, setShare2] = useState('3000');

  const [savedGroupId, setSavedGroupId] = useState('');
  const [onChainGroupId, setOnChainGroupId] = useState('');
  const [splitTxHash, setSplitTxHash] = useState('');

  const [linkTitle, setLinkTitle] = useState(
    'Payment for services',
  );
  const [linkAmount, setLinkAmount] = useState('100');

  const [paymentUrl, setPaymentUrl] = useState('');
  const [creatingLink, setCreatingLink] = useState(false);

  async function onConnect() {
    setError('');
    setStatus('');

    try {
      const connected = await connectWallet();

      setWallet(connected.address);
      setStatus('Wallet connected. Loading business profile...');

      let business;

      try {
        business = await apiRequest(
          `/businesses/wallet/${connected.address}`,
        );
      } catch (e: any) {
        if (
          !e.message.toLowerCase().includes('not found')
        ) {
          throw e;
        }

        business = await apiRequest('/businesses', {
          method: 'POST',
          body: JSON.stringify({
            name: 'My Split Payment Business',
            ownerWallet: connected.address,
          }),
        });
      }

      setBusinessId(business.id);
      setStatus('Wallet connected and business profile ready.');
    } catch (e: any) {
      setError(e.message);
      setStatus('');
    }
  }

  async function onCreate() {
    setError('');
    setPaymentUrl('');
    setSavedGroupId('');

    if (!businessId) {
      setError('Connect your wallet first.');
      return;
    }

    const validAddress = (value: string) =>
      /^0x[a-fA-F0-9]{40}$/.test(value);

    if (
      !name.trim() ||
      !validAddress(primary) ||
      !validAddress(recipient1) ||
      !validAddress(recipient2)
    ) {
      setError('Enter valid wallet addresses.');
      return;
    }

    const a = Number(share1);
    const b = Number(share2);

    if (
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      a <= 0 ||
      b <= 0 ||
      a + b > 10000
    ) {
      setError('Recipient shares must be positive and total no more than 10000 basis points.');
      return;
    }

    setStatus('Confirm the transaction in MetaMask...');

    try {
      const result = await createOnChainSplit({
        name,
        primary,
        type: 0,
        wallets: [recipient1, recipient2],
        values: [BigInt(share1), BigInt(share2)],
      });

      setOnChainGroupId(result.groupId);
      setSplitTxHash(result.txHash);

      setStatus('Split created. Saving group metadata...');

      const saved = await apiRequest(
        `/businesses/${businessId}/split-groups`,
        {
          method: 'POST',
          body: JSON.stringify({
            onChainGroupId: result.groupId,
            txHash: result.txHash,
          }),
        },
      );

      setSavedGroupId(saved.id);

      setStatus(
        `Split group #${result.groupId} created and saved. Create your payment link below.`,
      );
    } catch (e: any) {
      setError(e.shortMessage || e.message);
      setStatus('');
    }
  }

  async function onCreateLink() {
    if (!savedGroupId || !businessId) return;

    if (
      !linkTitle.trim() ||
      !linkAmount ||
      !Number.isFinite(Number(linkAmount)) ||
      Number(linkAmount) <= 0
    ) {
      setError('Enter a valid title and payment amount.');
      return;
    }

    setCreatingLink(true);
    setError('');

    try {
      const link = await apiRequest(
        `/businesses/${businessId}/payment-links`,
        {
          method: 'POST',
          body: JSON.stringify({
            splitGroupId: savedGroupId,
            title: linkTitle,
            amount: linkAmount,
            tokenAddress: TOKEN_ADDRESS,
          }),
        },
      );

      setPaymentUrl(
        `${window.location.origin}/checkout/${link.slug}`,
      );

      setStatus('Payment link created successfully.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCreatingLink(false);
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(paymentUrl);
    setStatus('Payment link copied.');
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">
          Split<span style={{ color: '#0765ff' }}>Payment</span>
        </div>

        <div className="row">
          <Link href="/checkout/demo" className="muted">
            Demo checkout
          </Link>

          <button className="btn" onClick={onConnect}>
            {wallet
              ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}`
              : 'Connect wallet'}
          </button>
        </div>
      </header>

      <main className="container stack">
        <div>
          <p className="muted">
            QIE TESTNET · {TOKEN_SYMBOL}
          </p>

          <h1>Split payments, automatically.</h1>

          <p className="muted">
            Create reusable payment splits and distribute
            customer payments across multiple wallets.
          </p>
        </div>

        <div className="grid">
          <section className="card stack">
            <h2>Create a percentage split</h2>

            <div className="field">
              <label>Split name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Primary wallet (receives remainder)</label>
              <input
                placeholder="0x..."
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Recipient A wallet · basis points</label>
              <input
                placeholder="0x..."
                value={recipient1}
                onChange={(e) => setRecipient1(e.target.value)}
              />
              <input
                style={{ marginTop: 8 }}
                value={share1}
                onChange={(e) => setShare1(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Recipient B wallet · basis points</label>
              <input
                placeholder="0x..."
                value={recipient2}
                onChange={(e) => setRecipient2(e.target.value)}
              />
              <input
                style={{ marginTop: 8 }}
                value={share2}
                onChange={(e) => setShare2(e.target.value)}
              />
            </div>

            <small>
              4000 = 40%, 3000 = 30%.
              The primary wallet receives the remainder.
            </small>

            <button
              className="btn"
              onClick={onCreate}
              disabled={!wallet || !businessId}
            >
              Create split on QIE
            </button>

            {status && (
              <div className="notice success">{status}</div>
            )}

            {error && (
              <div className="notice error">{error}</div>
            )}

            {onChainGroupId && (
              <div className="notice">
                On-chain group ID: <strong>{onChainGroupId}</strong>
                <br />
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={`${EXPLORER}/tx/${splitTxHash}`}
                >
                  View split transaction ↗
                </a>
              </div>
            )}

            {savedGroupId && (
              <section
                className="stack"
                style={{
                  borderTop: '1px solid #e5e7eb',
                  paddingTop: 16,
                }}
              >
                <h2>Create a payment link</h2>

                <div className="field">
                  <label>Payment title</label>
                  <input
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Fixed amount ({TOKEN_SYMBOL})</label>
                  <input
                    type="number"
                    min="0.000001"
                    step="any"
                    value={linkAmount}
                    onChange={(e) => setLinkAmount(e.target.value)}
                  />
                </div>

                <button
                  className="btn"
                  onClick={onCreateLink}
                  disabled={creatingLink}
                >
                  {creatingLink
                    ? 'Creating link...'
                    : 'Generate payment link'}
                </button>

                {paymentUrl && (
                  <div className="notice success">
                    <strong>Your payment link</strong>

                    <p style={{ overflowWrap: 'anywhere' }}>
                      {paymentUrl}
                    </p>

                    <button className="btn" onClick={copyLink}>
                      Copy payment link
                    </button>

                    <p>
                      <a
                        href={paymentUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open checkout ↗
                      </a>
                    </p>
                  </div>
                )}
              </section>
            )}
          </section>

          <section className="card stack">
            <h2>How it works</h2>
            <p>1. Connect MetaMask to QIE Testnet.</p>
            <p>2. Create a split group.</p>
            <p>3. Save the split metadata.</p>
            <p>4. Generate a payment link.</p>
            <p>5. Customer approves mUSDC and pays.</p>

            <div className="notice">
              Test token: mUSDC. This is a mock token,
              not official QUSDC.
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

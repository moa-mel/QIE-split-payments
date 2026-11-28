
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { connectWallet } from "@/lib/wallet";
import {
  apiRequest,
  saveBusinessContext,
  Business,
} from "@/lib/business";

export default function Home() {
  const router = useRouter();

  const [wallet, setWallet] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [description, setDescription] = useState("");

  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function handleConnect() {
    setLoading(true);
    setError("");

    try {
      const account = await connectWallet();

      setWallet(account.address);
      setConnected(true);

      setStatus("Checking your business profile...");

      try {
        const business: Business = await apiRequest(
          `/businesses/wallet/${account.address}`
        );

        saveBusinessContext(business);
        router.push("/dashboard");
      } catch (e: any) {
        if (e.status !== 404) throw e;

        setStatus("Wallet connected. Register your business.");
      }
    } catch (e: any) {
      setError(e.message);
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!businessName.trim()) {
      setError("Enter your business name.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const business: Business = await apiRequest(
        "/businesses",
        {
          method: "POST",
          body: JSON.stringify({
            name: businessName,
            ownerWallet: wallet,
          }),
        }
      );

      saveBusinessContext(business);
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">
          Split<span style={{ color: "#0765ff" }}>Payment</span>
        </div>

        <span className="muted">QIE TESTNET</span>
      </header>

      <main
        className="container"
        style={{ maxWidth: 650, paddingTop: 70 }}
      >
        <section className="card stack">
          <p className="muted">BUSINESS PAYMENT INFRASTRUCTURE</p>

          <h1>Start accepting split payments.</h1>

          <p className="muted">
            Register your business, manage recipients, and
            automatically distribute customer payments
            through smart contracts on QIE.
          </p>

          {!connected && (
            <button
              className="btn"
              onClick={handleConnect}
              disabled={loading}
            >
              {loading ? "Connecting..." : "Connect wallet"}
            </button>
          )}

          {connected && (
            <>
              <div className="notice success">
                Wallet connected:
                <br />
                <strong>{wallet}</strong>
              </div>

              <h2>Register your business</h2>

              <div className="field">
                <label>Business name *</label>
                <input
                  value={businessName}
                  onChange={(e) =>
                    setBusinessName(e.target.value)
                  }
                  placeholder="e.g. Acme Store"
                />
              </div>

              <div className="field">
                <label>Business email (optional)</label>
                <input
                  type="email"
                  value={businessEmail}
                  onChange={(e) =>
                    setBusinessEmail(e.target.value)
                  }
                  placeholder="business@example.com"
                />
              </div>

              <div className="field">
                <label>Description (optional)</label>
                <textarea
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="What does your business do?"
                />
              </div>

              <div className="field">
                <label>Owner wallet</label>
                <input value={wallet} readOnly />
              </div>

              <button
                className="btn"
                onClick={handleRegister}
                disabled={loading}
              >
                {loading
                  ? "Registering..."
                  : "Register business"}
              </button>
            </>
          )}

          {status && <div className="notice">{status}</div>}
          {error && (
            <div className="notice error">{error}</div>
          )}
        </section>
      </main>
    </>
  );
}

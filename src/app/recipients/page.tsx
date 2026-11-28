
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    apiRequest,
    getBusinessContext,
    Recipient,
} from "@/lib/business";
import BusinessLayout from "@/components/BusinessLayout";

export default function RecipientsPage() {
    const router = useRouter();

    const [businessId, setBusinessId] = useState("");
    const [recipients, setRecipients] = useState<Recipient[]>([]);

    const [name, setName] = useState("");
    const [wallet, setWallet] = useState("");
    const [email, setEmail] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    async function loadRecipients(id: string) {
        const business = await apiRequest(`/businesses/${id}`);
        setRecipients(business.recipients || []);
    }

    useEffect(() => {
        const context = getBusinessContext();

        if (!context) {
            router.replace("/");
            return;
        }

        setBusinessId(context.id);
        loadRecipients(context.id).catch((e) => setError(e.message));
    }, [router]);

    async function addRecipient() {
        if (!name.trim() || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
            setError("Enter a recipient name and valid wallet address.");
            return;
        }

        setLoading(true);
        setError("");
        setStatus("");

        try {
            await apiRequest(`/businesses/${businessId}/recipients`, {
                method: "POST",
                body: JSON.stringify({
                    name,
                    wallet,
                    email: email || undefined,
                }),
            });

            setName("");
            setWallet("");
            setEmail("");

            await loadRecipients(businessId);
            setStatus("Recipient added successfully.");
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <BusinessLayout>
            <main className="container stack">
                <Link href="/dashboard" className="muted">
                    ← Dashboard
                </Link>

                <div>
                    <p className="muted">BUSINESS SETTINGS</p>
                    <h1>Recipients</h1>
                    <p className="muted">
                        Add suppliers, partners, agents, and service providers.
                    </p>
                </div>

                <section className="card stack">
                    <h2>Add recipient</h2>

                    <div className="field">
                        <label>Recipient name</label>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Delivery Partner"
                        />
                    </div>

                    <div className="field">
                        <label>Wallet address</label>
                        <input
                            value={wallet}
                            onChange={(e) => setWallet(e.target.value)}
                            placeholder="0x..."
                        />
                    </div>

                    <div className="field">
                        <label>Email (optional)</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="recipient@example.com"
                        />
                    </div>

                    <button
                        className="btn"
                        onClick={addRecipient}
                        disabled={loading}
                    >
                        {loading ? "Adding..." : "Add recipient"}
                    </button>

                    {status && <div className="notice success">{status}</div>}
                    {error && <div className="notice error">{error}</div>}
                </section>

                <section className="card stack">
                    <h2>Saved recipients ({recipients.length})</h2>

                    {recipients.length === 0 && (
                        <p className="muted">No recipients added yet.</p>
                    )}

                    {recipients.map((recipient) => (
                        <div key={recipient.id} className="notice">
                            <strong>{recipient.name}</strong>
                            <p>{recipient.wallet}</p>
                            {recipient.email && <small>{recipient.email}</small>}
                        </div>
                    ))}
                </section>
            </main>
        </BusinessLayout>
    );
}

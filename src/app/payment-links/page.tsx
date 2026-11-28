
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    apiRequest,
    getBusinessContext,
    Business,
    PaymentLink,
} from "@/lib/business";
import { TOKEN_ADDRESS, TOKEN_SYMBOL } from "@/lib/config";
import BusinessLayout from "@/components/BusinessLayout";

export default function PaymentLinksPage() {
    const router = useRouter();

    const [business, setBusiness] = useState<Business | null>(null);
    const [links, setLinks] = useState<PaymentLink[]>([]);

    const [splitGroupId, setSplitGroupId] = useState("");
    const [title, setTitle] = useState("");
    const [amount, setAmount] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    async function loadData(id: string) {
        const [businessData, linkData] = await Promise.all([
            apiRequest(`/businesses/${id}`),
            apiRequest(`/businesses/${id}/payment-links`),
        ]);

        setBusiness(businessData);
        setLinks(linkData);
    }

    useEffect(() => {
        const context = getBusinessContext();

        if (!context) {
            router.replace("/");
            return;
        }

        loadData(context.id).catch((e) => setError(e.message));
    }, [router]);

    async function createLink() {
        if (!business || !splitGroupId || !title.trim()) {
            setError("Select a split group and enter a payment title.");
            return;
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            setError("Enter a valid payment amount.");
            return;
        }

        setLoading(true);
        setError("");
        setStatus("");

        try {
            const link = await apiRequest(
                `/businesses/${business.id}/payment-links`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        splitGroupId,
                        title,
                        amount,
                        tokenAddress: TOKEN_ADDRESS,
                    }),
                }
            );

            await loadData(business.id);
            setTitle("");
            setAmount("");
            setStatus(
                `${window.location.origin}/checkout/${link.slug}`
            );
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }

    async function copyLink(slug: string) {
        const url = `${window.location.origin}/checkout/${slug}`;
        await navigator.clipboard.writeText(url);
        setStatus("Payment link copied.");
    }

    if (!business) {
        return <main className="container">Loading payment links...</main>;
    }

    return (
        <BusinessLayout>
            <main className="container stack">
                <Link href="/dashboard" className="muted">
                    ← Dashboard
                </Link>

                <div>
                    <p className="muted">CUSTOMER PAYMENTS</p>
                    <h1>Payment links</h1>
                    <p className="muted">
                        Generate checkout links for your customers.
                    </p>
                </div>

                <section className="card stack">
                    <h2>Create payment link</h2>

                    <div className="field">
                        <label>Payment title</label>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Order payment"
                        />
                    </div>

                    <div className="field">
                        <label>Split group</label>
                        <select
                            value={splitGroupId}
                            onChange={(e) => setSplitGroupId(e.target.value)}
                        >
                            <option value="">Select a split group</option>
                            {business.splitGroups.map((group) => (
                                <option key={group.id} value={group.id}>
                                    {group.name} — Group #{group.onChainGroupId}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="field">
                        <label>Payment amount ({TOKEN_SYMBOL})</label>
                        <input
                            type="number"
                            min="0.000001"
                            step="any"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="100"
                        />
                    </div>

                    <button
                        className="btn"
                        onClick={createLink}
                        disabled={loading || business.splitGroups.length === 0}
                    >
                        {loading ? "Generating..." : "Generate payment link"}
                    </button>

                    {business.splitGroups.length === 0 && (
                        <div className="notice">
                            You need to create a split group first.
                            <p>
                                <Link href="/split-groups">Create split group →</Link>
                            </p>
                        </div>
                    )}

                    {status && (
                        <div className="notice success">
                            {status.startsWith("http") ? (
                                <>
                                    <strong>Your payment link</strong>
                                    <p style={{ overflowWrap: "anywhere" }}>{status}</p>
                                    <button
                                        className="btn"
                                        onClick={() => navigator.clipboard.writeText(status)}
                                    >
                                        Copy link
                                    </button>
                                    <p>
                                        <a href={status} target="_blank" rel="noreferrer">
                                            Open checkout ↗
                                        </a>
                                    </p>
                                </>
                            ) : status}
                        </div>
                    )}

                    {error && <div className="notice error">{error}</div>}
                </section>

                <section className="card stack">
                    <h2>Existing payment links ({links.length})</h2>

                    {links.map((link) => (
                        <div className="notice stack" key={link.id}>
                            <strong>{link.title}</strong>
                            <p>{link.amount} {TOKEN_SYMBOL}</p>
                            <small>
                                {link.active ? "Active" : "Inactive"}
                            </small>

                            <div className="row">
                                <button
                                    className="btn secondary"
                                    onClick={() => copyLink(link.slug)}
                                >
                                    Copy link
                                </button>

                                <a
                                    href={`/checkout/${link.slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Open checkout ↗
                                </a>
                            </div>
                        </div>
                    ))}

                    {links.length === 0 && (
                        <p className="muted">No payment links created yet.</p>
                    )}
                </section>
            </main>
        </BusinessLayout>
    );
}

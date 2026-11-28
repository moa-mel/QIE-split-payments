
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createOnChainSplit } from "@/lib/wallet";
import {
    apiRequest,
    getBusinessContext,
    Business,
    Recipient,
} from "@/lib/business";
import { TOKEN_SYMBOL, EXPLORER } from "@/lib/config";
import BusinessLayout from "@/components/BusinessLayout";

export default function SplitGroupsPage() {
    const router = useRouter();

    const [business, setBusiness] = useState<Business | null>(null);
    const [name, setName] = useState("");
    const [selected, setSelected] = useState<
        { recipient: Recipient; share: string }[]
    >([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");
    const [txHash, setTxHash] = useState("");
    const [groupId, setGroupId] = useState("");

    useEffect(() => {
        const context = getBusinessContext();

        if (!context) {
            router.replace("/");
            return;
        }

        apiRequest(`/businesses/${context.id}`)
            .then(setBusiness)
            .catch((e) => setError(e.message));
    }, [router]);

    function toggleRecipient(recipient: Recipient) {
        setSelected((current) => {
            const exists = current.some(
                (item) => item.recipient.id === recipient.id
            );

            if (exists) {
                return current.filter(
                    (item) => item.recipient.id !== recipient.id
                );
            }

            return [...current, { recipient, share: "3000" }];
        });
    }

    function updateShare(id: string, share: string) {
        setSelected((current) =>
            current.map((item) =>
                item.recipient.id === id ? { ...item, share } : item
            )
        );
    }

    async function createSplit() {
        if (!business) return;

        setError("");
        setStatus("");
        setTxHash("");
        setGroupId("");

        if (!name.trim() || selected.length === 0) {
            setError("Enter a split name and select at least one recipient.");
            return;
        }

        const values = selected.map((item) => Number(item.share));

        if (
            values.some(
                (value) => !Number.isInteger(value) || value <= 0
            ) ||
            values.reduce((sum, value) => sum + value, 0) > 10000
        ) {
            setError("Shares must be positive and total no more than 10000 basis points.");
            return;
        }

        setLoading(true);

        try {
            setStatus("Confirm split creation in your wallet...");

            const result = await createOnChainSplit({
                name,
                primary: business.ownerWallet,
                type: 0,
                wallets: selected.map((item) => item.recipient.wallet),
                values: selected.map((item) => BigInt(item.share)),
            });

            setTxHash(result.txHash);
            setGroupId(result.groupId);

            setStatus("Split created on QIE. Saving split information...");

            await apiRequest(`/businesses/${business.id}/split-groups`, {
                method: "POST",
                body: JSON.stringify({
                    onChainGroupId: result.groupId,
                    txHash: result.txHash,
                }),
            });

            const updated = await apiRequest(`/businesses/${business.id}`);
            setBusiness(updated);

            setStatus("Split group created and saved successfully.");
            setName("");
            setSelected([]);
        } catch (e: any) {
            setError(e.shortMessage || e.message);
            setStatus("");
        } finally {
            setLoading(false);
        }
    }

    if (!business) {
        return <main className="container">Loading business...</main>;
    }

    const total = selected.reduce(
        (sum, item) => sum + (Number(item.share) || 0),
        0
    );

    return (
        <BusinessLayout>
            <main className="container stack">
                <Link href="/dashboard" className="muted">
                    ← Dashboard
                </Link>

                <div>
                    <p className="muted">PAYMENT CONFIGURATION</p>
                    <h1>Split groups</h1>
                    <p className="muted">
                        Configure how customer payments are shared.
                    </p>
                </div>

                <section className="card stack">
                    <h2>Create a split group</h2>

                    <div className="field">
                        <label>Split name</label>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Product sales distribution"
                        />
                    </div>

                    <div className="notice">
                        <strong>Primary wallet — business owner</strong>
                        <p>{business.ownerWallet}</p>
                        <small>
                            This wallet receives the remaining percentage.
                        </small>
                    </div>

                    <h2>Select recipients</h2>

                    {business.recipients.length === 0 && (
                        <div className="notice">
                            Add recipients before creating a split group.
                            <p>
                                <Link href="/recipients">Manage recipients →</Link>
                            </p>
                        </div>
                    )}

                    {business.recipients.map((recipient) => {
                        const item = selected.find(
                            (entry) => entry.recipient.id === recipient.id
                        );

                        return (
                            <div key={recipient.id} className="notice stack">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={!!item}
                                        onChange={() => toggleRecipient(recipient)}
                                        style={{ width: "auto", marginRight: 8 }}
                                    />
                                    {recipient.name}
                                </label>

                                <small>{recipient.wallet}</small>

                                {item && (
                                    <div className="field">
                                        <label>Share in basis points</label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="10000"
                                            value={item.share}
                                            onChange={(e) =>
                                                updateShare(recipient.id, e.target.value)
                                            }
                                        />
                                        <small>
                                            {Number(item.share) / 100}% of each payment
                                        </small>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    <div className="notice">
                        Recipient allocation: {total / 100}%
                        <br />
                        Primary wallet receives: {(10000 - total) / 100}%
                        <br />
                        <small>Token: {TOKEN_SYMBOL}</small>
                    </div>

                    <button
                        className="btn"
                        onClick={createSplit}
                        disabled={loading || business.recipients.length === 0}
                    >
                        {loading ? "Creating split..." : "Create split on QIE"}
                    </button>

                    {status && <div className="notice success">{status}</div>}
                    {error && <div className="notice error">{error}</div>}

                    {groupId && (
                        <div className="notice success">
                            On-chain group ID: {groupId}
                            <br />
                            <a
                                href={`${EXPLORER}/tx/${txHash}`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                View transaction ↗
                            </a>
                        </div>
                    )}
                </section>

                <section className="card stack">
                    <h2>Saved split groups</h2>

                    {business.splitGroups.map((group) => (
                        <div key={group.id} className="notice">
                            <strong>{group.name}</strong>
                            <p>On-chain group #{group.onChainGroupId}</p>
                            <small>{group.splitType}</small>
                        </div>
                    ))}

                    {business.splitGroups.length === 0 && (
                        <p className="muted">No split groups created yet.</p>
                    )}
                </section>
            </main>
        </BusinessLayout>
    );
}


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    apiRequest,
    getBusinessContext,
    PaymentTransaction,
} from "@/lib/business";
import { TOKEN_SYMBOL, EXPLORER } from "@/lib/config";
import BusinessLayout from "@/components/BusinessLayout";

export default function TransactionsPage() {
    const router = useRouter();

    const [transactions, setTransactions] = useState<
        PaymentTransaction[]
    >([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function load() {
            const context = getBusinessContext();

            if (!context) {
                router.replace("/");
                return;
            }

            try {
                const result = await apiRequest(
                    `/transactions/business/${context.id}`
                );

                setTransactions(result);
            } catch (e: any) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        }

        load();
    }, [router]);

    return (
        <BusinessLayout>
            <main className="container stack">
                <Link href="/dashboard" className="muted">
                    ← Dashboard
                </Link>

                <div>
                    <p className="muted">PAYMENT RECORDS</p>
                    <h1>Transactions</h1>
                    <p className="muted">
                        View payments made through your payment links.
                    </p>
                </div>

                <section className="card stack">
                    <h2>Payment history</h2>

                    {loading && <p>Loading transactions...</p>}

                    {error && (
                        <div className="notice error">{error}</div>
                    )}

                    {!loading && !error && transactions.length === 0 && (
                        <p className="muted">No transactions yet.</p>
                    )}

                    {transactions.map((transaction) => (
                        <div className="notice stack" key={transaction.id}>
                            <div className="row" style={{ justifyContent: "space-between" }}>
                                <strong>
                                    {transaction.amount} {TOKEN_SYMBOL}
                                </strong>

                                <span>{transaction.status}</span>
                            </div>

                            <small>
                                Payer: {transaction.payerWallet}
                            </small>

                            <small>
                                Payment link: {transaction.paymentLink?.title || "Payment"}
                            </small>

                            <small>
                                Date: {new Date(transaction.createdAt).toLocaleString()}
                            </small>

                            <a
                                href={`${EXPLORER}/tx/${transaction.txHash}`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                View transaction on QIE ↗
                            </a>
                        </div>
                    ))}
                </section>
            </main>
        </BusinessLayout>
    );
}

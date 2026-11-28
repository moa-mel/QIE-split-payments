
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    apiRequest,
    getBusinessContext,
    Business,
} from "@/lib/business";
import BusinessLayout from "@/components/BusinessLayout";

export default function Dashboard() {
    const router = useRouter();
    const [business, setBusiness] = useState<Business | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            const context = getBusinessContext();

            if (!context) {
                router.replace("/");
                return;
            }

            try {
                const result = await apiRequest(
                    `/businesses/${context.id}`
                );

                setBusiness(result);
            } catch (e: any) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        }

        load();
    }, [router]);

    if (loading) {
        return <main className="container">Loading dashboard...</main>;
    }

    if (!business) {
        return (
            <main className="container">
                <div className="notice error">
                    {error || "Business not found."}
                </div>
            </main>
        );
    }

    const navigation = [
        { name: "Recipients", href: "/recipients" },
        { name: "Split groups", href: "/split-groups" },
        { name: "Payment links", href: "/payment-links" },
        { name: "Transactions", href: "/transactions" },
    ];

    return (
        <>
            <BusinessLayout>
                <header className="topbar">
                    <div className="brand">SplitPayment</div>
                    <span className="muted">
                        {business.ownerWallet.slice(0, 6)}...
                        {business.ownerWallet.slice(-4)}
                    </span>
                </header>

                <main className="container stack">
                    <div>
                        <p className="muted">BUSINESS DASHBOARD</p>
                        <h1>Welcome, {business.name}</h1>
                        <p className="muted">
                            Manage your business payments and revenue distribution.
                        </p>
                    </div>

                    <div className="grid">
                        <div className="card">
                            <p className="muted">Recipients</p>
                            <h1>{business.recipients.length}</h1>
                        </div>

                        <div className="card">
                            <p className="muted">Split groups</p>
                            <h1>{business.splitGroups.length}</h1>
                        </div>

                        <div className="card">
                            <p className="muted">Business wallet</p>
                            <strong>
                                {business.ownerWallet.slice(0, 8)}...
                                {business.ownerWallet.slice(-6)}
                            </strong>
                        </div>
                    </div>

                    <section className="card stack">
                        <h2>Manage your business</h2>

                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="notice"
                            >
                                {item.name} →
                            </Link>
                        ))}
                    </section>
                </main>
            </BusinessLayout>
        </>
    );
}


"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  {
    name: "Overview",
    href: "/dashboard",
    icon: "⌂",
  },
  {
    name: "Recipients",
    href: "/recipients",
    icon: "♙",
  },
  {
    name: "Split Groups",
    href: "/split-groups",
    icon: "⇄",
  },
  {
    name: "Payment Links",
    href: "/payment-links",
    icon: "↗",
  },
  {
    name: "Transactions",
    href: "/transactions",
    icon: "▤",
  },
];

export default function BusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="business-layout">
      <aside className="business-sidebar">
        <Link href="/dashboard" className="sidebar-brand">
          Split<span>Payment</span>
        </Link>

        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const active =
              pathname === item.href ||
              pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${
                  active ? "active" : ""
                }`}
              >
                <span className="sidebar-icon">
                  {item.icon}
                </span>
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <Link href="/" className="sidebar-link">
            <span className="sidebar-icon">↪</span>
            Disconnect / Switch wallet
          </Link>
        </div>
      </aside>

      <main className="business-content">
        {children}
      </main>
    </div>
  );
}


import { API_URL } from "./config";

export type Business = {
  id: string;
  name: string;
  ownerWallet: string;
  recipients: Recipient[];
  splitGroups: SplitGroup[];
};

export type Recipient = {
  id: string;
  name: string;
  wallet: string;
  email?: string;
};

export type SplitGroup = {
  id: string;
  name: string;
  onChainGroupId: string;
  tokenAddress: string;
  splitType: string;
  txHash: string;
};

export type PaymentLink = {
  id: string;
  slug: string;
  title: string;
  amount: string;
  active: boolean;
  splitGroup?: SplitGroup;
};

export type PaymentTransaction = {
  id: string;
  txHash: string;
  payerWallet: string;
  amount: string;
  status: string;
  chainId: number;
  createdAt: string;
  paymentLink?: PaymentLink;
};

export async function apiRequest(
  path: string,
  options?: RequestInit
) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error: any = new Error(
      data.message || data.error || "Request failed"
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export function saveBusinessContext(
  business: Business
) {
  localStorage.setItem("businessId", business.id);
  localStorage.setItem("businessWallet", business.ownerWallet);
  localStorage.setItem("businessName", business.name);
}

export function getBusinessContext() {
  if (typeof window === "undefined") return null;

  const id = localStorage.getItem("businessId");
  const wallet = localStorage.getItem("businessWallet");

  if (!id || !wallet) return null;

  return { id, wallet };
}

export function clearBusinessContext() {
  localStorage.removeItem("businessId");
  localStorage.removeItem("businessWallet");
  localStorage.removeItem("businessName");
}

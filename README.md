# Split Payment — Automated Revenue Distribution for Businesses

## Project Overview

Split Payment is a blockchain-powered payment infrastructure that enables businesses to collect a single payment and automatically distribute the funds among multiple recipients based on predefined percentage or fixed allocations.

Built on the QIE blockchain, Split Payment simplifies revenue sharing between merchants, suppliers, delivery partners, affiliates, service providers, and other business stakeholders.

Instead of manually processing multiple transfers after receiving a payment, businesses can configure their distribution rules once and let smart contracts handle the settlement transparently.

**Hackathon Track:** Commerce & Real World

## The Problem

Businesses frequently work with multiple stakeholders who are entitled to a share of each transaction.

For example:
- An online store needs to share revenue with suppliers.
- A marketplace needs to distribute payments between sellers and the platform.
- A delivery business needs to compensate delivery partners.
- An agency needs to distribute payments among contractors and collaborators.
- An affiliate business needs to share commissions with referral partners.

Traditional payment workflows often require businesses to receive funds first and manually transfer each recipient's share. This creates additional administrative work, delays, reconciliation challenges, and potential disputes.

## Our Solution

Split Payment automates revenue distribution through QIE smart contracts.

A business can:
1. Register its business account using a QIE wallet.
2. Add recipients and their wallet addresses.
3. Create a reusable payment split configuration.
4. Generate a payment link associated with that configuration.
5. Share the payment link with customers.
6. Receive payments that are automatically distributed according to the configured rules.

Each payment is executed on-chain, providing transparent and verifiable transaction records.

## Real-World Use Cases

### 1. E-commerce
Automatically distribute customer payments between online merchants, suppliers, and delivery partners.

### 2. Marketplaces
Split payments between platform operators and individual sellers.

### 3. Affiliate Marketing
Automatically distribute commissions to affiliates whenever a referred customer makes a payment.

### 4. Service Businesses
Distribute customer payments among agencies, consultants, contractors, and service providers.

### 5. Partnerships
Allow business partners to receive their agreed revenue shares without manually calculating and transferring funds.

## How It Works

1. **Connect Wallet:** A business connects its QIE-compatible wallet.
2. **Configure Recipients:** The business adds the wallets that should receive payment shares.
3. **Create Split:** The business defines percentage-based or fixed-amount allocations.
4. **Generate Payment Link:** A reusable checkout link is created for customers.
5. **Customer Pays:** The customer approves and submits the payment using a supported token.
6. **Automatic Distribution:** The smart contract distributes the funds to the configured recipients.
7. **Transaction Verification:** Payment transactions can be verified on the QIE blockchain.

## Why QIE?

QIE provides the blockchain infrastructure that powers the platform's payment execution and settlement.

By using smart contracts on QIE, Split Payment makes revenue distribution programmable, transparent, and verifiable without requiring businesses to manually execute every transfer.

## Key Features

- Business registration and wallet connection.
- Recipient wallet management.
- Percentage-based payment splitting.
- Fixed-amount payment splitting.
- Reusable split configurations.
- Shareable customer payment links.
- Smart-contract-powered payment distribution.
- On-chain transaction verification.
- Payment and settlement tracking.

## Technology Stack

- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** NestJS, TypeScript
- **Database:** PostgreSQL, Prisma
- **Blockchain:** QIE Network, Solidity
- **Smart Contract Development:** Hardhat
- **Blockchain Integration:** ethers.js
- **Wallet:** MetaMask and compatible EVM wallets

## Current Implementation Status

Split Payment currently runs on QIE Testnet.

The testnet implementation uses a mock USDC token (mUSDC) for demonstration and testing. It is not production QUSDC.

The current prototype demonstrates business registration, split configuration, wallet-based payment execution, payment links, and automated on-chain distribution.

Production deployment, official token integration, wallet authentication, and fiat/bank settlement integrations are future improvements.

## Vision

Our vision is to make blockchain-powered payment distribution practical for everyday businesses.

Split Payment aims to reduce manual payment processing, simplify revenue sharing, and provide transparent settlement infrastructure for businesses operating in the digital economy.

## Existing testnet contracts

- Chain ID: `1983`
- RPC: `https://rpc4testnet.qie.digital`
- Explorer: `https://testnet.qie.digital/`
- SplitPayment: `0x2eA1a465993b28a8d38705972FF32408833d07eb`
- Mock token (mUSDC, 18 decimals): `0xe289c71f5f59925BA99E6b0c6c3Cc701A8BD7816`

**Important:** the deployed token is Mock USDC, not production QUSDC. Use it only for testnet demos. Verify the official QUSDC address and decimals before enabling it.

## Structure

- Next.js App Router, ethers v6 wallet connection, split-group creation and checkout.


## 2. Configure and run the frontend

In another terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Frontend: `http://localhost:3000`

MetaMask must be connected to QIE Testnet (chain ID 1983).

## 3. How the smart contract is connected

### Frontend — transactions signed by the user's wallet

`frontend/src/lib/contract.ts` creates an ethers `BrowserProvider` from `window.ethereum`. The connected wallet signs:
1. `createSplitGroup(...)` when a business creates a split.
2. ERC-20 `approve(splitContract, amount)` before checkout.
3. `pay(groupId, amount, paymentReference)` to execute the split.

The private key never goes to the frontend server or NestJS API. The user confirms each transaction in MetaMask.


## 4. Important implementation notes

- This is a hackathon starter, not production-ready. Authentication, authorization, rate limits, webhook delivery, monitoring, and full transaction/event indexing still need to be implemented.
- The sample API includes simple business, recipient, payment-link, and transaction records. Add JWT authentication and enforce business ownership before public launch.
- For robust transaction indexing, copy the compiled contract artifact ABI from your Hardhat project (`artifacts/contracts/SplitPayment.sol/SplitPayment.json`) into `shared/` and use the exact emitted event signatures. The starter deliberately does not guess event names.
- The contract's `pay()` function requires the payer to approve the ERC-20 token first.
- Payment references must be globally unique. The checkout creates a fresh reference for every payment attempt.
- Ensure the token is allowlisted on the contract with `setSupportedToken(tokenAddress, true)` before testing.
- Do not expose `DEPLOYER_PRIVATE_KEY` or any private key in frontend environment variables.

## 5. Existing contract ABI assumptions

The starter uses the confirmed function signatures:
- `createSplitGroup(string,address,address,uint8,address[],uint256[])`
- `getSplitGroup(uint256)`
- `setSplitGroupStatus(uint256,bool)`
- `pay(uint256,uint256,bytes32)`
- `supportedTokens(address)`
- ERC-20 `approve(address,uint256)`

The `createSplitGroup` enum values are `0 = PERCENTAGE`, `1 = FIXED`. Percentage values are basis points (e.g. 4000 = 40%). Fixed values are token base units.

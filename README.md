# Split Payment — frontend + backend starter

This starter connects the existing SplitPayment contract on QIE Testnet to a Next.js dashboard/checkout and a NestJS API.

## Existing testnet contracts

- Chain ID: `1983`
- RPC: `https://rpc4testnet.qie.digital`
- Explorer: `https://testnet.qie.digital/`
- SplitPayment: `0x2eA1a465993b28a8d38705972FF32408833d07eb`
- Mock token (mUSDC, 18 decimals): `0xe289c71f5f59925BA99E6b0c6c3Cc701A8BD7816`

**Important:** the deployed token is Mock USDC, not production QUSDC. Use it only for testnet demos. Verify the official QUSDC address and decimals before enabling it.

## Structure

- `frontend/` — Next.js App Router, ethers v6 wallet connection, split-group creation and checkout.
- `backend/` — NestJS API, Prisma schema, PostgreSQL persistence, and read-only contract/receipt verification.
- `shared/` — minimal ABI used by both applications.

## 1. Configure and run the backend

```bash
cd backend
cp .env.example .env
# Set DATABASE_URL to your PostgreSQL database
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

API: `http://localhost:4000`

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

### Backend — read-only access

`backend/src/blockchain/blockchain.service.ts` uses an ethers `JsonRpcProvider` to read split groups and verify transaction receipts. It does not sign transactions or custody funds.

The API stores business-facing metadata in PostgreSQL. On-chain state remains authoritative for group configuration and token transfers.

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

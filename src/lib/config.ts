export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_QIE_CHAIN_ID || 1983);
export const RPC_URL = process.env.NEXT_PUBLIC_QIE_RPC_URL || 'https://rpc4testnet.qie.digital';
export const SPLIT_ADDRESS = process.env.NEXT_PUBLIC_SPLIT_PAYMENT_ADDRESS!;
export const TOKEN_ADDRESS = process.env.NEXT_PUBLIC_TOKEN_ADDRESS!;
export const TOKEN_SYMBOL = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || 'mUSDC';
export const TOKEN_DECIMALS = Number(process.env.NEXT_PUBLIC_TOKEN_DECIMALS || 18);
export const EXPLORER = 'https://testnet.qie.digital';

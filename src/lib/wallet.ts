'use client';
import { BrowserProvider, Contract, ethers } from 'ethers';
import { CHAIN_ID, RPC_URL, SPLIT_ADDRESS, TOKEN_ADDRESS } from './config';
import { splitAbi, erc20Abi } from './abi';

declare global { interface Window { ethereum?: any } }

export async function connectWallet() {
  if (!window.ethereum) throw new Error('MetaMask was not detected. Install or enable MetaMask.');
  const provider = new BrowserProvider(window.ethereum);
  await provider.send('eth_requestAccounts', []);
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== CHAIN_ID) {
    try { await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: ethers.toBeHex(CHAIN_ID) }] }); }
    catch (e: any) {
      if (e.code === 4902) await window.ethereum.request({ method: 'wallet_addEthereumChain', params: [{ chainId: ethers.toBeHex(CHAIN_ID), chainName: 'QIE Testnet', nativeCurrency: { name: 'QIE', symbol: 'QIE', decimals: 18 }, rpcUrls: [RPC_URL], blockExplorerUrls: ['https://testnet.qie.digital'] }] });
      else throw e;
    }
  }
  const signer = await provider.getSigner();
  return { provider, signer, address: await signer.getAddress() };
}

export async function createOnChainSplit(input: { name: string; primary: string; type: number; wallets: string[]; values: bigint[] }) {
  const { signer } = await connectWallet();
  const contract = new Contract(SPLIT_ADDRESS, splitAbi, signer);
  const tx = await contract.createSplitGroup(input.name, TOKEN_ADDRESS, input.primary, input.type, input.wallets, input.values);
  const receipt = await tx.wait();
  const parsed = receipt.logs.map((log: any) => { try { return contract.interface.parseLog(log); } catch { return null; } }).find((x: any) => x?.name?.toLowerCase().includes('splitgroup'));
  // Current starter assumes sequential IDs if the event does not expose a groupId. Confirm from your deployed contract.
  return { txHash: receipt.hash, parsedEvent: parsed?.args ?? null };
}

export async function payOnChain(groupId: string, amount: bigint, paymentReference: string) {
  const { signer, address } = await connectWallet();
  const token = new Contract(TOKEN_ADDRESS, erc20Abi, signer);
  const split = new Contract(SPLIT_ADDRESS, splitAbi, signer);
  const allowance = await token.allowance(address, SPLIT_ADDRESS);
  if (allowance < amount) {
    const approval = await token.approve(SPLIT_ADDRESS, amount);
    await approval.wait();
  }
  const reference = ethers.id(paymentReference);
  const tx = await split.pay(BigInt(groupId), amount, reference);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, payer: address, reference };
}

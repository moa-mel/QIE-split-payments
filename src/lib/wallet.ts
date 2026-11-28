
'use client';

import { BrowserProvider, Contract, ethers } from 'ethers';
import {
  CHAIN_ID,
  RPC_URL,
  SPLIT_ADDRESS,
  TOKEN_ADDRESS,
} from './config';
import { splitAbi, erc20Abi } from './abi';

declare global {
  interface Window {
    ethereum?: any;
  }
}

export async function connectWallet() {
  console.group('🔍 Split Payment Wallet Debug');

  if (typeof window === 'undefined' || !window.ethereum) {
    console.error('No injected wallet detected.');
    console.groupEnd();
    throw new Error('No wallet detected. Please install MetaMask.');
  }

  const ethereum = window.ethereum?.providers
    ? window.ethereum.providers.find(
      (provider: any) => provider.isMetaMask
    )
    : window.ethereum?.isMetaMask
      ? window.ethereum
      : null;

  if (!ethereum) {
    throw new Error('MetaMask provider not found.');
  }

  console.log('Selected provider:', ethereum);
  console.log('MetaMask:', ethereum.isMetaMask);
  console.log(
    'Initial chain:',
    await ethereum.request({ method: 'eth_chainId' })
  );
  console.log(
    'Initial accounts:',
    await ethereum.request({ method: 'eth_accounts' })
  );

  try {
    // Identify injected wallet
    console.log('Ethereum provider:', ethereum);
    console.log('Is MetaMask:', ethereum.isMetaMask);
    console.log('Is Tally:', ethereum.isTally);

    console.log(
      'Available providers:',
      ethereum.providers?.map((provider: any) => ({
        isMetaMask: provider.isMetaMask,
        isTally: provider.isTally,
      }))
    );

    // Request wallet connection
    const accounts = await ethereum.request({
      method: 'eth_requestAccounts',
    });

    console.log('Connected accounts:', accounts);

    // Check current network
    let currentChainId = await ethereum.request({
      method: 'eth_chainId',
    });

    console.log('Current chain ID:', currentChainId);
    console.log('Expected chain ID:', CHAIN_ID);
    console.log('RPC URL:', RPC_URL);

    const targetChainId = ethers.toQuantity(CHAIN_ID);
    console.log('Target chain ID:', targetChainId);

    // Switch network if necessary
    if (Number.parseInt(currentChainId, 16) !== CHAIN_ID) {
      try {
        await ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: targetChainId }],
        });
      } catch (error: any) {
        if (error.code === 4902) {
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: targetChainId,
              chainName: 'QIE Testnet',
              nativeCurrency: {
                name: 'QIE',
                symbol: 'QIE',
                decimals: 18,
              },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://testnet.qie.digital'],
            }],
          });
        } else {
          throw error;
        }
      }
    }

    // Verify network after switching
    currentChainId = await ethereum.request({
      method: 'eth_chainId',
    });

    console.log('Chain ID after switch:', currentChainId);

    if (Number.parseInt(currentChainId, 16) !== CHAIN_ID) {
      throw new Error('Wallet is not connected to QIE Testnet.');
    }

    // Create provider after network switch
    const provider = new BrowserProvider(ethereum, 'any');

    const network = await provider.getNetwork();

    console.log('Ethers network:', network);
    console.log('Ethers chain ID:', Number(network.chainId));

    const signer = await provider.getSigner();
    const address = await signer.getAddress();

    console.log('Final connected wallet:', address);
    console.log('Wallet connection successful!');

    console.groupEnd();

    return {
      provider,
      signer,
      address,
    };

  } catch (error: any) {
    console.error('WALLET CONNECTION ERROR:', error);
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);

    console.groupEnd();

    if (error.code === 4001) {
      throw new Error('You rejected the wallet connection request.');
    }

    throw error;
  }
}
export async function createOnChainSplit(input: {
  name: string;
  primary: string;
  type: number;
  wallets: string[];
  values: bigint[];
}) {
  const { signer } = await connectWallet();

  const contract = new Contract(
    SPLIT_ADDRESS,
    splitAbi,
    signer,
  );

  // Predict the ID returned by createSplitGroup.
  const predictedGroupId: bigint =
    await contract.createSplitGroup.staticCall(
      input.name,
      TOKEN_ADDRESS,
      input.primary,
      input.type,
      input.wallets,
      input.values,
    );

  const tx = await contract.createSplitGroup(
    input.name,
    TOKEN_ADDRESS,
    input.primary,
    input.type,
    input.wallets,
    input.values,
  );

  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Split creation transaction failed.');
  }

  // Verify the group exists on-chain.
  const [group] = await contract.getSplitGroup(predictedGroupId);

  if (
    BigInt(group.id) !== predictedGroupId ||
    !group.active
  ) {
    throw new Error('Could not verify the created split group.');
  }

  return {
    txHash: receipt.hash,
    groupId: predictedGroupId.toString(),
  };
}

export async function payOnChain(
  groupId: string,
  amount: bigint,
  paymentReference: string,
) {
  const { signer, address } = await connectWallet();

  const token = new Contract(TOKEN_ADDRESS, erc20Abi, signer);
  const split = new Contract(SPLIT_ADDRESS, splitAbi, signer);

  const allowance = await token.allowance(address, SPLIT_ADDRESS);

  if (allowance < amount) {
    const approval = await token.approve(SPLIT_ADDRESS, amount);
    await approval.wait();
  }

  const reference = ethers.id(paymentReference);

  const tx = await split.pay(
    BigInt(groupId),
    amount,
    reference,
  );

  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Payment transaction failed.');
  }

  return {
    txHash: receipt.hash,
    payer: address,
    reference,
  };
}

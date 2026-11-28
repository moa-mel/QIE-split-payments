import abi from '../../../../shared/split-payment.abi.json';
export const splitAbi = abi;
export const erc20Abi = [
  'function approve(address spender,uint256 amount) returns (bool)',
  'function allowance(address owner,address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address owner) view returns (uint256)',
];

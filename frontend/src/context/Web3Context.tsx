'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers, BrowserProvider, Contract } from 'ethers';
import VotingABI from '../contracts/VotingABI.json';
import { VOTING_CONTRACT_ADDRESS } from '../contracts/config';

interface Web3ContextType {
  account: string | null;
  votingContract: Contract | null;
  provider: BrowserProvider | null;
  connectWallet: () => Promise<void>;
  status: string; // Registering, Voting, Ended
  error: string | null;
  isOwner: boolean;
  refreshStatus: () => Promise<void>;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

export const Web3Provider = ({ children }: { children: React.ReactNode }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [votingContract, setVotingContract] = useState<Contract | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [status, setStatus] = useState<string>('Registering');
  const [error, setError] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState<boolean>(false);

  const connectWallet = async () => {
    try {
      if (typeof window.ethereum === 'undefined') {
        throw new Error('MetaMask is deeply integrated. Please install MetaMask extensions to initialize the node.');
      }

      // 1. Setup READ-ONLY Provider directly connecting to the local node to bypass MetaMask cache bugs
      const readProvider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
      const readContract = new ethers.Contract(VOTING_CONTRACT_ADDRESS, VotingABI, readProvider);

      // 2. Setup WRITE Provider for MetaMask transactions
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      setProvider(browserProvider);

      // --- THE ULTIMATE METAMASK FIX ---
      // Forcefully inject the completely correct Network Configuration directly into their MetaMask so they never have to touch Settings again.
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x7A69', // 31337 in Hexadecimal
            chainName: 'Hardhat Local MTech',
            rpcUrls: ['http://127.0.0.1:8545/'], // Forcing the HTTP URL
            nativeCurrency: { name: 'Hardhat ETH', symbol: 'ETH', decimals: 18 }
          }]
        });
      } catch (switchError) {
        console.log("Network injection bypassed or already exists:", switchError);
      }
      // ---------------------------------

      const accounts = await browserProvider.send("eth_requestAccounts", []);
      setAccount(accounts[0]);

      const signer = await browserProvider.getSigner();
      const writeContract = new ethers.Contract(VOTING_CONTRACT_ADDRESS, VotingABI, signer);
      setVotingContract(writeContract);

      // MetaMask Localhost caching bug workaround for MTech Demo:
      const hardhatAdmin = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
      setIsOwner(hardhatAdmin.toLowerCase() === accounts[0].toLowerCase());

      // Fetch status securely via Read-Only provider
      const currentStatus = await readContract.status();
      const statusMap = ['Registering', 'Voting', 'Ended'];
      setStatus(statusMap[Number(currentStatus)]);

      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error connecting to wallet');
    }
  };

  const refreshStatus = async (existingContract?: Contract) => {
    try {
      // Always securely read from the node directly!
      const readProvider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
      const readContract = new ethers.Contract(VOTING_CONTRACT_ADDRESS, VotingABI, readProvider);
      
      const currentStatus = await readContract.status();
      const statusMap = ['Registering', 'Voting', 'Ended'];
      setStatus(statusMap[Number(currentStatus)]);
    } catch(err) {
      console.error("Status Refresh Error:", err);
    }
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length > 0) setAccount(accounts[0]);
        else setAccount(null);
      });
      window.ethereum.on('chainChanged', () => window.location.reload());
    }
  }, []);

  return (
    <Web3Context.Provider value={{ account, votingContract, provider, connectWallet, status, error, isOwner, refreshStatus }}>
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (context === undefined) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

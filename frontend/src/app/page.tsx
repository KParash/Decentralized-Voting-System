'use client';

import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { ShieldCheck, Fingerprint, Lock, CheckCircle2, AlertCircle, Settings, Play, SquareSquare } from 'lucide-react';
import { ethers } from 'ethers';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';

export default function Dashboard() {
  const { account, votingContract, status, connectWallet, error, isOwner, refreshStatus } = useWeb3();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const { width, height } = useWindowSize();

  useEffect(() => {
    if (votingContract) {
      loadCandidates();
    }
  }, [votingContract, status]);

  const [hasCommittedFlag, setHasCommittedFlag] = useState<boolean>(false);
  const [hasRevealedFlag, setHasRevealedFlag] = useState<boolean>(false);

  const loadCandidates = async () => {
    try {
      // 1. Setup READ-ONLY Provider directly connecting to the local node to completely bypass MetaMask cache bugs!
      const readProvider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
      const readContract = new ethers.Contract(require('../contracts/config').VOTING_CONTRACT_ADDRESS, require('../contracts/VotingABI.json'), readProvider);

      const count = await readContract.getCountCandidates();
      const loaded = [];
      for (let i = 1; i <= count; i++) {
        const c = await readContract.getCandidate(i);
        loaded.push({ id: Number(c[0]), name: c[1], party: c[2], votes: Number(c[3]) });
      }
      setCandidates(loaded);

      // Also quickly check if the current user has already cast/revealed a vote to clean up the UI
      if (account) {
        const voterData = await readContract.voters(account);
        setHasCommittedFlag(voterData[1]); // hasCommitted
        setHasRevealedFlag(voterData[2]); // hasRevealed
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCommitVote = async () => {
    if (!selectedCandidate || !votingContract) return;

    const commitPromise = new Promise(async (resolve, reject) => {
      try {
        const salt = Math.random().toString(36).substring(2, 15);
        const commitment = ethers.solidityPackedKeccak256(["uint256", "string"], [selectedCandidate, salt]);
        const tx = await votingContract.commitVote(commitment);
        await tx.wait(); // WAIT FOR CONFIRMATION FIRST!

        // ONLY permanently save the generated salt to LocalStorage after the blockchain mathematically locks it in.
        // Otherwise, if the user hits "Cancel" in MetaMask, the storage gets irreversibly corrupted!
        localStorage.setItem(`salt-${account}`, salt);
        localStorage.setItem(`candidate-${account}`, selectedCandidate.toString());

        resolve("Vote committed");
      } catch (err: any) {
        console.error(err);
        reject(err.reason || err.message);
      }
    });

    toast.promise(commitPromise, {
      loading: 'Generating salt and committing to the blockchain...',
      success: 'Vote securely committed!',
      error: (err) => `Commit failed: ${err}`,
    });
  };

  const handleRevealVote = async () => {
    if (!votingContract) return;

    const salt = localStorage.getItem(`salt-${account}`);
    const cId = localStorage.getItem(`candidate-${account}`);
    
    if (!salt || !cId) {
      toast.error('No local salt found. Cannot reveal vote.');
      return;
    }

    const revealPromise = new Promise(async (resolve, reject) => {
      try {
        const tx = await votingContract.revealVote(parseInt(cId), salt);
        await tx.wait();
        loadCandidates();
        resolve("Vote revealed");
      } catch (err: any) {
        console.error(err);
        reject(err.reason || err.message);
      }
    });

    toast.promise(revealPromise, {
      loading: 'Pushing salt to the blockchain for verification...',
      success: 'Vote successfully revealed and tallied!',
      error: (err) => `Reveal failed: ${err}`,
    });
  };

  const handleAdminStart = async () => {
    if (!votingContract) return;
    const p = new Promise(async (resolve, reject) => {
      try {
        const tx = await votingContract.startVotingSession();
        await tx.wait();
        refreshStatus();
        resolve(true);
      } catch (err: any) { reject(err.reason || err.message); }
    });
    toast.promise(p, { loading: 'Starting election...', success: 'Voting is live!', error: (e) => `Error: ${e}`});
  };

  const handleAdminEnd = async () => {
    if (!votingContract) return;
    const p = new Promise(async (resolve, reject) => {
      try {
        const tx = await votingContract.endVotingSession();
        await tx.wait();
        refreshStatus();
        resolve(true);
      } catch (err: any) { reject(err.reason || err.message); }
    });
    toast.promise(p, { loading: 'Stopping election...', success: 'Voting has ended!', error: (e) => `Error: ${e}`});
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 }
  };

  const isEnded = status === 'Ended';
  const highestVotes = isEnded && candidates.length > 0 ? Math.max(...candidates.map(c => c.votes)) : -1;

  return (
    <main className="max-w-4xl mx-auto p-8 relative min-h-screen">
      {isEnded && <Confetti width={width} height={height} numberOfPieces={200} recycle={false} />}
      
      <div className="absolute top-0 right-0 p-4">
        {!account ? (
          <button onClick={connectWallet} className="glass px-6 py-2 rounded-full text-cyan-400 font-bold hover:bg-slate-800 transition">
            Connect MetaMask
          </button>
        ) : (
          <div className="glass px-6 py-2 rounded-full text-green-400 flex items-center gap-2">
            <CheckCircle2 size={18} /> {account.slice(0,6)}...{account.slice(-4)}
          </div>
        )}
      </div>

      <header className="mb-12 mt-8">
        <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-4 tracking-tight">
          Decentralized Voting System 
        </h1>
        <p className="text-slate-400 font-mono">Advanced Commit-Reveal Architecture</p>
        <p className="text-pink-500 font-mono text-xs mt-2 border border-pink-500/30 inline-block p-1 rounded">Target Contract: {require('../contracts/config').VOTING_CONTRACT_ADDRESS}</p>
      </header>

      {/* Admin Panel */}
      <AnimatePresence>
        {isOwner && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-8">
            <div className="glass bg-slate-800/80 p-6 rounded-2xl border-purple-500/50 flex justify-between items-center">
              <div className="flex items-center gap-2 text-purple-400"><Settings /> <span className="font-bold tracking-widest text-sm">ADMIN CONTROL PANEL</span></div>
              <div className="flex gap-4">
                <button onClick={handleAdminStart} disabled={status !== 'Registering'} className="bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-400 disabled:opacity-30 px-4 py-2 rounded font-bold flex gap-2"><Play size={18} />Start Election</button>
                <button onClick={handleAdminEnd} disabled={status !== 'Voting'} className="bg-red-600/20 hover:bg-red-600/40 text-red-400 disabled:opacity-30 px-4 py-2 rounded font-bold flex gap-2"><SquareSquare size={18} /> End Election</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Status Header */}
      <div className="glass rounded-2xl p-6 mb-8 flex justify-between items-center bg-slate-800/50 overflow-hidden relative">
        <motion.div 
          className="absolute inset-y-0 bg-cyan-600/20 ring-1 ring-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)] rounded-lg pointer-events-none"
          initial={false}
          animate={{
            left: status === 'Registering' ? '2%' : status === 'Voting' ? '33.33%' : '66.66%',
            width: '31.33%'
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        />
        {['Registering', 'Voting', 'Ended'].map((s) => (
          <div key={s} className={`flex-1 text-center font-bold text-lg p-2 z-10 transition-colors duration-300 ${status === s ? 'text-white' : 'text-slate-600'}`}>
            {s} Phase
          </div>
        ))}
      </div>

      {error && (
        <div className="glass mb-8 p-4 border-red-500/50 text-red-400 rounded-lg flex gap-2 items-center">
          <AlertCircle /> {error}
        </div>
      )}

      {/* Main Panel Conditional Rendering */}
      {account && (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid gap-6 min-h-[400px]">
          {status === 'Registering' && (
            <motion.div variants={itemVariants} className="glass p-12 text-center rounded-2xl border-slate-700/50 flex flex-col items-center justify-center min-h-[400px]">
              <ShieldCheck className="mx-auto mb-6 text-slate-500" size={64} />
              <h2 className="text-3xl font-bold mb-3">Awaiting Election Start</h2>
              <p className="text-slate-400 max-w-md mx-auto">The electoral commission is currently preparing the ballots. Please wait for the voting phase to go live.</p>
            </motion.div>
          )}

          {status === 'Voting' && (
            <motion.div variants={itemVariants} className="glass p-8 rounded-2xl">
              <div className="flex items-center gap-3 mb-6">
                <Lock className="text-cyan-400" size={28} />
                <h2 className="text-2xl font-bold">Commit Your Vote</h2>
              </div>
              <div className="grid gap-4 mb-8">
                {candidates.map(c => (
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    key={c.id} 
                    onClick={() => setSelectedCandidate(c.id)}
                    className={`p-5 rounded-xl text-left border transition-all duration-300
                    ${selectedCandidate === c.id ? 'border-cyan-400 bg-cyan-900/40 shadow-[0_0_15px_rgba(34,211,238,0.2)]' : 'border-slate-700 bg-slate-800/50 hover:border-slate-500'}`}>
                    <div className="font-bold text-xl">{c.name}</div>
                    <div className="text-sm text-cyan-500/80 font-mono mt-1">{c.party}</div>
                  </motion.button>
                ))}
              </div>
              <motion.button 
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCommitVote}
                disabled={!selectedCandidate}
                className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-bold py-5 rounded-xl transition shadow-[0_0_20px_rgba(8,145,178,0.3)] text-lg tracking-wide">
                Cryptographically Commit Vote
              </motion.button>
            </motion.div>
          )}

          {status === 'Ended' && (
            <motion.div variants={itemVariants} className="glass p-8 rounded-2xl border-purple-500/30">
              <div className="flex items-center gap-3 mb-8">
                <Fingerprint className="text-purple-400" size={28} />
                <h2 className="text-2xl font-bold">Reveal Phase & Results</h2>
              </div>
              
              {(!hasCommittedFlag) ? (
                <div className="w-full bg-slate-800/50 border border-slate-700/50 p-5 rounded-xl font-bold mb-10 text-slate-500 text-center">
                  You did not cast a vote during the live election.
                </div>
              ) : hasRevealedFlag ? (
                <div className="w-full bg-slate-800/50 border border-green-500/30 p-5 rounded-xl font-bold mb-10 text-green-400 text-center shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                  Your cryptographic commitment has been successfully verified!
                </div>
              ) : (
                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} onClick={handleRevealVote} className="w-full bg-slate-800 hover:bg-slate-700 border border-purple-500/50 p-5 rounded-xl font-bold mb-10 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                  Submit Local Salt to Reveal Vote
                </motion.button>
              )}

              <div className="space-y-4">
                <h3 className="text-slate-400 mb-4 font-mono tracking-widest text-sm font-bold">LIVE IMMUTABLE TALLY</h3>
                {candidates.sort((a,b) => b.votes - a.votes).map(c => {
                  const isWinner = c.votes === highestVotes && c.votes > 0;
                  return (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={c.id} 
                      className={`flex justify-between items-center p-5 rounded-xl border transition-all duration-500 ${isWinner ? 'bg-green-900/20 border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.3)]' : 'bg-slate-800/50 border-slate-700/50'}`}>
                      <div>
                        <div className="font-bold text-lg flex items-center gap-2">{c.name} {isWinner && <span className="text-xs bg-green-500 text-black px-2 py-1 rounded font-black tracking-widest uppercase">Winner</span>}</div>
                        <div className="text-sm text-slate-500 mt-1">{c.party}</div>
                      </div>
                      <div className={`text-4xl font-black ${isWinner ? 'text-green-400' : 'text-slate-500'}`}>{c.votes}</div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </main>
  );
}

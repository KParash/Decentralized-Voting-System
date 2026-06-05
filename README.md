# Decentralized Voting System

A blockchain-based electronic voting system built on Ethereum using a **Commit-Reveal** cryptographic scheme. The system ensures tamper-proof, transparent, and anonymous voting through smart contracts deployed on a local Hardhat network with a modern Next.js frontend.

> Built as an MTech academic project at Dayananda Sagar University.

## 📸 Screenshots

### Admin Control Panel — Registering Phase
The admin (contract owner) can start and end elections. During the registering phase, candidates are prepared and voters wait for the election to begin.

![Admin Panel - Registering Phase](public/screenshot-admin-panel.png)

### Voting Phase — Commit Your Vote
Once the admin starts the election, voters can select a candidate and cryptographically commit their vote using a hash. The selected candidate is highlighted with a glowing cyan border.

![Voting Phase](public/screenshot-voting-phase.png)

### MetaMask Network Configuration
The Hardhat local blockchain network is added to MetaMask for interacting with the smart contract. The app auto-configures this when you click "Connect MetaMask".

![MetaMask Network Setup](public/screenshot-metamask-setup.png)

## ✨ Key Features

- **Commit-Reveal Voting** — Voters first submit a cryptographic hash (commit), then reveal their vote with a secret salt after the election ends. This prevents front-running and ensures ballot secrecy until the reveal phase.
- **Smart Contract State Machine** — The election progresses through three on-chain phases: `Registering → Voting → Ended`, controlled exclusively by the admin (contract owner).
- **Admin Control Panel** — The contract deployer gets an in-app admin panel to add candidates, start/end voting sessions, and monitor results in real-time.
- **MetaMask Integration** — Voters connect their MetaMask wallet to interact with the blockchain. The app auto-configures the Hardhat local network in MetaMask.
- **Live Immutable Tally** — After the reveal phase, the final vote counts are displayed directly from the blockchain with winner highlighting and confetti animation.
- **On-Chain Transparency** — Every vote commitment and reveal is permanently recorded as an Ethereum transaction, providing a fully auditable trail.

## 🛠 Tech Stack

| Layer        | Technology                                   |
| ------------ | -------------------------------------------- |
| Blockchain   | Solidity `0.8.20`, OpenZeppelin Contracts    |
| Framework    | Hardhat (compilation, testing, local node)   |
| Frontend     | Next.js 14, React 18, TypeScript             |
| Styling      | Tailwind CSS, Framer Motion animations       |
| Web3         | Ethers.js v6, MetaMask                       |
| Testing      | Chai, Hardhat Chai Matchers                  |

## 📋 Prerequisites

- **Node.js** (v18 or above)
- **MetaMask** browser extension
- **Git**

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/KParash/Decentralized-Voting-System.git
cd Decentralized-Voting-System
```

### 2. Install Dependencies

```bash
# Root (smart contracts & Hardhat)
npm install

# Frontend (Next.js)
cd frontend
npm install
cd ..
```

### 3. Start the Local Blockchain

```bash
npx hardhat node
```

This starts a local Ethereum node at `http://127.0.0.1:8545` with 20 pre-funded test accounts.

### 4. Deploy the Smart Contract

Open a **new terminal** in the project root:

```bash
npx hardhat run scripts/deployVoting.js --network localhost
```

This will:
- Deploy the `Voting` contract to the local Hardhat node
- Add 3 default candidates (Alice Matrix, Bob Syntax, Charlie Hash)
- Auto-generate the ABI and contract address config for the frontend

### 5. Start the Frontend

```bash
cd frontend
npm run dev
```

The app will be available at **http://localhost:3000**.

### 6. Configure MetaMask

1. Install the [MetaMask](https://metamask.io/download/) browser extension
2. Import a Hardhat test account using its private key (shown in the `npx hardhat node` terminal output)
3. The app will automatically add the Hardhat network to MetaMask when you click **Connect MetaMask**

> **Tip:** Use Account #0 (`0xf39F...2266`) to access the Admin Control Panel, as it is the contract deployer/owner.

## 🗳 How the Commit-Reveal Voting Works

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  REGISTERING    │ ──▶ │    VOTING        │ ──▶ │     ENDED       │
│                 │     │                  │     │                 │
│ Admin adds      │     │ Voters submit    │     │ Voters reveal   │
│ candidates      │     │ hashed votes     │     │ with salt       │
│                 │     │ (commit phase)   │     │ (reveal phase)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

1. **Commit Phase** — During the `Voting` phase, the voter selects a candidate. The app generates a random salt, computes `keccak256(candidateId, salt)`, and sends only this hash to the blockchain. The salt is stored locally in the browser.

2. **Reveal Phase** — After the admin ends the election (`Ended` phase), voters submit their original `candidateId` and `salt`. The contract verifies that `keccak256(candidateId, salt)` matches the stored commitment, then increments the candidate's vote count.

3. **Result** — The final tally is computed entirely on-chain and displayed in the UI with the winner highlighted.

## 📁 Project Structure

```
Decentralized-Voting-System/
├── contracts/
│   └── Voting.sol              # Main smart contract (commit-reveal voting)
├── scripts/
│   ├── deployVoting.js         # Hardhat deployment script
│   ├── checkContract.js        # Contract state inspection utility
│   └── testHash.js             # Hash verification utility
├── test/
│   └── VotingHardhat.test.js   # Automated test suite
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Main voting dashboard UI
│   │   │   ├── layout.tsx      # Root layout with providers
│   │   │   └── globals.css     # Global styles
│   │   ├── context/
│   │   │   └── Web3Context.tsx  # Wallet & contract state management
│   │   └── contracts/
│   │       ├── VotingABI.json   # Auto-generated contract ABI
│   │       └── config.ts       # Auto-generated contract address
│   ├── package.json
│   └── tailwind.config.ts
├── hardhat.config.js           # Hardhat configuration
├── package.json
└── README.md
```

## 🧪 Running Tests

```bash
npx hardhat test
```

This runs the full test suite covering:
- Contract deployment and ownership
- Candidate registration
- Workflow state transitions
- Commit and reveal vote mechanics
- Edge cases (double voting, invalid reveals, etc.)

## 📄 License

This project is licensed under the [MIT License](LICENSE).

## 👤 Author

**KParash**  
MTech,  Dayananda Sagar University

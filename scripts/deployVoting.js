const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contract with account:", deployer.address);

  const Voting = await ethers.getContractFactory("Voting");
  const voting = await Voting.deploy();
  await voting.waitForDeployment();

  const address = await voting.getAddress();
  console.log("Voting Contract deployed to:", address);

  console.log("Adding default candidates...");
  await voting.addCandidate("Alice Matrix", "Futurist Party");
  await voting.addCandidate("Bob Syntax", "Data Union");
  await voting.addCandidate("Charlie Hash", "Cypherpunks");
  console.log("Candidates added!");

  const config = `export const VOTING_CONTRACT_ADDRESS = "${address}";`;
  fs.writeFileSync('./frontend/src/contracts/config.ts', config);
  console.log("Saved deployed address to frontend config.");

  // Copy ABI
  const abi = require('../artifacts/contracts/Voting.sol/Voting.json').abi;
  fs.writeFileSync('./frontend/src/contracts/VotingABI.json', JSON.stringify(abi, null, 2));
  console.log("Copied ABI to frontend config.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

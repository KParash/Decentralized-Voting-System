const { ethers } = require("hardhat");
const { VOTING_CONTRACT_ADDRESS } = require("../frontend/src/contracts/config.ts");
const fs = require("fs");

async function main() {
  // Read the config address directly
  const fileContent = fs.readFileSync("./frontend/src/contracts/config.ts", "utf-8");
  const match = fileContent.match(/export const VOTING_CONTRACT_ADDRESS = "(0x[a-fA-F0-9]{40})";/);
  const address = match ? match[1] : null;

  if (!address) {
    console.log("No address found in config");
    return;
  }
  console.log("Checking address:", address);

  const provider = ethers.provider;
  const code = await provider.getCode(address);
  console.log("Code at address length:", code.length);

  if (code.length > 2) {
    const Voting = await ethers.getContractFactory("Voting");
    const voting = Voting.attach(address);
    try {
      const owner = await voting.owner();
      console.log("Owner is:", owner);
    } catch(err) {
      console.error("Error calling owner():", err);
    }
  } else {
    console.log("NO CONTRACT DEPLOYED AT THIS ADDRESS!");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

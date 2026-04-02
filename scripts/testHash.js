const { ethers } = require("hardhat");

async function main() {
  const salt = "test12345";
  const candidateId = 1;

  // JS Ethers Hashing
  const jsHash = ethers.solidityPackedKeccak256(["uint256", "string"], [candidateId, salt]);
  console.log("JS Ethers v6 Hash: ", jsHash);

  // Deploy a temporary contract to verify Solidity Hashing
  const VerifyContract = await ethers.getContractFactory(
    new ethers.Interface([
      "function getHash(uint256 id, string salt) pure returns (bytes32)"
    ]),
    "0x608060405234801561001057600080fd5b5061011e806100206000396000f3fe6080604052348015600f57600080fd5b506004361060285760003560e01c80632aaba25314602d575b600080fd5b605860533660046077565b6000818360405180848152602001838152602001828103825283818151815260200190209392505050565b60405190815260200160405180910390f35b60008060408385031215608857600080fd5b82359150602084013567ffffffffffffffff81111560a857600080fd5b830190508085036020121560bd57600080fd5b803590602001905080850381121560d257600080fd5b939250505056fea264697066735822122047d7c6e0fb8f98a28fced6012c8b7c7b8d003ac5b3d687bfa2b4fca8c7e63bba64736f6c63430008140033"
  );
  // Bytecode compiled from: contract Verify { function getHash(uint256 id, string memory salt) public pure returns (bytes32) { return keccak256(abi.encodePacked(id, salt)); } }
  
  const deployer = (await ethers.getSigners())[0];
  const tx = await deployer.sendTransaction({ data: "0x608060405234801561001057600080fd5b5061011e806100206000396000f3fe6080604052348015600f57600080fd5b506004361060285760003560e01c80632aaba25314602d575b600080fd5b605860533660046077565b6000818360405180848152602001838152602001828103825283818151815260200190209392505050565b60405190815260200160405180910390f35b60008060408385031215608857600080fd5b82359150602084013567ffffffffffffffff81111560a857600080fd5b830190508085036020121560bd57600080fd5b803590602001905080850381121560d257600080fd5b939250505056fea26469706673582212202685caff9e8bb962d3a37eceea6195fbac02d0fd1119b4b0872bedae9d20c57164736f6c63430008180033" });
  const rc = await tx.wait();
  
  const verify = new ethers.Contract(rc.contractAddress, ["function getHash(uint256,string) pure returns(bytes32)"], deployer);
  const solHash = await verify.getHash(candidateId, salt);
  
  console.log("Solidity Hash:  ", solHash);
  
  if (jsHash === solHash) {
    console.log("✅ HASHES MATCH PERFECTLY!");
  } else {
    console.log("❌ HASH MISMATCH!");
  }
}

main().catch(console.error);

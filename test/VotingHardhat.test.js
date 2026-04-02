const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Voting Contract Commits and Reveals - Gas Estimation", function () {
  let voting;
  let owner;
  let addr1;
  let addr2;
  let addr3;

  before(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();
  });

  it("Should deploy the Voting contract", async function () {
    const VotingFactory = await ethers.getContractFactory("Voting");
    voting = await VotingFactory.deploy();
    await voting.waitForDeployment();
  });

  it("Admin adds candidates and moves state from Registering to Voting", async function () {
    // Add two imaginary candidates for our voters
    await voting.connect(owner).addCandidate("Alice", "Blockchain Party");
    await voting.connect(owner).addCandidate("Bob", "Crypto Party");

    // Move state to Voting
    await voting.connect(owner).startVotingSession();
    expect(await voting.status()).to.equal(1n); // 1 = WorkflowStatus.Voting
  });

  it("3 MetaMask accounts commit their votes (Commitment Phase)", async function () {
    // Generate hashed commitments
    // Format: keccak256(abi.encodePacked(candidateId, salt))
    const candidateId1 = 1; // votes for Alice
    const salt1 = "User1RandomSecret";
    const commit1 = ethers.solidityPackedKeccak256(["uint256", "string"], [candidateId1, salt1]);
    
    const candidateId2 = 2; // votes for Bob
    const salt2 = "mySecretSalt2xyz";
    const commit2 = ethers.solidityPackedKeccak256(["uint256", "string"], [candidateId2, salt2]);

    const candidateId3 = 1; // votes for Alice
    const salt3 = "anotherSalt3123";
    const commit3 = ethers.solidityPackedKeccak256(["uint256", "string"], [candidateId3, salt3]);

    await voting.connect(addr1).commitVote(commit1);
    await voting.connect(addr2).commitVote(commit2);
    await voting.connect(addr3).commitVote(commit3);

    expect(await voting.connect(addr1).checkCommitted()).to.be.true;
    expect(await voting.connect(addr2).checkCommitted()).to.be.true;
    expect(await voting.connect(addr3).checkCommitted()).to.be.true;
  });

  it("Admin moves state from Voting to Ended", async function () {
    await voting.connect(owner).endVotingSession();
    expect(await voting.status()).to.equal(2n); // 2 = WorkflowStatus.Ended
  });

  it("Accounts reveal their votes and tallying is validated (Reveal Phase)", async function () {
    await voting.connect(addr1).revealVote(1, "User1RandomSecret");
    await voting.connect(addr2).revealVote(2, "mySecretSalt2xyz");
    await voting.connect(addr3).revealVote(1, "anotherSalt3123");

    expect(await voting.connect(addr1).checkRevealed()).to.be.true;
    expect(await voting.connect(addr2).checkRevealed()).to.be.true;
    expect(await voting.connect(addr3).checkRevealed()).to.be.true;

    // Check Alice (Candidate 1) vote count
    const candidate1 = await voting.getCandidate(1);
    expect(candidate1[3]).to.equal(2n); // 2 votes

    // Check Bob (Candidate 2) vote count
    const candidate2 = await voting.getCandidate(2);
    expect(candidate2[3]).to.equal(1n); // 1 vote
  });
});

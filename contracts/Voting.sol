// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract Voting is Ownable {
    enum WorkflowStatus { Registering, Voting, Ended }
    
    WorkflowStatus public status;

    struct Candidate {
        uint id;
        string name;
        string party; 
        uint voteCount;
    }

    struct Voter {
        bytes32 commitment;
        bool hasCommitted;
        bool hasRevealed;
    }

    mapping (uint => Candidate) public candidates;
    mapping (address => Voter) public voters;

    uint public countCandidates;

    // Optional event declarations
    event WorkflowStatusChange(WorkflowStatus previousStatus, WorkflowStatus newStatus);
    event CandidateAdded(uint candidateId);
    event VoteCommitted(address voter);
    event VoteRevealed(address voter, uint candidateId);

    modifier atStage(WorkflowStatus _stage) {
        require(status == _stage, "Invalid workflow status");
        _;
    }

    // Since OpenZeppelin 5.x, Ownable takes an initialOwner argument in constructor
    constructor() Ownable(msg.sender) {
        status = WorkflowStatus.Registering;
    }

    function addCandidate(string memory name, string memory party) 
        public 
        onlyOwner 
        atStage(WorkflowStatus.Registering) 
        returns(uint) 
    {
        countCandidates++;
        candidates[countCandidates] = Candidate(countCandidates, name, party, 0);
        emit CandidateAdded(countCandidates);
        return countCandidates;
    }
    
    // --- State Machine Transitions ---
    function startVotingSession() public onlyOwner atStage(WorkflowStatus.Registering) {
        status = WorkflowStatus.Voting;
        emit WorkflowStatusChange(WorkflowStatus.Registering, WorkflowStatus.Voting);
    }
    
    function endVotingSession() public onlyOwner atStage(WorkflowStatus.Voting) {
        status = WorkflowStatus.Ended;
        emit WorkflowStatusChange(WorkflowStatus.Voting, WorkflowStatus.Ended);
    }

    // --- Voting Mechanics ---
    function commitVote(bytes32 _hashedVote) public atStage(WorkflowStatus.Voting) {
        require(!voters[msg.sender].hasCommitted, "Voter has already committed");
        
        voters[msg.sender].commitment = _hashedVote;
        voters[msg.sender].hasCommitted = true;
        
        emit VoteCommitted(msg.sender);
    }
    
    function revealVote(uint256 _candidateId, string memory _salt) public atStage(WorkflowStatus.Ended) {
        require(voters[msg.sender].hasCommitted, "Voter has not committed a vote");
        require(!voters[msg.sender].hasRevealed, "Voter has already revealed their vote");
        require(_candidateId > 0 && _candidateId <= countCandidates, "Invalid candidate ID");
        
        bytes32 expectedHash = keccak256(abi.encodePacked(_candidateId, _salt));
        require(expectedHash == voters[msg.sender].commitment, "Vote hash does not match commitment");
        
        voters[msg.sender].hasRevealed = true;
        candidates[_candidateId].voteCount++;
        
        emit VoteRevealed(msg.sender, _candidateId);
    }
    
    // --- Getters ---
    function checkCommitted() public view returns(bool) {
        return voters[msg.sender].hasCommitted;
    }
    
    function checkRevealed() public view returns(bool) {
        return voters[msg.sender].hasRevealed;
    }
       
    function getCountCandidates() public view returns(uint) {
        return countCandidates;
    }

    function getCandidate(uint candidateID) public view returns (uint, string memory, string memory, uint) {
        return (
            candidateID, 
            candidates[candidateID].name, 
            candidates[candidateID].party, 
            candidates[candidateID].voteCount
        );
    }
}

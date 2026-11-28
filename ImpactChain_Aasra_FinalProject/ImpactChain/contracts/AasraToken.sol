// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// The version is pinned so Remix does not silently use a newer major release.
import {ERC20} from "@openzeppelin/contracts@5.4.0/token/ERC20/ERC20.sol";

/**
 * @title AasraToken
 * @notice Educational ERC-20 demonstration token with no monetary value.
 *         The full 100,000 AAS supply is held by the token contract initially.
 *         Each distinct wallet address can claim 100 AAS at most once.
 */
contract AasraToken is ERC20 {
    uint256 public constant INITIAL_SUPPLY = 100_000 * 10 ** 18;
    uint256 public constant CLAIM_AMOUNT = 100 * 10 ** 18;

    mapping(address => bool) public hasClaimed;

    event TokensClaimed(address indexed claimant, uint256 amount);

    constructor() ERC20("Aasra", "AAS") {
        _mint(address(this), INITIAL_SUPPLY);
    }

    function claimTokens() external {
        require(!hasClaimed[msg.sender], "AAS: already claimed");
        require(balanceOf(address(this)) >= CLAIM_AMOUNT, "AAS: claim reserve empty");

        // Update before the transfer. This is a standard ERC-20 transfer,
        // not an external callback to an arbitrary receiver.
        hasClaimed[msg.sender] = true;
        _transfer(address(this), msg.sender, CLAIM_AMOUNT);
        emit TokensClaimed(msg.sender, CLAIM_AMOUNT);
    }
}

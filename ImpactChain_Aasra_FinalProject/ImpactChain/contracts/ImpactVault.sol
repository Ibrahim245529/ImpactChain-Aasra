// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts@5.4.0/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts@5.4.0/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts@5.4.0/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts@5.4.0/utils/ReentrancyGuard.sol";

/**
 * @title ImpactVault
 * @notice Holds AAS donations for exactly five educational demo campaigns.
 *         The owner may release each campaign's available donations only to
 *         its immutable recipient address and must give a public explanation.
 *         Donations are final. There is no refund feature.
 *
 * @dev This records token flows, NOT proof of real-world charitable spending.
 */
contract ImpactVault is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint8 public constant CAMPAIGN_COUNT = 5;
    IERC20 public immutable token;

    struct Campaign {
        uint256 goal;
        uint256 totalDonated;
        uint256 totalReleased;
        address recipient;
    }

    mapping(uint8 => Campaign) private campaigns;
    mapping(address => uint256) private donorTotals;
    mapping(address => uint8) private causesSupported;
    mapping(address => mapping(uint8 => uint256)) private donorCampaignTotals;

    event Donated(address indexed donor, uint8 indexed campaignId, uint256 amount);
    event FundsReleased(
        uint8 indexed campaignId,
        address indexed recipient,
        uint256 amount,
        string explanation
    );

    /**
     * @param token_ Address of the deployed AasraToken contract.
     * @param recipients Five nonzero recipient wallets, in campaign ID order:
     *        0 Roshni, 1 Sehat, 2 Rahat, 3 Dastarkhwan, 4 Meher Paws.
     */
    constructor(address token_, address[5] memory recipients) Ownable(msg.sender) {
        require(token_ != address(0) && token_.code.length > 0, "Vault: invalid token");
        token = IERC20(token_);

        for (uint8 i = 0; i < CAMPAIGN_COUNT; i++) {
            require(recipients[i] != address(0), "Vault: zero recipient");
            require(recipients[i] != address(this), "Vault: vault cannot receive release");
            require(recipients[i] != token_, "Vault: invalid recipient");
        }

        campaigns[0] = Campaign(200 * 10 ** 18, 0, 0, recipients[0]);
        campaigns[1] = Campaign(300 * 10 ** 18, 0, 0, recipients[1]);
        campaigns[2] = Campaign(250 * 10 ** 18, 0, 0, recipients[2]);
        campaigns[3] = Campaign(150 * 10 ** 18, 0, 0, recipients[3]);
        campaigns[4] = Campaign(100 * 10 ** 18, 0, 0, recipients[4]);
    }

    function donate(uint8 campaignId, uint256 amount) external nonReentrant {
        require(campaignId < CAMPAIGN_COUNT, "Vault: invalid campaign");
        require(amount > 0, "Vault: amount must be positive");

        Campaign storage c = campaigns[campaignId];

        // Record balances before transferring tokens to defend against
        // unexpected token behavior. SafeERC20 reverts if transfer fails.
        if (donorCampaignTotals[msg.sender][campaignId] == 0) {
            causesSupported[msg.sender] += 1;
        }
        donorCampaignTotals[msg.sender][campaignId] += amount;
        donorTotals[msg.sender] += amount;
        c.totalDonated += amount;

        token.safeTransferFrom(msg.sender, address(this), amount);
        emit Donated(msg.sender, campaignId, amount);
    }

    function releaseFunds(
        uint8 campaignId,
        uint256 amount,
        string calldata explanation
    ) external onlyOwner nonReentrant {
        require(campaignId < CAMPAIGN_COUNT, "Vault: invalid campaign");
        require(amount > 0, "Vault: amount must be positive");
        uint256 reasonBytes = bytes(explanation).length;
        require(reasonBytes >= 3 && reasonBytes <= 160, "Vault: explanation 3-160 bytes");

        Campaign storage c = campaigns[campaignId];
        require(amount <= c.totalDonated - c.totalReleased, "Vault: insufficient campaign funds");

        c.totalReleased += amount;
        token.safeTransfer(c.recipient, amount);
        emit FundsReleased(campaignId, c.recipient, amount, explanation);
    }

    function getCampaignStats(uint8 campaignId)
        external view
        returns (uint256 goal, uint256 donated, uint256 held, uint256 released, address recipient)
    {
        require(campaignId < CAMPAIGN_COUNT, "Vault: invalid campaign");
        Campaign storage c = campaigns[campaignId];
        return (c.goal, c.totalDonated, c.totalDonated - c.totalReleased, c.totalReleased, c.recipient);
    }

    function getDonorStats(address donor)
        external view returns (uint256 donated, uint8 supportedCauses)
    {
        return (donorTotals[donor], causesSupported[donor]);
    }

    function getDonorCampaignTotal(address donor, uint8 campaignId)
        external view returns (uint256 amount)
    {
        require(campaignId < CAMPAIGN_COUNT, "Vault: invalid campaign");
        return donorCampaignTotals[donor][campaignId];
    }

    // Disallow accidental renunciation of admin ownership; it would leave
    // all future vault releases inaccessible forever.
    function renounceOwnership() public override onlyOwner {
        revert("Vault: ownership cannot be renounced");
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AasraToken} from "../contracts/AasraToken.sol";
import {ImpactVault} from "../contracts/ImpactVault.sol";

/**
 * Optional Remix VM test runner. Deploy ImpactChainSelfTest in Remix VM,
 * then call runAll(). It returns true if all assertions succeed.
 *
 * Not intended for deployment to Sepolia.
 */
contract DemoActor {
    function claim(AasraToken token) external {
        token.claimTokens();
    }

    function approve(AasraToken token, address spender) external {
        token.approve(spender, 100 * 10 ** 18);
    }

    function donate(ImpactVault vault, uint8 campaign, uint256 amount) external {
        vault.donate(campaign, amount);
    }

    function release(ImpactVault vault, uint8 campaign, uint256 amount) external {
        vault.releaseFunds(campaign, amount, "Unauthorized release attempt");
    }
}

contract ImpactChainSelfTest {
    uint256 private constant ONE = 10 ** 18;

    function runAll() external returns (bool) {
        AasraToken token = new AasraToken();
        address[5] memory recipients = [
            address(0x1001), address(0x1002), address(0x1003),
            address(0x1004), address(0x1005)
        ];
        ImpactVault vault = new ImpactVault(address(token), recipients);
        DemoActor alice = new DemoActor();
        DemoActor bob = new DemoActor();

        require(token.totalSupply() == 100_000 * ONE, "Wrong fixed supply");
        require(token.balanceOf(address(token)) == 100_000 * ONE, "Wrong claim reserve");
        alice.claim(token);
        bob.claim(token);
        require(token.balanceOf(address(alice)) == 100 * ONE, "Claim not received");
        require(token.hasClaimed(address(alice)), "Claim not recorded");

        try alice.claim(token) {
            revert("Second claim should revert");
        } catch {}

        alice.approve(token, address(vault));
        bob.approve(token, address(vault));
        alice.donate(vault, 0, 25 * ONE);
        alice.donate(vault, 3, 15 * ONE);
        bob.donate(vault, 0, 10 * ONE);

        (uint256 total, uint8 causes) = vault.getDonorStats(address(alice));
        require(total == 40 * ONE && causes == 2, "Donor stats incorrect");
        require(vault.getDonorCampaignTotal(address(alice), 0) == 25 * ONE, "Cause total incorrect");

        (uint256 goal, uint256 donated, uint256 held, uint256 released, address recipient) =
            vault.getCampaignStats(0);
        require(goal == 200 * ONE && donated == 35 * ONE, "Campaign stats incorrect");
        require(held == 35 * ONE && released == 0 && recipient == recipients[0], "Vault stats incorrect");

        try alice.release(vault, 0, 5 * ONE) {
            revert("Non-admin release should revert");
        } catch {}

        try vault.releaseFunds(0, 36 * ONE, "Too large") {
            revert("Over-release should revert");
        } catch {}

        vault.releaseFunds(0, 20 * ONE, "Books and school supplies");
        (, donated, held, released, ) = vault.getCampaignStats(0);
        require(donated == 35 * ONE && held == 15 * ONE && released == 20 * ONE, "Release accounting incorrect");
        require(token.balanceOf(recipients[0]) == 20 * ONE, "Recipient transfer incorrect");

        try vault.renounceOwnership() {
            revert("Renounce ownership should revert");
        } catch {}

        return true;
    }
}

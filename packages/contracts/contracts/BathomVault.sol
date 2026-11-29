// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {TickMath} from "./lib/TickMath.sol";

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function approve(address, uint256) external returns (bool);
}
interface IPool {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function fee() external view returns (uint24);
}
interface IFeed {
    function latestRoundData() external view returns (uint80, int256 answer, uint256, uint256 updatedAt, uint80);
}
interface INPM {
    struct MintParams {
        address token0; address token1; uint24 fee; int24 tickLower; int24 tickUpper;
        uint256 amount0Desired; uint256 amount1Desired; uint256 amount0Min; uint256 amount1Min;
        address recipient; uint256 deadline;
    }
    struct DecParams { uint256 tokenId; uint128 liquidity; uint256 amount0Min; uint256 amount1Min; uint256 deadline; }
    struct CollectParams { uint256 tokenId; address recipient; uint128 amount0Max; uint128 amount1Max; }
    function mint(MintParams calldata) external returns (uint256 tokenId, uint128 liquidity, uint256 a0, uint256 a1);
    function decreaseLiquidity(DecParams calldata) external returns (uint256, uint256);
    function collect(CollectParams calldata) external returns (uint256, uint256);
    function burn(uint256) external;
    function positions(uint256) external view returns (uint96, address, address, address, uint24, int24, int24, uint128 liquidity, uint256, uint256, uint128, uint128);
}

/// Throwaway spike. Assumes pool token0 has 18 decimals, token1 6 decimals, feed 8 decimals.
contract BathomVault {
    error NotOwner(); error NotOperator(); error Paused(); error StaleOracle(); error BadPrice();
    error BandTooWide(uint256 widthTicks, uint256 maxTicks);
    error CenterOffOracle(uint256 devBps, uint256 maxBps);
    error NotionalTooHigh(uint256 usd6, uint256 max);
    error BadTicks();

    struct Mandate {
        address pool;
        uint16 maxWidthBps;           // max (tickUpper - tickLower); 1 tick ~ 1 bp of price, so 400 = ~4% total band (~+-2%)
        uint16 maxCenterDeviationBps; // max |band-center price - APRO price| in bps of price
        uint32 maxStaleness;          // seconds
        uint256 maxNotionalUsd;       // 6 decimals, value of desired amounts at APRO price
    }

    INPM public immutable npm;
    IFeed public immutable feed;
    address public owner;
    address public operator;
    bool public paused;
    uint256 public tokenId;
    Mandate public mandate;

    constructor(address _npm, address _feed, address _operator, Mandate memory m) {
        npm = INPM(_npm); feed = IFeed(_feed); owner = msg.sender; operator = _operator; mandate = m;
    }

    modifier onlyOwner() { if (msg.sender != owner) revert NotOwner(); _; }

    function rebalance(
        int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired,
        uint256 amount0Min, uint256 amount1Min
    ) external returns (uint256 id, uint128 liq) {
        if (msg.sender != operator) revert NotOperator();
        if (paused) revert Paused();
        Mandate memory m = mandate;
        (uint256 price8, ) = _price(m.maxStaleness);
        _check(m, price8, tickLower, tickUpper, amount0Desired, amount1Desired);
        _exit();
        address t0 = IPool(m.pool).token0(); address t1 = IPool(m.pool).token1();
        IERC20(t0).approve(address(npm), amount0Desired);
        IERC20(t1).approve(address(npm), amount1Desired);
        (id, liq,,) = npm.mint(INPM.MintParams(t0, t1, IPool(m.pool).fee(), tickLower, tickUpper,
            amount0Desired, amount1Desired, amount0Min, amount1Min, address(this), block.timestamp));
        tokenId = id;
    }

    function pause() external onlyOwner { _exit(); paused = true; }
    function unpause() external onlyOwner { paused = false; }
    function setOperator(address o) external onlyOwner { operator = o; }

    function withdraw(address token, uint256 amount) external onlyOwner { IERC20(token).transfer(owner, amount); }

    function _exit() internal {
        uint256 id = tokenId;
        if (id == 0) return;
        (,,,,,,, uint128 liq,,,,) = npm.positions(id);
        if (liq > 0) npm.decreaseLiquidity(INPM.DecParams(id, liq, 0, 0, block.timestamp));
        npm.collect(INPM.CollectParams(id, address(this), type(uint128).max, type(uint128).max));
        npm.burn(id);
        tokenId = 0;
    }

    function _price(uint32 maxStale) internal view returns (uint256 p, uint256 upd) {
        (, int256 a,, uint256 u,) = feed.latestRoundData();
        if (a <= 0) revert BadPrice();
        if (block.timestamp > u + maxStale) revert StaleOracle();
        return (uint256(a), u);
    }

    function _check(Mandate memory m, uint256 p8, int24 lo, int24 hi, uint256 a0, uint256 a1) internal pure {
        if (lo >= hi) revert BadTicks();
        uint256 w = uint256(int256(hi) - int256(lo));
        if (w > m.maxWidthBps) revert BandTooWide(w, m.maxWidthBps);
        // oracle price as sqrtPriceX96: raw price = p8 * 1e6 / (1e8 * 1e18) => p8 / 1e20; sqrt(p8 * 2^192 / 1e20)
        uint256 sqrtO = _sqrt((p8 << 192) / 1e20);
        uint256 sqrtC = TickMath.getSqrtRatioAtTick(int24((int256(lo) + int256(hi)) / 2));
        uint256 diff = sqrtC > sqrtO ? sqrtC - sqrtO : sqrtO - sqrtC;
        uint256 dev = diff * 2e4 / sqrtO; // price ~ sqrt^2 so price dev ~ 2x sqrt dev
        if (dev > m.maxCenterDeviationBps) revert CenterOffOracle(dev, m.maxCenterDeviationBps);
        uint256 usd6 = a0 * p8 / 1e20 + a1;
        if (usd6 > m.maxNotionalUsd) revert NotionalTooHigh(usd6, m.maxNotionalUsd);
    }

    function _sqrt(uint256 x) internal pure returns (uint256 z) {
        if (x == 0) return 0;
        z = x; uint256 y = (x + 1) / 2;
        while (y < z) { z = y; y = (x / y + y) / 2; }
    }
}

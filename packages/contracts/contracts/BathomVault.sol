// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {TickMath} from "./lib/TickMath.sol";
import {FullMath} from "./lib/FullMath.sol";

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function approve(address, uint256) external returns (bool);
}
interface IPool {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function fee() external view returns (uint24);
    function tickSpacing() external view returns (int24);
    function observe(uint32[] calldata secondsAgos) external view returns (int56[] memory, uint160[] memory);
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

/// Holds a client mandate: the operator may only rebalance a concentrated-liquidity position inside it.
/// token1 must be the USD token (6 decimals): notional and value are token1 units.
contract BathomVault {
    error NotOwner(); error NotOperator(); error Paused(); error BadTicks(); error BadMandate();
    error BandTooWide(uint256 widthTicks, uint256 maxTicks);
    error CenterOffReference(uint256 devBps, uint256 maxBps);
    error NotionalTooHigh(uint256 usd6, uint256 max);
    error TwapUnavailable();
    error SwapTooLarge(uint256 usd6, uint256 max);
    error SwapCooldown(uint256 blocksLeft);
    error PriceTooFarFromReference(uint256 devBps, uint256 maxBps);
    error SwapSlippage();
    error NotTripped(uint256 value, uint256 threshold);

    struct Mandate {
        uint16 maxWidthTicks;
        uint16 maxCenterDevBps;
        uint32 twapWindow;
        uint256 maxNotionalUsd;
        uint256 maxSwapUsd;
        uint16 maxSwapDevBps;
        uint32 swapCooldownBlocks;
        uint16 stopLossBps;
    }

    event Rebalanced(uint256 tokenId, int24 lo, int24 hi, uint256 a0, uint256 a1, bytes32 reasonHash);

    uint16 public constant MAX_WIDTH_TICKS = 1000;
    uint256 public constant MAX_NOTIONAL_USD = 1000e6;
    uint256 private constant Q96 = 1 << 96;

    INPM public immutable npm;
    IPool public immutable pool;
    address public immutable token0;
    address public immutable token1;
    int24 public immutable tickSpacing;
    address public owner;
    address public operator;
    bool public paused;
    uint256 public tokenId;
    Mandate public mandate;

    constructor(address _npm, address _pool, address _operator, Mandate memory m) {
        if (m.maxWidthTicks > MAX_WIDTH_TICKS || m.maxNotionalUsd > MAX_NOTIONAL_USD) revert BadMandate();
        npm = INPM(_npm); pool = IPool(_pool); owner = msg.sender; operator = _operator; mandate = m;
        token0 = IPool(_pool).token0(); token1 = IPool(_pool).token1(); tickSpacing = IPool(_pool).tickSpacing();
    }

    modifier onlyOwner() { if (msg.sender != owner) revert NotOwner(); _; }

    function rebalance(
        int24 lo, int24 hi, uint256 a0, uint256 a1, uint256 min0, uint256 min1, bytes32 reasonHash
    ) external {
        if (msg.sender != operator) revert NotOperator();
        if (paused) revert Paused();
        (uint160 sqrtRef,) = referencePrice();
        _check(mandate, sqrtRef, lo, hi, a0, a1);
        _exit();
        IERC20(token0).approve(address(npm), a0);
        IERC20(token1).approve(address(npm), a1);
        (uint256 id,, uint256 used0, uint256 used1) = npm.mint(INPM.MintParams(token0, token1, pool.fee(), lo, hi,
            a0, a1, min0, min1, address(this), block.timestamp));
        tokenId = id;
        emit Rebalanced(id, lo, hi, used0, used1, reasonHash);
    }

    function pause() external onlyOwner { _exit(); paused = true; }
    function unpause() external onlyOwner { paused = false; }
    function setOperator(address o) external onlyOwner { operator = o; }

    function withdraw(address token, uint256 amount) external onlyOwner { IERC20(token).transfer(owner, amount); }

    /// Mean tick over the TWAP window; reverts when the pool's observations do not reach back that far.
    function referencePrice() public view returns (uint160 sqrtX96, int24 tick) {
        int56 w = int56(uint56(mandate.twapWindow));
        uint32[] memory ago = new uint32[](2);
        ago[0] = mandate.twapWindow;
        try pool.observe(ago) returns (int56[] memory tc, uint160[] memory) {
            int56 d = tc[1] - tc[0];
            tick = int24(d / w);
            if (d < 0 && d % w != 0) tick--; // round toward negative infinity, as Uniswap's OracleLibrary
        } catch {
            revert TwapUnavailable();
        }
        sqrtX96 = TickMath.getSqrtRatioAtTick(tick);
    }

    /// Idle balances plus position amounts, in token1 units at the reference price.
    function value() public view returns (uint256 usd6) {
        (uint160 sqrtRef,) = referencePrice();
        uint256 a0 = IERC20(token0).balanceOf(address(this));
        usd6 = IERC20(token1).balanceOf(address(this));
        if (tokenId != 0) {
            (,,,,, int24 lo, int24 hi, uint128 liq,,,,) = npm.positions(tokenId);
            uint256 sa = TickMath.getSqrtRatioAtTick(lo);
            uint256 sb = TickMath.getSqrtRatioAtTick(hi);
            uint256 p = sqrtRef < sa ? sa : sqrtRef > sb ? sb : sqrtRef; // outside the band the position is all one token
            a0 += FullMath.mulDiv(uint256(liq) << 96, sb - p, sb) / p;
            usd6 += FullMath.mulDiv(liq, p - sa, Q96);
        }
        usd6 += _toUsd(a0, sqrtRef);
    }

    function _toUsd(uint256 amount0, uint256 sqrtP) internal pure returns (uint256) {
        return FullMath.mulDiv(FullMath.mulDiv(amount0, sqrtP, Q96), sqrtP, Q96);
    }

    function _exit() internal {
        uint256 id = tokenId;
        if (id == 0) return;
        (,,,,,,, uint128 liq,,,,) = npm.positions(id);
        if (liq > 0) npm.decreaseLiquidity(INPM.DecParams(id, liq, 0, 0, block.timestamp));
        npm.collect(INPM.CollectParams(id, address(this), type(uint128).max, type(uint128).max));
        npm.burn(id);
        tokenId = 0;
    }

    function _check(Mandate memory m, uint160 sqrtRef, int24 lo, int24 hi, uint256 a0, uint256 a1) internal view {
        if (lo >= hi) revert BadTicks();
        uint256 w = uint256(int256(hi) - int256(lo));
        if (w > m.maxWidthTicks) revert BandTooWide(w, m.maxWidthTicks);
        if (lo % tickSpacing != 0 || hi % tickSpacing != 0) revert BadTicks();
        uint256 sqrtC = TickMath.getSqrtRatioAtTick(int24((int256(lo) + int256(hi)) / 2));
        uint256 diff = sqrtC > sqrtRef ? sqrtC - sqrtRef : sqrtRef - sqrtC;
        uint256 dev = diff * 2e4 / sqrtRef; // price ~ sqrt^2 so price dev ~ 2x sqrt dev
        if (dev > m.maxCenterDevBps) revert CenterOffReference(dev, m.maxCenterDevBps);
        uint256 usd6 = _toUsd(a0, sqrtRef) + a1;
        if (usd6 > m.maxNotionalUsd) revert NotionalTooHigh(usd6, m.maxNotionalUsd);
    }
}

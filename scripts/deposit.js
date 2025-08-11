const hre = require("hardhat");
const ENTRY_POINT_ADDRESS = process.env.ENTRY_POINT_ADDRESS;
const PAYMASTER_ADDRESS = "0x217e5e4cC78D4cd5E3f33e7bAE97809219Fb1bEA";

async function main() {
  const entryPoint = await hre.ethers.getContractAt(
    "EntryPoint",
    ENTRY_POINT_ADDRESS
  );

  await entryPoint.depositTo(PAYMASTER_ADDRESS, { value: hre.ethers.parseEther("0.05") });

  console.log("Deposit completed");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

const hre = require("hardhat");

async function main() {
  const AccountFactory = await hre.ethers.deployContract("AccountFactory");
  await AccountFactory.waitForDeployment();
  console.log("AccountFactory deployed to:", AccountFactory.target);

  const Paymaster = await hre.ethers.deployContract("Paymaster");
  await Paymaster.waitForDeployment();
  console.log("Paymaster deployed to:", Paymaster.target);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

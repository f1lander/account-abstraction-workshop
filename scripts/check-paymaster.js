const hre = require("hardhat");

const PAYMASTER_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const ENTRY_POINT_ADDRESS = process.env.ENTRY_POINT_ADDRESS;

async function main() {
  console.log("=== Paymaster Balance Check ===");
  
  // Check paymaster contract balance
  const paymasterBalance = await hre.ethers.provider.getBalance(PAYMASTER_ADDRESS);
  console.log("Paymaster contract balance:", hre.ethers.formatEther(paymasterBalance), "ETH");
  
  // Check EntryPoint balance for paymaster
  const entryPoint = await hre.ethers.getContractAt("EntryPoint", ENTRY_POINT_ADDRESS);
  const entryPointBalance = await entryPoint.balanceOf(PAYMASTER_ADDRESS);
  console.log("EntryPoint balance for paymaster:", hre.ethers.formatEther(entryPointBalance), "ETH");
  
  // Check if paymaster contract exists
  const paymasterCode = await hre.ethers.provider.getCode(PAYMASTER_ADDRESS);
  console.log("Paymaster contract exists:", paymasterCode !== "0x");
  console.log("Paymaster code length:", paymasterCode.length);
  
  // Try to get paymaster info if it's a contract
  if (paymasterCode !== "0x") {
    try {
      const Paymaster = await hre.ethers.getContractAt("Paymaster", PAYMASTER_ADDRESS);
      console.log("Successfully connected to Paymaster contract");
    } catch (error) {
      console.log("Could not connect to Paymaster contract:", error.message);
    }
  }
  
  // Check signer balance
  const [signer] = await hre.ethers.getSigners();
  const signerBalance = await hre.ethers.provider.getBalance(await signer.getAddress());
  console.log("Signer balance:", hre.ethers.formatEther(signerBalance), "ETH");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

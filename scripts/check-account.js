const hre = require("hardhat");

const FACTORY_NONCE = 1;
const FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const ENTRY_POINT_ADDRESS = process.env.ENTRY_POINT_ADDRESS;

async function main() {
  const entryPoint = await hre.ethers.getContractAt(
    "EntryPoint",
    ENTRY_POINT_ADDRESS
  );

  const sender = await hre.ethers.getCreateAddress({
    from: FACTORY_ADDRESS,
    nonce: FACTORY_NONCE,
  });

  console.log("=== Account Status Check ===");
  console.log("Factory Address:", FACTORY_ADDRESS);
  console.log("Computed Sender Address:", sender);
  
  // Check if account exists
  const code = await hre.ethers.provider.getCode(sender);
  const accountExists = code !== "0x";
  console.log("Account exists:", accountExists);
  
  if (accountExists) {
    console.log("Account code length:", code.length);
    
    // Try to get account info
    try {
      const Account = await hre.ethers.getContractAt("Account", sender);
      const count = await Account.count();
      const owner = await Account.owner();
      console.log("Account count:", count.toString());
      console.log("Account owner:", owner);
    } catch (error) {
      console.log("Could not read account data:", error.message);
    }
  }
  
  // Check nonce
  try {
    const nonce = await entryPoint.getNonce(sender, 0);
    console.log("Account nonce:", nonce.toString());
  } catch (error) {
    console.log("Could not get nonce:", error.message);
  }
  
  // Check factory nonce
  try {
    const factoryNonce = await hre.ethers.provider.getTransactionCount(FACTORY_ADDRESS);
    console.log("Factory nonce:", factoryNonce);
  } catch (error) {
    console.log("Could not get factory nonce:", error.message);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

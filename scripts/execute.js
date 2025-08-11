const hre = require("hardhat");

const FACTORY_ADDRESS = "0x56e4dD292b5d19e3B3C264cE8d3cdF077fda69bD";
const ENTRY_POINT_ADDRESS = process.env.ENTRY_POINT_ADDRESS;
const PAYMASTER_ADDRESS = "0x217e5e4cC78D4cd5E3f33e7bAE97809219Fb1bEA";

console.log("ENTRY_POINT_ADDRESS", ENTRY_POINT_ADDRESS);
module.exports = {
  ENTRY_POINT_ADDRESS,
  PAYMASTER_ADDRESS,
};

async function main() {
  const entryPoint = await hre.ethers.getContractAt(
    "EntryPoint",
    ENTRY_POINT_ADDRESS
  );

  const AccountFactory = await hre.ethers.getContractAt(
    "AccountFactory",
    FACTORY_ADDRESS
  );
  const [signer0] = await hre.ethers.getSigners();
  const signer0Address = await signer0.getAddress();

  let initCode =
    FACTORY_ADDRESS +
    AccountFactory.interface
      .encodeFunctionData("createAccount", [signer0Address])
      .slice(2);

  let sender;
  try {
    await entryPoint.getSenderAddress(initCode);
  } catch (error) {
   
    sender = "0x" + error.data.slice(-40);
  }

  console.log({sender});
  const code = await hre.ethers.provider.getCode(sender);

  if (code !== "0x") {
    console.log("Account already exists, using empty initCode");
    initCode = "0x";
  } else {
    console.log("Creating new account");
  }

  const Account = await hre.ethers.getContractFactory("Account");

  const userOp = {
    sender,
    nonce: "0x" + (await entryPoint.getNonce(sender, 0)).toString(16), // Use the current nonce
    initCode,
    callData: Account.interface.encodeFunctionData("execute"),
    // maxFeePerGas: hre.ethers.parseUnits("10", "gwei"),
    // maxPriorityFeePerGas: hre.ethers.parseUnits("5", "gwei"),
    paymasterAndData: PAYMASTER_ADDRESS,
    signature:
      "0xfffffffffffffffffffffffffffffff0000000000000000000000000000000007aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa1c",
  };
  const { preVerificationGas, verificationGasLimit, callGasLimit } =
    await hre.ethers.provider.send("eth_estimateUserOperationGas", [
      userOp,
      ENTRY_POINT_ADDRESS,
    ]);
  console.log(
    "estimateUserOperationGas",
    preVerificationGas,
    verificationGasLimit,
    callGasLimit
  );
  // set the gas limits to the estimated values
  userOp.preVerificationGas = preVerificationGas;
  userOp.verificationGasLimit = verificationGasLimit;
  userOp.callGasLimit = callGasLimit;

  const { maxFeePerGas } =
    await hre.ethers.provider.getFeeData();
  console.log("maxFeePerGas", maxFeePerGas);
  userOp.maxFeePerGas = "0x" + maxFeePerGas.toString(16);

  const maxPriorityFeePerGasHex = await hre.ethers.provider.send("rundler_maxPriorityFeePerGas", []);
  console.log("maxPriorityFeePerGasHex", maxPriorityFeePerGasHex);
  userOp.maxPriorityFeePerGas = maxPriorityFeePerGasHex;
  

  const userOpHash = await entryPoint.getUserOpHash(userOp);
  console.log("UserOpHash:", userOpHash);
  const signature = await signer0.signMessage(hre.ethers.getBytes(userOpHash));
  userOp.signature = signature;

  const opHash = await hre.ethers.provider.send("eth_sendUserOperation", [userOp, ENTRY_POINT_ADDRESS]);
  console.log("opHash", opHash);

  setTimeout(async () => {


  const {transactionHash} = await hre.ethers.provider.send("eth_getUserOperationByHash", [userOpHash, ENTRY_POINT_ADDRESS]);
  console.log("transactionHash", transactionHash);

  }, 5000);

  // console.log("Signature:", signature);
  // userOp.signature = signature;

  // console.log("UserOp:", userOp);

  // try {
  //   const tx = await entryPoint.handleOps([userOp], signer0Address);
  //   const receipt = await tx.wait();
  //   console.log("Transaction successful:", receipt);
  // } catch (error) {
  //   console.error("Transaction failed:", error.message);
  //   throw error;
  // }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

const hre = require("hardhat");

const ACCOUNT_ADDRESS = "0x7fd9e0e3af6380496c6248d77ce19890d4f56de7";
const ACCOUNT_ADDRESS_2 = "0x27cc37c5a5b14c94a141efdc391a4a56c8806055";

async function main() {
    const account = await hre.ethers.getContractAt("Account", ACCOUNT_ADDRESS);
    const count = await account.count();
    console.log(count);

    console.log("account balance", await hre.ethers.provider.getBalance(ACCOUNT_ADDRESS));
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
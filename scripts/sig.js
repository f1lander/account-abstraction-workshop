const hre = require("hardhat");

async function main() {
    const [signer0] = await hre.ethers.getSigners();
    const signature = await signer0.signMessage(hre.ethers.getBytes (hre.ethers.id("wee")));
    console.log(signature);

    const Test = await hre.ethers.getContractFactory("Test");
    const test = await Test.deploy(signature);

    console.log("address", await signer0.getAddress());
    // await test.waitForDeployment();
    // const sig = await test.signMessage("wee");
    // console.log(sig);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
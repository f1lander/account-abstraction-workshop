# Account Abstraction (ERC-4337) Project Documentation

## 🎯 Project Overview

This project is a complete implementation of Account Abstraction (ERC-4337) built from scratch to understand the fundamental mechanics of smart accounts, gasless transactions, and the account abstraction infrastructure. While existing solutions like Pimlico on Namechain could have been used, building from scratch provided deep understanding necessary for future Web3Auth integration.

## 🔍 What is Account Abstraction?

Account Abstraction (ERC-4337) revolutionizes how users interact with Ethereum by replacing traditional Externally Owned Accounts (EOAs) with smart contract accounts. This enables:

- **Gasless Transactions**: Users don't need ETH for gas fees
- **Batch Operations**: Multiple transactions in one operation
- **Custom Validation Logic**: Beyond simple signature validation
- **Social Recovery**: Account recovery without seed phrases
- **Session Keys**: Temporary permissions for dApps

### Traditional vs Account Abstraction Flow

```mermaid
graph LR
    subgraph "Traditional Transaction"
        A1["EOA Wallet"] --> A2["Signs Transaction"] --> A3["Pays Gas"] --> A4["Executes"]
    end
    
    subgraph "Account Abstraction"
        B1["Smart Account"] --> B2["UserOperation"] --> B3["Bundler"] --> B4["EntryPoint"]
        B4 --> B5["Validates Signature"]
        B5 --> B6["Paymaster (Optional)"]
        B6 --> B7["Executes Logic"]
    end
    
    subgraph "Benefits"
        C1["✅ Gasless Transactions"]
        C2["✅ Batch Operations"]
        C3["✅ Custom Logic"]
        C4["✅ Social Recovery"]
        C5["✅ Session Keys"]
    end
```

## 🏗️ Architecture Overview

### Complete UserOperation Flow

```mermaid
graph TD
    A["User Wallet<br/>(EOA)"] --> B["Create UserOperation"]
    B --> C["Sign UserOperation Hash"]
    C --> D["Send to Bundler<br/>(Alchemy/Pimlico)"]
    D --> E["Bundler validates UserOp"]
    E --> F["EntryPoint Contract<br/>(0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789)"]
    F --> G["Validate Account Signature"]
    G --> H["Account Contract<br/>(validateUserOp)"]
    H --> I{"Signature Valid?"}
    I -->|Yes| J["Check Paymaster"]
    I -->|No| K["Reject Transaction"]
    J --> L["Paymaster Contract<br/>(validatePaymasterUserOp)"]
    L --> M{"Paymaster Approved?"}
    M -->|Yes| N["Execute Operation"]
    M -->|No| O["User Pays Gas"]
    N --> P["Account.execute()"]
    O --> P
    P --> Q["Transaction Complete"]
```

### Your Implementation Architecture

```mermaid
graph TD
    subgraph "Your Implementation"
        A["AccountFactory"] --> B["Account Contract"]
        B --> C["validateUserOp()"]
        B --> D["execute()"]
        E["Paymaster"] --> F["validatePaymasterUserOp()"]
        E --> G["postOp()"]
    end
    
    subgraph "External Infrastructure"
        H["Arbitrum Sepolia<br/>EntryPoint"] --> I["Alchemy Bundler"]
        I --> J["Your Scripts"]
    end
    
    subgraph "Scripts You Built"
        J --> K["deploy.js<br/>(Deploy contracts)"]
        J --> L["execute.js<br/>(Create & send UserOp)"]
        J --> M["check-account.js<br/>(Monitor account state)"]
        J --> N["check-paymaster.js<br/>(Monitor paymaster)"]
    end
```

## 📋 Key Concepts Explained

### 1. UserOperation Structure

A UserOperation is like a transaction but for smart accounts:

```javascript
const userOp = {
    sender,                    // Smart account address
    nonce,                     // Anti-replay protection
    initCode,                  // Account creation code (if needed)
    callData,                  // Function call to execute
    callGasLimit,              // Gas for the main execution
    verificationGasLimit,      // Gas for validation
    preVerificationGas,        // Gas for bundler overhead
    maxFeePerGas,             // Max gas price
    maxPriorityFeePerGas,     // Priority fee
    paymasterAndData,         // Paymaster info (if sponsored)
    signature                 // Account signature
}
```

### 2. EntryPoint Contract

The EntryPoint is the central contract that:
- Validates UserOperations
- Manages account nonces
- Coordinates with Paymasters
- Executes the final operations
- Handles gas accounting

**Arbitrum Sepolia EntryPoint**: `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789`

### 3. Account Validation

Your Account contract implements `IAccount.validateUserOp()`:

```solidity
function validateUserOp(
    UserOperation calldata userOp,
    bytes32 userOpHash,
    uint256
) external view returns (uint256 validationData) {
    address recovered = ECDSA.recover(
        ECDSA.toEthSignedMessageHash(userOpHash),
        userOp.signature
    );
    
    return owner == recovered ? 0 : 1;  // 0 = valid, 1 = invalid
}
```

### 4. Paymaster for Gasless Transactions

Your Paymaster enables sponsored transactions:

```solidity
function validatePaymasterUserOp(
    UserOperation calldata,
    bytes32,
    uint256
) external pure returns (bytes memory context, uint256 validationData){
    context = new bytes(0);
    validationData = 0;  // Always approve (for demo)
}
```

### 5. Account Factory & CREATE2

Deterministic account creation using CREATE2:

```solidity
function createAccount(address owner) external returns (address) {
    bytes32 salt = bytes32(uint256(uint160(owner)));
    bytes memory bytecode = abi.encodePacked(
        type(Account).creationCode,
        abi.encode(owner)
    );
    
    address addr = Create2.computeAddress(salt, keccak256(bytecode));
    if (addr.code.length > 0) {
        return addr;  // Account already exists
    }
    
    return Create2.deploy(0, salt, bytecode);
}
```

## 🛠️ What You Built

### Smart Contracts

#### 1. `Account.sol` - The Smart Account
- **Purpose**: Main smart account contract implementing ERC-4337
- **Key Features**:
  - ECDSA signature validation
  - Execution counter for demo purposes
  - Owner-based access control
- **Interface**: Implements `IAccount` from ERC-4337

#### 2. `AccountFactory.sol` - Account Deployment
- **Purpose**: Creates smart accounts deterministically
- **Key Features**:
  - Uses CREATE2 for predictable addresses
  - Owner-specific salt generation
  - Checks for existing accounts

#### 3. `Paymaster.sol` - Gasless Transactions
- **Purpose**: Sponsors gas fees for UserOperations
- **Key Features**:
  - Always approves operations (demo version)
  - Implements `IPaymaster` interface
  - Post-operation hook capability

### Scripts & Infrastructure

#### 1. `deploy.js` - Contract Deployment
```javascript
// Deploys AccountFactory and Paymaster to Arbitrum Sepolia
const AccountFactory = await hre.ethers.deployContract("AccountFactory");
const Paymaster = await hre.ethers.deployContract("Paymaster");
```

#### 2. `execute.js` - UserOperation Execution
This is the heart of your AA implementation:

**Step 1: Account Discovery**
```javascript
// Generate initCode for account creation
let initCode = FACTORY_ADDRESS + 
    AccountFactory.interface.encodeFunctionData("createAccount", [signer0Address]).slice(2);

// Get the smart account address
try {
    await entryPoint.getSenderAddress(initCode);
} catch (error) {
    sender = "0x" + error.data.slice(-40);  // Extract address from error
}
```

**Step 2: UserOperation Construction**
```javascript
const userOp = {
    sender,
    nonce: await entryPoint.getNonce(sender, 0),
    initCode,  // Empty if account exists
    callData: Account.interface.encodeFunctionData("execute"),
    paymasterAndData: PAYMASTER_ADDRESS,
    signature: "0xff..."  // Placeholder
};
```

**Step 3: Gas Estimation**
```javascript
const { preVerificationGas, verificationGasLimit, callGasLimit } =
    await hre.ethers.provider.send("eth_estimateUserOperationGas", [
        userOp,
        ENTRY_POINT_ADDRESS,
    ]);
```

**Step 4: Fee Calculation**
```javascript
// Get current gas prices
const { maxFeePerGas } = await hre.ethers.provider.getFeeData();
const maxPriorityFeePerGasHex = await hre.ethers.provider.send("rundler_maxPriorityFeePerGas", []);

userOp.maxFeePerGas = "0x" + maxFeePerGas.toString(16);
userOp.maxPriorityFeePerGas = maxPriorityFeePerGasHex;
```

**Step 5: Signing & Submission**
```javascript
// Generate and sign UserOperation hash
const userOpHash = await entryPoint.getUserOpHash(userOp);
const signature = await signer0.signMessage(hre.ethers.getBytes(userOpHash));
userOp.signature = signature;

// Submit to bundler
const opHash = await hre.ethers.provider.send("eth_sendUserOperation", [userOp, ENTRY_POINT_ADDRESS]);
```

#### 3. `check-account.js` - Account Monitoring
- Verifies account deployment status
- Checks account state (count, owner, nonce)
- Monitors factory nonce progression

#### 4. `check-paymaster.js` - Paymaster Monitoring
- Checks paymaster balance
- Verifies EntryPoint deposits
- Monitors gas sponsorship capability

### Configuration

#### Hardhat Setup (`hardhat.config.js`)
```javascript
module.exports = {
  defaultNetwork: "arbSepolia",
  networks: {
    arbSepolia: {
      url: process.env.RPC_URL,           // Alchemy RPC
      accounts: [process.env.PRIVATE_KEY], // MetaMask private key
    },
  },
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: { enabled: true, runs: 1000 }
    },
  },
};
```

#### Environment Variables (`.env`)
```bash
RPC_URL=https://arb-sepolia.g.alchemy.com/v2/YOUR_API_KEY
PRIVATE_KEY=0xYOUR_METAMASK_PRIVATE_KEY
ENTRY_POINT_ADDRESS=0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789
```

## 🔧 Technical Deep Dive

### UserOperation Lifecycle

1. **Creation**: Build UserOperation with account address and call data
2. **Gas Estimation**: Calculate required gas limits using bundler RPC
3. **Fee Setting**: Set gas prices based on network conditions
4. **Signing**: Sign the UserOperation hash with account owner key
5. **Submission**: Send to bundler via `eth_sendUserOperation`
6. **Bundling**: Bundler includes in transaction batch
7. **Validation**: EntryPoint validates signatures and permissions
8. **Execution**: Smart account executes the operation

### Critical RPC Methods Used

- `eth_estimateUserOperationGas`: Calculate gas requirements
- `rundler_maxPriorityFeePerGas`: Get priority fee recommendations
- `eth_sendUserOperation`: Submit UserOperation to bundler
- `eth_getUserOperationByHash`: Check operation status

### Signature Validation Process

1. **Hash Generation**: EntryPoint creates UserOperation hash
2. **Ethereum Signed Message**: Apply Ethereum prefix to hash
3. **ECDSA Recovery**: Recover signer address from signature
4. **Owner Verification**: Compare with account owner address
5. **Return Validation**: 0 = valid, 1 = invalid, other = time-based

### Gas Accounting

- **preVerificationGas**: Bundler overhead costs
- **verificationGasLimit**: Account and paymaster validation
- **callGasLimit**: Actual execution gas
- **maxFeePerGas**: Maximum gas price willing to pay
- **maxPriorityFeePerGas**: Priority fee for miners

## 🎯 Why Build from Scratch?

### Learning Benefits

1. **Deep Understanding**: Know exactly how UserOperations flow through the system
2. **Debug Capability**: Can troubleshoot issues at any level
3. **Customization**: Can modify validation logic for specific use cases
4. **Integration Ready**: Prepared for Web3Auth integration on Namechain

### Next Steps: Web3Auth Integration

With this foundation, you're now equipped to:

1. **Replace EOA Signing**: Use Web3Auth for UserOperation signing
2. **Social Login**: Enable account access via Google/Twitter/etc
3. **Namechain Integration**: Deploy on Namechain using Pimlico infrastructure
4. **Manager App**: Build user-friendly interface for name registration

### Key Concepts for Web3Auth Integration

- **Smart Account Owner**: Web3Auth wallet becomes the account owner
- **UserOperation Signing**: Web3Auth signs UserOperation hashes
- **Session Management**: Web3Auth handles authentication sessions
- **Gasless Experience**: Paymaster sponsors all transactions

## 📚 Dependencies & Infrastructure

### Smart Contract Dependencies
```json
{
  "@account-abstraction/contracts": "^0.6.0",  // ERC-4337 interfaces
  "@openzeppelin/contracts": "^4.2.0"          // ECDSA, Create2
}
```

### Development Tools
```json
{
  "hardhat": "^2.26.2",                        // Development framework
  "@nomicfoundation/hardhat-toolbox": "^6.1.0", // Testing utilities
  "dotenv": "^17.2.1"                          // Environment variables
}
```

### External Infrastructure
- **Arbitrum Sepolia**: L2 testnet for testing
- **Alchemy**: RPC provider and bundler service
- **EntryPoint**: `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789`

## 🚀 Running the Project

### Prerequisites
1. MetaMask with Arbitrum Sepolia ETH
2. Alchemy account with Arbitrum Sepolia app
3. Environment variables configured

### Deployment
```bash
npx hardhat run scripts/deploy.js --network arbSepolia
```

### Execution
```bash
npx hardhat run scripts/execute.js --network arbSepolia
```

### Monitoring
```bash
npx hardhat run scripts/check-account.js --network arbSepolia
npx hardhat run scripts/check-paymaster.js --network arbSepolia
```

## 🎓 Key Takeaways

1. **Account Abstraction transforms user experience** by making blockchain interactions feel like traditional apps
2. **UserOperations are more flexible than transactions** with support for batching, sponsorship, and custom validation
3. **Bundlers are critical infrastructure** that aggregate and submit UserOperations efficiently
4. **Paymasters enable gasless transactions** by sponsoring user operations
5. **CREATE2 enables deterministic addresses** allowing for counterfactual account deployment
6. **Signature validation is programmable** enabling custom authentication schemes

This foundation prepares you for production Account Abstraction implementations and advanced integrations with social auth providers like Web3Auth.

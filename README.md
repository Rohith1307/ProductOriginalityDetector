# Product Originality Detector (Blockchain Supply-Chain Authenticity DApp)

A decentralized web application (DApp) built on **Ethereum Smart Contracts**, **MetaMask**, and **QR-based provenance tracking** to stop counterfeit goods across the **Manufacturer → Seller → Consumer** supply chain.

---

## Table of Contents

- [Introduction & What It Does](#introduction--what-it-does)
- [Key Features](#key-features)
- [Tools & Technology Stack](#tools--technology-stack)
- [Repository Structure](#repository-structure)
- [How to Execute in Terminal](#how-to-execute-in-terminal)
- [Resetting On-Chain Data](#resetting-on-chain-data)
- [Deployment Notes (Netlify / Vercel & Public Testnets)](#deployment-notes-netlify--vercel--public-testnets)
- [Project Outcomes](#project-outcomes)
- [Comparison & Effectiveness vs. Existing Methods](#comparison--effectiveness-vs-existing-methods)

---

## Introduction & What It Does

Counterfeit products cost brands and consumers billions every year because traditional labels, barcodes, and centralized databases can be cloned, altered, or tampered with.

**Product Originality Detector** solves this by recording every product's origin and ownership transfer on an **immutable Solidity smart contract** (`contracts/product.sol`):

1. **Manufacturer Portal (`manufacturer.html`)**:
   - **Mint Product (`addProduct.html`)**: Registers a product serial number (`productSN`), brand, manufacturer ID, and price on-chain. Automatically generates and downloads a scannable **QR Code image (`.png`)** and an **Authenticity Certificate (`.txt`)** containing the transaction hash and block number.
   - **Onboard Authorized Sellers (`addSeller.html`)**: Whitelists authorized distributors mapped to a manufacturer code.
   - **Transfer Lot to Seller (`sellProductManufacturer.html`)**: Scans/uploads the product QR code, assigns the lot to a registered seller code, and verifies a MetaMask **test ETH escrow payment** via the `payable` `manufacturerSellProduct` function.
   - **Audit Seller Directory (`querySeller.html`)**: Auto-loads all on-chain sellers or filters by manufacturer code.

2. **Seller Portal (`seller.html`)**:
   - **Sell Product to Consumer (`sellProductSeller.html`)**: Transfers ownership of an `"Available"` unit to a `consumerCode` via the `payable` `sellerSellProduct` contract method with MetaMask ETH confirmation, and locks the product status to `"NA"` so the same serial number cannot be sold again.
   - **Browse Inventory (`queryProducts.html`)**: Auto-loads products from the blockchain and filters by seller code.

3. **Consumer Portal (`consumer.html`)**:
   - **Verify Product Authenticity (`verifyProducts.html`)**: Upload the packaging QR image or scan with a live webcam, enter your Consumer Code, and verify on-chain (`verifyProduct`) whether the unit is **Genuine** or **Fake** (emitting a `ProductVerification` blockchain event).
   - **Purchase History (`consumerPurchaseHistory.html`)**: Displays the full Manufacturer → Seller → Consumer provenance chain (`getPurchaseHistory`).

---

## Key Features

- **Immutable Smart Contract Ledger**: Product origins, authorized sellers, and ownership transfers are stored on Ethereum (`contracts/product.sol`).
- **One-Time Sale State Lock**: Selling a unit to a consumer marks its on-chain status from `"Available"` to `"NA"`, preventing cloned serial numbers from being resold multiple times.
- **Payable MetaMask Escrow Settlement**: Both B2B (`manufacturerSellProduct`) and B2C (`sellerSellProduct`) transfers require wallet confirmation and test ETH transfer verification.
- **Dual-Mode QR Scanner**: Consumers and sellers can either upload a QR `.png`/`.jpg` file or scan using a live webcam (`html5-qrcode`).
- **Instant Packaging Assets**: Minting a product automatically generates and downloads both `Product_<SN>_QRCode.png` and `Product_<SN>_Certificate.txt`.
- **Modern Animated Dark UI**: Glassmorphism panels, `Product Sans` / `Google Sans` typography, custom SVG branding, and an interactive `starryCanvas.js` particle background.

---

## Tools & Technology Stack

| Layer | Tools / Libraries Used |
| :--- | :--- |
| **Smart Contract** | Solidity `^0.8.12` (`contracts/product.sol`) |
| **Blockchain Framework** | Truffle (`truffle-config.js`, migrations) |
| **Local Blockchain** | Ganache (`http://127.0.0.1:7545`, Network ID `5777`) |
| **Wallet & Web3 Bridge** | MetaMask, Web3.js (`src/js/web3.min.js`), Truffle Contract (`src/js/truffle-contract.js`) |
| **Frontend** | HTML5, CSS3, Bootstrap 4, jQuery, Font Awesome, `Product Sans` / `Google Sans` |
| **QR Generation & Scanning** | `html5-qrcode` (file upload + live camera), `api.qrserver.com` |
| **Dev Server & Build** | Node.js, npm, `lite-server` (`http://localhost:3000`), `npm run build` |
| **Static Hosting** | Netlify (`netlify.toml`), Vercel compatible |

---

## Repository Structure

```text
Major project/
├── README.md                                 # Root repository documentation
├── netlify.toml                              # Root Netlify build configuration
├── Documents/                                # Project reports, papers & presentations
└── Product_Originality_Detector/
    ├── README.md                             # Project-level documentation
    ├── package.json                          # Scripts (dev, build) and dependencies
    ├── truffle-config.js                     # Truffle compiler (0.8.12) & Ganache network config
    ├── bs-config.json                        # lite-server base directories (./src, ./build/contracts)
    ├── netlify.toml                          # App-level Netlify config (publish = "src")
    ├── contracts/
    │   ├── Migrations.sol
    │   └── product.sol                       # Core provenance & verification smart contract
    ├── migrations/
    │   ├── 1_initial_migration.js
    │   └── 2_deploy_contract.js
    ├── build/contracts/                      # Compiled Truffle contract artifacts
    └── src/
        ├── index.html                        # Main landing portal
        ├── manufacturer.html                 # Manufacturer hub
        ├── seller.html                       # Seller hub
        ├── consumer.html                     # Consumer hub
        ├── addProduct.html                   # Mint products + auto QR/Certificate download
        ├── addSeller.html                    # Onboard & whitelist sellers
        ├── sellProductManufacturer.html      # Manufacturer -> Seller transfer + ETH payment
        ├── sellProductSeller.html            # Seller -> Consumer checkout + ETH payment
        ├── querySeller.html                  # Live seller directory
        ├── queryProducts.html                # Live product catalog
        ├── verifyProducts.html               # QR & serial authenticity verification
        ├── consumerPurchaseHistory.html      # Consumer provenance audit log
        ├── product.json                      # Synced ABI & deployed network address for frontend
        ├── css/style.css                     # Glassmorphism dark theme & animations
        ├── images/                           # Custom SVG logo, favicon & hero graphic
        └── js/
            ├── productApp.js
            ├── sellerApp.js
            ├── sellProductManufacturer.js
            ├── sellProductSeller.js
            ├── sellerDataApp.js
            ├── productDataApp.js
            ├── verifyProduct.js
            ├── consumerPurchaseHistory.js
            ├── qrScannerHelper.js
            └── starryCanvas.js
```

---

## How to Execute in Terminal

### Prerequisites

- **Node.js & npm** installed
- **Truffle** installed globally (`npm install -g truffle`) or run via `npx truffle`
- **Ganache** (GUI or CLI)
- **Chrome / Edge / Brave** with the **MetaMask** browser extension installed

### Step 1: Clone the Repository

```bash
git clone https://github.com/Rohith1307/ProductOriginalityDetector.git
cd ProductOriginalityDetector/Product_Originality_Detector
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Start Ganache

Open **Ganache** and start a local blockchain on:
- **Host**: `127.0.0.1`
- **Port**: `7545`
- **Network ID**: `5777`

*(Optional: In Ganache Workspace settings, link `Product_Originality_Detector/truffle-config.js` so blocks and contract state persist across restarts.)*

### Step 4: Compile, Deploy Contract & Sync Frontend ABI

```bash
truffle compile
truffle migrate --reset
npm run build
```

> `npm run build` copies `build/contracts/product.json` into `src/product.json` and ensures `"payable": true` is present on payable contract functions (`manufacturerSellProduct` and `sellerSellProduct`).

### Step 5: Configure MetaMask

1. Open **MetaMask** → **Add Network** → **Add a network manually**:
   - **Network Name**: `Ganache Local`
   - **New RPC URL**: `http://127.0.0.1:7545`
   - **Chain ID**: `1337` *(or match your Ganache Chain ID if MetaMask displays a different expected ID)*
   - **Currency Symbol**: `ETH`
2. Copy any **Private Key** from Ganache and click **Import Account** in MetaMask so you have test ETH to sign transactions.

### Step 6: Start the Web Application

```bash
npm run dev
```

This launches `lite-server` and opens **`http://localhost:3000`** in your browser. Connect your imported MetaMask account when prompted.

---

## Resetting On-Chain Data

If you want to clear all registered products, sellers, and purchase records and start fresh:

```bash
cd Product_Originality_Detector
truffle migrate --reset
npm run build
```

Then hard-refresh the browser (**`Ctrl + Shift + R`**).
If you restarted Ganache Quickstart from scratch, also clear MetaMask's cached nonces via **MetaMask → Settings → Advanced → Clear activity tab data**.

---

## Deployment Notes (Live Sepolia Testnet, Netlify & Vercel)

- **Live Sepolia Deployment**: `contracts/product.sol` is deployed on the **Ethereum Sepolia Testnet** (Network ID `11155111`) at:
  - **Contract Address**: `0x5B8104857a944F7a5d531eD08D579C9965E16C65`
  - **Automatic Network Switching & Read-Only Fallback**:
    - When running on `localhost` / `127.0.0.1`, the frontend connects to local **Ganache** (`http://localhost:7545`).
    - When hosted live on **Netlify** or **Vercel**, the frontend prompts MetaMask to switch to **Sepolia (`0xaa36a7`)**, and falls back to a public Sepolia RPC (`https://ethereum-sepolia-rpc.publicnode.com`) when MetaMask is not installed so visitors can still browse sellers and products without Ganache.
- **Re-deploying to Sepolia**:
  1. Create a `.env` file (ignored by `.gitignore`) with `SEPOLIA_QUICKNODE_KEY` (or `SEPOLIA_RPC_URL`) and `PRIVATE_KEY`.
  2. Run:
     ```bash
     cd Product_Originality_Detector
     npx truffle migrate --network sepolia --reset
     npm run build
     ```
- **Static Hosting**: `netlify.toml` is preconfigured with `publish = "src"` and `command = "npm run build"` inside `Product_Originality_Detector`. On Vercel, set **Root Directory** to `Product_Originality_Detector`, **Build Command** to `npm run build`, and **Output Directory** to `src`.

---

## Project Outcomes

- **End-to-End Provenance**: Every product can be traced from `manufacturerID` → `sellerCode` → `consumerCode` directly from smart contract mappings.
- **Anti-Cloning Protection**: Once `sellerSellProduct` runs for a serial number, its status changes from `"Available"` to `"NA"`, stopping duplicate resale of copied serial codes.
- **Verified Settlement**: Wholesale and retail steps enforce MetaMask ETH transaction signing before recording ownership transfers.
- **Zero-Friction Verification**: Consumers can verify a product in seconds by uploading a QR image or using a webcam, without needing specialized scanner hardware.
- **Audit Trail**: Each verification emits an immutable `ProductVerification` event on-chain alongside full purchase history lookup.

---

## Comparison & Effectiveness vs. Existing Methods

| Evaluation Criterion | Plain Barcodes / Standard QR | Physical Holograms / Seals | Centralized Databases | Standalone RFID / NFC Tags | **Product Originality Detector (Ours)** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Record Immutability** | None (printed IDs only) | Physical only | Low (admin/DB edits possible) | Medium (depends on backend) | **High (Ethereum smart contract storage)** |
| **Serial Cloning / Replay Resistance** | None (copying barcode passes scan) | Low-Medium (holograms can be forged) | Medium (requires central API lock) | Medium | **High (`"Available"` → `"NA"` state lock on-chain)** |
| **Single Point of Failure** | High (vendor server down = no check) | N/A | High (central server/DB outage) | High (vendor backend required) | **Low (decentralized ledger state)** |
| **Multi-Party Transparency** | None | None | Siloed to one company | Siloed to tag issuer | **Shared across Manufacturer, Seller & Consumer** |
| **Consumer Hardware Needed** | Smartphone / Scanner | Visual inspection | Smartphone | NFC/RFID reader hardware | **Any browser + webcam or QR image upload** |
| **Payment & Ownership Binding** | Separate from product tracking | None | Separate payment gateway | Separate | **Built-in MetaMask `payable` transfer verification** |

### Why Our Approach Achieves Higher Verification Reliability

1. **Eliminates Server-Side Tampering & Spoofing**: Unlike centralized SQL/REST trackers where compromised database records can mark counterfeits as authentic, contract rules in `product.sol` cannot be silently edited after deployment.
2. **Prevents Duplicate-Code Counterfeits**: With plain QR codes or static holograms, a counterfeiter copying one valid label onto 1,000 fake boxes passes visual/static checks every time. In this system, the first consumer sale flips the serial's state to `"NA"` and binds `productsSold[_productSN] = _consumerCode`, causing unauthorized copies or mismatched buyer codes to fail `verifyProduct`.
3. **Lower Deployment Cost Than Hardware RFID**: Uses standard downloadable QR labels and browser-based scanning (`html5-qrcode`) while matching or exceeding cryptographic auditability.

*(Note: As with any physical-to-digital system, on-chain checks guarantee digital record integrity; physical packaging should still keep QR labels tamper-evident until consumer purchase.)*

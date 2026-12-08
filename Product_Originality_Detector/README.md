# Product Originality Detector (VeriChain)

Blockchain-based supply-chain authenticity and counterfeit detection DApp built with **Solidity (`^0.8.12`)**, **Truffle**, **Ganache**, **Web3.js**, **MetaMask**, and **Dual-Mode QR Verification**.

> See the root [README.md](../README.md) for the complete repository overview and comparison analysis.

---

## What This App Does

1. **Manufacturers** mint product serial numbers (`addProduct.html`) with automatic QR PNG & Certificate TXT downloads, whitelist authorized sellers (`addSeller.html`), and dispatch batches to sellers with MetaMask test ETH settlement (`sellProductManufacturer.html`).
2. **Sellers** browse blockchain-synced inventory (`queryProducts.html`) and transfer units to consumers (`sellProductSeller.html`), locking the product status from `"Available"` to `"NA"` on-chain to prevent serial cloning.
3. **Consumers** upload a QR image or scan with a webcam (`verifyProducts.html`) to check authenticity (`Genuine` vs. `Fake`) via `verifyProduct`, and audit full purchase history (`consumerPurchaseHistory.html`).

---

## Tech Stack

- **Smart Contract**: Solidity `^0.8.12` (`contracts/product.sol`)
- **Ethereum Tooling**: Truffle, Ganache (`127.0.0.1:7545`, Network ID `5777`), Sepolia Testnet (`0x5B8104857a944F7a5d531eD08D579C9965E16C65`, Network ID `11155111`), `@truffle/hdwallet-provider`
- **Frontend**: HTML5, CSS3, Bootstrap 4, jQuery, `Product Sans` / `Google Sans`, `starryCanvas.js`
- **Web3 & QR**: MetaMask, `web3.min.js`, `truffle-contract.js`, `html5-qrcode`, `lite-server`

---

## Quick Start (Terminal)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start Ganache** on `127.0.0.1:7545` (Network ID `5777`).

3. **Compile, deploy contract & sync frontend ABI**:
   ```bash
   truffle compile
   truffle migrate --reset
   npm run build
   ```

4. **Configure MetaMask**:
   - Add network RPC `http://127.0.0.1:7545` (Chain ID `1337` or matching Ganache).
   - Import an account private key from Ganache.

5. **Run the app**:
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`** in your browser.

---

## Available npm Scripts

- `npm run dev` — Starts `lite-server` serving `./src` and `./build/contracts` at `http://localhost:3000`.
- `npm run build` — Copies `build/contracts/product.json` to `src/product.json` and ensures `"payable": true` is enabled on payable ABI functions.

---

## Live Sepolia Deployment

- Deployed on **Sepolia Testnet** (`network_id: 11155111`) at `0x5B8104857a944F7a5d531eD08D579C9965E16C65`.
- Live deployments (Netlify/Vercel) automatically prompt MetaMask to switch to Sepolia and fall back to a public Sepolia RPC (`https://ethereum-sepolia-rpc.publicnode.com`) when MetaMask is not installed, so visitors do not need Ganache.
- To re-deploy to Sepolia, set `SEPOLIA_QUICKNODE_KEY` and `PRIVATE_KEY` in `.env` and run `npx truffle migrate --network sepolia --reset && npm run build`.

---

## Project Outcomes & Advantages Over Existing Methods

- **Tamper-Proof Ledger**: Product provenance (`manufacturerID` → `sellerCode` → `consumerCode`) cannot be altered after minting.
- **Anti-Clone Lock**: Selling a unit flips `productStatus` from `"Available"` to `"NA"`, preventing one genuine serial code from validating cloned copies.
- **Multi-Party Transparency**: Manufacturers, sellers, and consumers verify the exact same contract state instead of trusting isolated vendor databases.
- **Zero Proprietary Hardware**: Uses browser webcam/file QR scanning (`html5-qrcode`) instead of expensive RFID/NFC hardware.

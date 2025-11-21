# Patient Record System - Frontend

A decentralized blockchain-based patient record management system frontend that interacts with the PatientRecordSystem smart contract.

## Features

### For Patients
- Register as a patient with encryption keys
- Add medical records (IPFS hash + metadata)
- Grant/revoke doctor access to records
- Share encrypted AES keys with doctors
- View and manage personal records
- Delete records (soft delete)

### For Doctors
- Register as a doctor with encryption keys
- Add records for patients (with permission)
- View patient records (with granted access)
- Retrieve encrypted AES keys for records
- Check access permissions

## Project Structure

```
frontend/
├── index.html          # Main HTML interface
├── styles.css          # Styling and responsive design
├── app.js              # Web3 integration and smart contract interactions
├── crypto-utils.js     # Encryption utilities (key generation, etc.)
└── README.md          # This file
```

## Prerequisites

1. **MetaMask or Web3 Wallet**
   - Install MetaMask browser extension
   - Create/import a wallet
   - Connect to your local blockchain or testnet

2. **Local Blockchain (Hardhat)**
   - The parent project should have Hardhat configured
   - Deploy the PatientRecordSystem contract first

3. **Web Server**
   - Use any local web server to serve the frontend
   - Live Server, Python SimpleHTTPServer, or similar

## Setup Instructions

### 1. Deploy the Smart Contract

From the parent directory (`/home/raj/blockchain`):

```bash
# Install dependencies (if not done)
npm install

# Start local Hardhat node
npx hardhat node

# In another terminal, deploy the contract
npx hardhat run scripts/deploy.js --network localhost
```

Note the deployed contract address from the output.

### 2. Update Contract Address

Edit `app.js` and update the `CONTRACT_ADDRESS` constant with your deployed contract address:

```javascript
const CONTRACT_ADDRESS = '0xYourContractAddressHere';
```

### 3. Start the Frontend

#### Option A: Using Python
```bash
cd frontend
python3 -m http.server 8000
```

#### Option B: Using Node.js (http-server)
```bash
cd frontend
npx http-server -p 8000
```

#### Option C: Using VS Code Live Server
- Open the `frontend` folder in VS Code
- Right-click on `index.html`
- Select "Open with Live Server"

### 4. Access the Application

Open your browser and navigate to:
```
http://localhost:8000
```

## Usage Guide

### First Time Setup

1. **Connect Wallet**
   - Click "Connect Wallet" button
   - Approve the connection in MetaMask
   - Select your account

2. **Register**
   - Choose "Patient" or "Doctor"
   - If doctor, enter your name
   - Click "Register"
   - Approve the transaction in MetaMask
   - Wait for confirmation

### Patient Workflow

1. **Add a Record**
   - Upload your file to IPFS (use Pinata, Infura, or local IPFS)
   - Copy the IPFS hash (CID)
   - Enter the IPFS hash and metadata
   - Click "Add Record"

2. **Grant Access to Doctor**
   - Get the doctor's wallet address
   - Enter it in the "Manage Doctor Access" section
   - Click "Grant Access"

3. **Share Encryption Key**
   - After granting access, share the AES key
   - Enter doctor's address, record ID, and AES key (hex)
   - Click "Share Key"
   - Note: In production, the AES key should be encrypted with the doctor's public key

4. **View Your Records**
   - Click "Load My Records"
   - View all your medical records
   - Click on IPFS links to view files
   - Delete records if needed

### Doctor Workflow

1. **Add Record for Patient**
   - Enter patient's wallet address
   - Upload file to IPFS and get hash
   - Enter IPFS hash and metadata
   - Click "Add Record"
   - Note: You must have access granted by the patient

2. **View Patient Records**
   - Enter patient's wallet address
   - Click "Load Records"
   - View all records you have access to

3. **Get Decryption Key**
   - Enter patient's address and record ID
   - Click "Get Key"
   - Use your private key to decrypt the returned key
   - Use decrypted AES key to decrypt the IPFS file

## Security Notes

### Current Implementation (Demo)
- Simplified encryption for demonstration purposes
- Keys stored in browser sessionStorage
- Basic key generation using Web Crypto API

### Production Recommendations
1. **Use Proper Encryption**
   - Implement RSA-OAEP for key encryption
   - Use AES-256-GCM for file encryption
   - Proper key derivation functions

2. **Secure Key Storage**
   - Never store private keys in localStorage/sessionStorage
   - Use hardware wallets or secure enclaves
   - Implement proper key management systems

3. **IPFS Privacy**
   - Always encrypt files before uploading to IPFS
   - Use private IPFS networks for sensitive data
   - Consider additional access control layers

4. **Smart Contract Security**
   - Conduct security audits
   - Implement rate limiting
   - Add emergency stop mechanisms
   - Use proxy patterns for upgradeability

## IPFS Integration

### Uploading Files to IPFS

#### Using Pinata (Recommended)
1. Sign up at [pinata.cloud](https://pinata.cloud)
2. Get your API keys
3. Use their web interface or API to upload files
4. Copy the CID (IPFS hash)

#### Using Infura
```bash
# Install IPFS HTTP client
npm install ipfs-http-client

# Upload file
const ipfs = create({ host: 'ipfs.infura.io', port: 5001, protocol: 'https' })
const { cid } = await ipfs.add(fileBuffer)
```

#### Using Local IPFS Node
```bash
# Install IPFS
# See: https://docs.ipfs.io/install/

# Start daemon
ipfs daemon

# Add file
ipfs add your-file.pdf
```

## Troubleshooting

### MetaMask Not Connecting
- Make sure MetaMask is installed and unlocked
- Check that you're on the correct network
- Try refreshing the page

### Transaction Failing
- Check that you have enough ETH for gas
- Verify the contract address is correct
- Make sure you're registered (patient or doctor)
- Check that you have the required permissions

### Records Not Loading
- Verify you're connected with the correct account
- Check browser console for errors
- Make sure the contract is deployed correctly

### IPFS Links Not Working
- Some IPFS gateways may be slow
- Try alternative gateways:
  - `https://ipfs.io/ipfs/`
  - `https://gateway.pinata.cloud/ipfs/`
  - `https://cloudflare-ipfs.com/ipfs/`

## Development

### Adding New Features

1. **Update Smart Contract**
   - Modify `contracts/project.sol`
   - Redeploy contract
   - Update ABI in `app.js`

2. **Update Frontend**
   - Add UI elements in `index.html`
   - Add styles in `styles.css`
   - Implement functionality in `app.js`

### Testing

1. **Test on Local Network**
   - Use Hardhat local node
   - Create test accounts
   - Test all workflows

2. **Test on Testnet**
   - Deploy to Sepolia/Goerli
   - Get testnet ETH from faucets
   - Test with real transactions

## Technology Stack

- **Web3.js** - Ethereum JavaScript API
- **MetaMask** - Browser wallet
- **Web Crypto API** - Cryptographic operations
- **IPFS** - Decentralized file storage
- **Vanilla JavaScript** - No frameworks for simplicity

## License

MIT

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review browser console for errors
3. Check MetaMask activity tab for transaction details
4. Verify contract deployment and address

## Future Enhancements

- [ ] Implement proper RSA encryption
- [ ] Add file upload to IPFS directly from frontend
- [ ] Implement batch operations
- [ ] Add record search and filtering
- [ ] Implement audit trail viewing
- [ ] Add doctor verification system
- [ ] Multi-signature for sensitive operations
- [ ] Integration with EHR systems
- [ ] Mobile-responsive improvements
- [ ] Progressive Web App (PWA) support

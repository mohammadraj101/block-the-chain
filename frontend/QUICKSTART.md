# Quick Start Guide

## The contract is deployed!

**Contract Address:** `0x60357129256815f4b249A8f1F668Ca06adDcdd98`
**Network:** iitbhilaiBlockchain (Chain ID: 491002)

## Setup Steps

### 1. Configure MetaMask

Add the custom network to MetaMask:

- **Network Name:** IIT Bhilai Blockchain
- **RPC URL:** `http://10.10.0.60:8550`
- **Chain ID:** `491002`
- **Currency Symbol:** ETH (or your custom symbol)

### 2. Import Account (Optional)

If you want to use the deployment account that has ETH:
- Private Key: `68413cdef6e6ec58fd51c5e3cf3bcb018c363093c9b80841b6ba81aafea7b6c7`
- **WARNING:** Only use this for testing! Never use this key in production.

### 3. Start the Frontend

From the frontend directory:

```bash
cd /home/raj/blockchain/frontend
python3 -m http.server 8000
```

Or use any other web server:
```bash
npx http-server -p 8000
```

### 4. Open in Browser

Navigate to: **http://localhost:8000** or **http://127.0.0.1:8000**

### 5. Connect Wallet

1. Click "Connect Wallet"
2. Select MetaMask
3. Make sure you're on the IIT Bhilai Blockchain network
4. Approve the connection

### 6. Register

First time users need to register:
- Select "Patient" or "Doctor"
- If Doctor, enter your name
- Click "Register"
- Approve the transaction in MetaMask
- Wait for confirmation (~few seconds)
- Page will reload automatically

### 7. Start Using

**As Patient:**
- Add medical records (IPFS hash + metadata)
- Grant access to doctors
- Share encryption keys with doctors
- View your records

**As Doctor:**
- Add records for patients (if you have access)
- View patient records (if granted access)
- Retrieve encryption keys for records

## Troubleshooting

### Error: "Wrong network"
- Make sure MetaMask is connected to IIT Bhilai Blockchain network (Chain ID: 491002)

### Error: "User denied transaction"
- Click "Reject" accidentally? Just try the action again

### Error: "Insufficient funds"
- Make sure your account has ETH on the IIT Bhilai network
- Contact your network administrator for test ETH

### Contract not responding
- Verify the contract address in app.js is: `0x60357129256815f4b249A8f1F668Ca06adDcdd98`
- Make sure the blockchain node is running at `http://10.10.0.60:8550`

## Testing Workflow

### Test as Patient:
1. Register as Patient
2. Add a test record:
   - IPFS Hash: `QmTest123456789` (fake for testing)
   - Metadata: `Test X-Ray - 2024-01-01`
3. Get another wallet address to use as "Doctor"
4. Grant access to that doctor address
5. Generate an AES key (or use test key like `0x1234...`)
6. Share the key with the doctor

### Test as Doctor:
1. Switch to different MetaMask account
2. Register as Doctor with name "Dr. Test"
3. Ask patient for their address
4. View patient records (after patient grants access)
5. Get encryption key for a specific record

## Ready to Go!

Your Patient Record System is now live and ready to use. Refresh your browser if the frontend is already open to get the updated contract address.

# 📤 File Upload Feature Guide

## ✅ New Feature: Upload PDF Files Directly!

Patients can now upload PDF medical records directly through the interface. The file will be uploaded to IPFS and the hash will be stored on the blockchain automatically.

## What's New

### For Patients:
1. **Upload PDF Files** - Select and upload medical record PDFs
2. **Automatic IPFS Integration** - Files are uploaded to IPFS automatically
3. **Progress Bar** - See upload progress in real-time
4. **Grant Doctor Access** - Share records with specific doctors
5. **Share Encryption Keys** - Allow doctors to decrypt records

## How to Use

### Step 1: Register as Patient
1. Connect your wallet
2. Register as a Patient
3. Wait for confirmation

### Step 2: Upload a Medical Record
1. Go to "Upload New Medical Record" section
2. Click "Choose File" and select a PDF
3. Enter a description (e.g., "X-Ray - Left Arm - 2024-11-21")
4. Click "Upload & Add Record"
5. Wait for:
   - ✅ File upload to IPFS (with progress bar)
   - ✅ Blockchain transaction confirmation
6. Done! Your record is now on the blockchain

### Step 3: Grant Access to a Doctor
1. Get the doctor's wallet address
2. Go to "Manage Doctor Access"
3. Enter the doctor's address
4. Click "Grant Access"
5. Approve the transaction

### Step 4: Share Encryption Key
1. Go to "Share Record Key with Doctor"
2. Enter:
   - Doctor's address
   - Record ID (from "My Records")
   - AES key (encryption key for the PDF)
3. Click "Share Key"

## IPFS Upload Methods

The application supports 3 upload methods:

### 1. Simulated (Default - For Testing)
- **What**: Generates fake IPFS hashes for testing
- **Use**: Testing the interface without real IPFS
- **File**: Actually selected but not uploaded anywhere
- **Hash**: Starts with "Qm..." (looks real but fake)

**To use**: Already configured (default mode)

### 2. Pinata (Recommended for Production)
- **What**: Free IPFS pinning service
- **Pros**: Easy to use, free tier available, reliable
- **Setup**:
  1. Sign up at https://pinata.cloud
  2. Get API keys from dashboard
  3. Edit `ipfs-helper.js`:
     ```javascript
     PINATA_API_KEY: 'your_api_key_here',
     PINATA_SECRET_KEY: 'your_secret_key_here',
     ```
  4. Change upload method in `app.js` line 302:
     ```javascript
     'pinata'  // instead of 'simulated'
     ```

### 3. Local IPFS Node
- **What**: Your own IPFS daemon running locally
- **Pros**: Full control, private, no third party
- **Setup**:
  1. Install IPFS: https://docs.ipfs.io/install/
  2. Start daemon: `ipfs daemon`
  3. Ensure it's running on `localhost:5001`
  4. Change upload method in `app.js` line 302:
     ```javascript
     'local'  // instead of 'simulated'
     ```

## Current Setup (Simulated Mode)

Currently set to **simulated mode** for easy testing:
- ✅ Works immediately without any setup
- ✅ Shows full workflow (file selection, progress, blockchain)
- ✅ Generates realistic IPFS hashes
- ⚠️ Files not actually uploaded (for testing only)

**To switch to real IPFS**: Follow Pinata or Local IPFS setup above.

## Complete Patient Workflow Example

### Scenario: Patient uploads X-Ray and shares with doctor

```
1. Patient Actions:
   ├─ Connect wallet (0xPatient123...)
   ├─ Register as Patient
   ├─ Upload X-Ray PDF file
   │  ├─ Select: xray_left_arm.pdf
   │  ├─ Description: "X-Ray - Left Arm - Nov 2024"
   │  ├─ Upload → IPFS hash: QmABC123...
   │  └─ Record ID: 1 (on blockchain)
   ├─ Grant access to Dr. Smith
   │  └─ Doctor address: 0xDoctor456...
   └─ Share encryption key for Record #1
      ├─ Doctor: 0xDoctor456...
      ├─ Record ID: 1
      └─ AES Key: 0x789def... (encrypted with doctor's public key)

2. Doctor Actions:
   ├─ Connect wallet (0xDoctor456...)
   ├─ Register as Doctor
   ├─ View patient records
   │  ├─ Enter patient address: 0xPatient123...
   │  └─ See Record #1: "X-Ray - Left Arm - Nov 2024"
   ├─ Get encryption key
   │  ├─ Patient: 0xPatient123...
   │  ├─ Record ID: 1
   │  └─ Receives: 0x789def...
   └─ Download file from IPFS
      ├─ IPFS hash: QmABC123...
      ├─ Decrypt with key
      └─ View X-Ray PDF
```

## Files Structure

```
frontend/
├── index.html           # UI with file upload input
├── styles.css           # Styling for upload progress bar
├── app.js               # Upload and blockchain integration
├── ipfs-helper.js       # IPFS upload logic (NEW!)
├── crypto-utils.js      # Encryption helpers
└── FILE_UPLOAD_GUIDE.md # This guide
```

## Key Features

### 1. File Validation
- ✅ Only PDF files allowed
- ✅ Max file size: 10MB
- ✅ Shows error if invalid

### 2. Progress Tracking
- ✅ Real-time progress bar
- ✅ Upload percentage display
- ✅ Status messages

### 3. Blockchain Integration
- ✅ Automatic record creation
- ✅ IPFS hash stored on-chain
- ✅ Metadata included

### 4. Access Control
- ✅ Patient grants/revokes access
- ✅ Doctors can only view with permission
- ✅ Key sharing for decryption

## Troubleshooting

### "Please select a PDF file"
- Make sure you selected a file
- Only PDF files are accepted

### "File size must be less than 10MB"
- Your file is too large
- Compress the PDF or split into multiple files

### "Only PDF files are allowed"
- You selected a non-PDF file
- Convert your file to PDF first

### Upload stuck at 0%?
- Check browser console (F12) for errors
- If using Pinata: Verify API keys are correct
- If using Local: Make sure IPFS daemon is running

### "Pinata API keys not configured"
- You're trying to use Pinata without API keys
- Either set up API keys or use simulated mode

### Transaction failed?
- Check MetaMask for error details
- Make sure you have enough ETH for gas
- Verify you're registered as a patient

## Security Notes

### Encryption (Important!)
The current implementation uses **simulated encryption** for demo purposes.

**For Production:**
1. Generate real AES keys for each file
2. Encrypt PDF before uploading to IPFS
3. Encrypt AES key with doctor's public key before sharing
4. Use proper RSA-OAEP or similar encryption

### Example Production Flow:
```javascript
// 1. Generate AES key
const aesKey = CryptoUtils.generateAESKey();

// 2. Encrypt PDF with AES
const encryptedPDF = encryptFileWithAES(pdfFile, aesKey);

// 3. Upload encrypted PDF to IPFS
const ipfsHash = await IPFSHelper.uploadFile(encryptedPDF);

// 4. When sharing with doctor:
const doctorPublicKey = await contract.methods.getDoctorPublicKeyHash(doctorAddress).call();
const encryptedKey = encryptKeyWithPublicKey(aesKey, doctorPublicKey);

// 5. Share encrypted key
await contract.methods.shareKeyWithDoctor(doctorAddress, recordId, encryptedKey).send(...);
```

## Next Steps

1. **Hard refresh** your browser: `Ctrl+Shift+R`
2. **Connect wallet** and register
3. **Try uploading** a test PDF
4. **Test with second account** as doctor
5. **Verify access control** works

## Production Checklist

Before going live:
- [ ] Set up Pinata or local IPFS (not simulated)
- [ ] Implement real file encryption
- [ ] Test with multiple users
- [ ] Add file size limits enforcement
- [ ] Implement proper key management
- [ ] Add audit logging
- [ ] Security audit
- [ ] Backup strategy for IPFS files

## Demo Mode (Current)

Perfect for:
- ✅ Testing the interface
- ✅ Understanding the workflow
- ✅ Demoing to stakeholders
- ✅ Development and debugging

Not for:
- ❌ Production use
- ❌ Real patient data
- ❌ HIPAA compliance

## Get Started Now!

Hard refresh your browser (`Ctrl+Shift+R`) and try uploading a PDF file. The system is ready to use! 🎉

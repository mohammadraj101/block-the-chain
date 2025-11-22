/**
 * Patient Record System - Frontend Application
 * Web3 Integration for Blockchain Patient Records
 */

let web3;
let contract;
let currentAccount;
let userRole = null; // 'patient' or 'doctor'

// Contract configuration
const CONTRACT_ADDRESS = '0x95640Fc5c586FA7C15Fb90f9bFb92cb4F127af69';
let CONTRACT_ABI = null;

// Load ABI from compiled contract artifact
async function loadContractABI() {
    try {
        const response = await fetch('./contract-abi.json');
        const artifact = await response.json();
        CONTRACT_ABI = artifact.abi;
        console.log('✓ Contract ABI loaded from artifact');
        return true;
    } catch (error) {
        console.error('✗ Failed to load contract ABI:', error);
        showError('Failed to load contract ABI. Please refresh the page.');
        return false;
    }
}

// Initialize Web3 and connect wallet
async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            // Get accounts (will prompt if not already connected)
            let accounts;
            try {
                accounts = await window.ethereum.request({ method: 'eth_accounts' });
                if (accounts.length === 0) {
                    accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
                }
            } catch (err) {
                accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            }

            currentAccount = accounts[0];

            web3 = new Web3(window.ethereum);
            contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);

            document.getElementById('walletAddress').textContent = formatAddress(currentAccount);
            document.getElementById('walletInfo').classList.remove('hidden');
            document.getElementById('connectWallet').style.display = 'none';

            // Check user role
            await checkUserRole();

            // Listen for account changes (remove existing listener first)
            window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
            window.ethereum.on('accountsChanged', handleAccountsChanged);

            showSuccess('Wallet connected successfully!');
        } catch (error) {
            showError('Failed to connect wallet: ' + error.message);
        }
    } else {
        showError('Please install MetaMask or another Web3 wallet!');
    }
}

async function checkUserRole() {
    try {
        const isPatient = await contract.methods.isPatient(currentAccount).call();
        const isDoctor = await contract.methods.isDoctor(currentAccount).call();

        // Check if keys exist in sessionStorage
        const keyPair = CryptoUtils.getKeyPair(currentAccount);
        const hasKeys = keyPair && keyPair.publicKey && keyPair.publicKey.includes('-----BEGIN PUBLIC KEY-----');

        if (isPatient) {
            userRole = 'patient';
            document.getElementById('userRole').textContent = 'Patient';
            document.getElementById('userRole').classList.add('badge', 'patient');

            if (!hasKeys) {
                // Registered on blockchain but no keys in browser
                console.warn('⚠️ You are registered on blockchain but have no keys in this browser');
                showError('Your encryption keys are missing. Please re-register to generate new keys for this browser.');
                document.getElementById('registrationSection').classList.remove('hidden');
            } else {
                document.getElementById('patientDashboard').classList.remove('hidden');
            }
        } else if (isDoctor) {
            userRole = 'doctor';
            document.getElementById('userRole').textContent = 'Doctor';
            document.getElementById('userRole').classList.add('badge', 'doctor');

            if (!hasKeys) {
                // Registered on blockchain but no keys in browser
                console.warn('⚠️ You are registered on blockchain but have no keys in this browser');
                showError('Your encryption keys are missing. Please re-register to generate new keys for this browser.');
                document.getElementById('registrationSection').classList.remove('hidden');
            } else {
                document.getElementById('doctorDashboard').classList.remove('hidden');
            }
        } else {
            // Not registered on blockchain
            document.getElementById('registrationSection').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error checking user role:', error);
        document.getElementById('registrationSection').classList.remove('hidden');
    }
}

function handleAccountsChanged(accounts) {
    if (accounts.length === 0) {
        showError('Please connect to MetaMask');
    } else {
        currentAccount = accounts[0];
        location.reload();
    }
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout? This will clear your private keys from this browser.\n\nYou will need to register again to generate new keys.')) {
        console.log('Logging out...');

        // Clear private keys from sessionStorage
        if (currentAccount) {
            CryptoUtils.clearKeyPair(currentAccount);
            console.log('Cleared key pair for:', currentAccount);
        }

        // Clear all session and local storage
        sessionStorage.clear();
        localStorage.clear();
        console.log('SessionStorage and localStorage cleared');

        // Show success and reload
        showSuccess('Logged out successfully. Redirecting...');

        // Disconnect wallet and reload
        setTimeout(() => {
            // Force full page reload to clear all state
            window.location.href = window.location.origin + window.location.pathname;
        }, 1000);
    }
}

// Registration
async function register() {
    const userType = document.querySelector('input[name="userType"]:checked').value;
    const registerBtn = document.getElementById('registerBtn');

    try {
        registerBtn.disabled = true;
        registerBtn.textContent = 'Registering...';

        console.log('Starting registration as:', userType);

        // Check if already registered on blockchain
        const isPatient = await contract.methods.isPatient(currentAccount).call();
        const isDoctor = await contract.methods.isDoctor(currentAccount).call();
        const isAlreadyRegistered = isPatient || isDoctor;

        // Generate key pair for the user
        console.log('Generating key pair...');
        const keyPair = await CryptoUtils.generateKeyPair();
        console.log('✓ RSA-2048 key pair generated');
        console.log('✓ Key pair generated, public key PEM length:', keyPair.publicKey.length);

        // Convert PEM public key to bytes for blockchain storage
        const publicKeyBytes = CryptoUtils.publicKeyToBytes(keyPair.publicKey);
        console.log('✓ Public key bytes length:', publicKeyBytes.length);

        if (publicKeyBytes.length > 512) {
            throw new Error('Public key too large: ' + publicKeyBytes.length + ' bytes (max 512)');
        }

        if (userType === 'patient') {
            if (isAlreadyRegistered && isPatient) {
                // Update existing patient public key
                console.log('✓ Updating patient public key...');
                const tx = await contract.methods.updatePatientPublicKey(publicKeyBytes).send({ from: currentAccount, gas: 10000000 });
                console.log('✓ Patient public key updated! Tx:', tx.transactionHash);
                showSuccess('New encryption keys generated and registered successfully!');
            } else {
                // New registration
                console.log('✓ Submitting patient registration transaction...');
                const tx = await contract.methods.registerPatient(publicKeyBytes).send({ from: currentAccount, gas: 10000000 });
                console.log('✓ Patient registered! Tx:', tx.transactionHash);
                showSuccess('Registered as Patient successfully!');
            }

            // Update UI for patient
            userRole = 'patient';
            document.getElementById('userRole').textContent = 'Patient';
            document.getElementById('userRole').classList.add('badge', 'patient');
            document.getElementById('registrationSection').classList.add('hidden');
            document.getElementById('patientDashboard').classList.remove('hidden');
            document.getElementById('utilitySection').classList.remove('hidden');
        } else {
            const doctorName = document.getElementById('doctorName').value;
            if (!doctorName) {
                throw new Error('Please enter doctor name');
            }

            if (isAlreadyRegistered && isDoctor) {
                // Update existing doctor public key
                console.log('✓ Updating doctor public key...');
                const tx = await contract.methods.updateDoctorPublicKey(publicKeyBytes).send({ from: currentAccount, gas: 10000000 });
                console.log('✓ Doctor public key updated! Tx:', tx.transactionHash);
                showSuccess('New encryption keys generated and registered successfully!');
            } else {
                // New registration
                console.log('✓ Submitting doctor registration transaction...');
                const tx = await contract.methods.registerDoctor(publicKeyBytes, doctorName).send({ from: currentAccount, gas: 10000000 });
                console.log('✓ Doctor registered! Tx:', tx.transactionHash);
                showSuccess('Registered as Doctor successfully!');
            }

            // Update UI for doctor
            userRole = 'doctor';
            document.getElementById('userRole').textContent = 'Doctor';
            document.getElementById('userRole').classList.add('badge', 'doctor');
            document.getElementById('registrationSection').classList.add('hidden');
            document.getElementById('doctorDashboard').classList.remove('hidden');
            document.getElementById('utilitySection').classList.remove('hidden');
        }

        // Store key pair
        CryptoUtils.storeKeyPair(currentAccount, keyPair);

        // Verify storage
        const storedKeyPair = CryptoUtils.getKeyPair(currentAccount);
        if (storedKeyPair && storedKeyPair.publicKey) {
            console.log('✓ Key pair verified in sessionStorage');
            console.log('✓ Public key format:', storedKeyPair.publicKey.substring(0, 50) + '...');
            console.log('✓ Private key exists:', storedKeyPair.privateKey ? 'Yes' : 'No');
        } else {
            console.error('❌ Failed to verify key pair in sessionStorage!');
        }

        console.log('✓ Registration complete!');
        registerBtn.disabled = false;
        registerBtn.textContent = 'Register';
    } catch (error) {
        console.error('Registration error:', error);
        showError('Registration failed: ' + error.message);
        registerBtn.disabled = false;
        registerBtn.textContent = 'Register';
    }
}

// Patient Functions

// Upload file to IPFS and add record (WITH ENCRYPTION)
async function uploadAndAddRecord() {
    const fileInput = document.getElementById('recordFile');
    const metadata = document.getElementById('metadata').value;
    const uploadBtn = document.getElementById('uploadRecordBtn');

    if (!fileInput.files || fileInput.files.length === 0) {
        showError('Please select a PDF file');
        return;
    }

    if (!metadata) {
        showError('Please enter a description');
        return;
    }

    const file = fileInput.files[0];

    try {
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Processing...';

        // Show progress bar
        const progressDiv = document.getElementById('uploadProgress');
        const progressBar = document.getElementById('progressBarFill');
        const uploadStatus = document.getElementById('uploadStatus');
        progressDiv.classList.remove('hidden');

        // Step 1: Generate AES key
        uploadStatus.textContent = 'Generating encryption key...';
        progressBar.style.width = '10%';
        const aesKey = CryptoUtils.generateAESKey();
        console.log('AES key generated');

        // Step 2: Encrypt PDF with AES
        uploadStatus.textContent = 'Encrypting PDF...';
        progressBar.style.width = '20%';
        const { encryptedData, iv } = await CryptoUtils.encryptPDF(file, aesKey);
        console.log('PDF encrypted');

        // Step 3: Create encrypted blob for IPFS
        uploadStatus.textContent = 'Preparing for IPFS...';
        progressBar.style.width = '30%';
        const encryptedBlob = CryptoUtils.createEncryptedBlob(encryptedData, iv);
        console.log('Encrypted blob created, size:', encryptedBlob.size, 'bytes');

        // Step 4: Upload encrypted PDF to IPFS via Pinata (accessible from any device)
        uploadStatus.textContent = 'Uploading to IPFS via Pinata...';
        const ipfsHash = await IPFSHelper.uploadFile(encryptedBlob, (progress) => {
            const adjustedProgress = 30 + (progress * 0.3); // 30% to 60%
            progressBar.style.width = adjustedProgress + '%';
            uploadStatus.textContent = `Uploading to IPFS... ${Math.round(progress)}%`;
        }, 'pinata', true); // Use Pinata for reliable IPFS uploads

        console.log('Encrypted PDF uploaded to IPFS:', ipfsHash);
        progressBar.style.width = '60%';

        // Step 5: Get patient's own public key from storage
        uploadStatus.textContent = 'Encrypting AES key...';
        const keyPair = CryptoUtils.getKeyPair(currentAccount);
        if (!keyPair || !keyPair.publicKey) {
            throw new Error('Public key not found. Please clear browser data and register again.');
        }

        // Check if public key is in correct PEM format
        if (!keyPair.publicKey.includes('-----BEGIN PUBLIC KEY-----')) {
            console.error('Public key is not in PEM format:', keyPair.publicKey.substring(0, 50));
            throw new Error('Public key is in wrong format. Please clear sessionStorage and register again:\n\n' +
                           'In console, run: sessionStorage.clear(); location.reload();');
        }

        // Step 6: Encrypt AES key with patient's own public key
        const encryptedAESKey = CryptoUtils.encryptAESKeyWithRSA(aesKey, keyPair.publicKey);
        const encryptedAESKeyBytes = CryptoUtils.encryptedKeyToBytes(encryptedAESKey);
        console.log('AES key encrypted with patient public key, size:', encryptedAESKeyBytes.length, 'bytes');
        progressBar.style.width = '70%';

        // Step 7: Store on blockchain
        uploadStatus.textContent = 'Adding to blockchain...';
        const tx = await contract.methods.addRecord(ipfsHash, metadata, encryptedAESKeyBytes)
            .send({ from: currentAccount, gas: 10000000 });

        progressBar.style.width = '100%';
        showSuccess('Record encrypted, uploaded, and added successfully!');
        console.log('Transaction:', tx.transactionHash);
        console.log('IPFS:', ipfsHash, '(encrypted)');

        // Clear inputs
        fileInput.value = '';
        document.getElementById('metadata').value = '';
        setTimeout(() => {
            progressDiv.classList.add('hidden');
            progressBar.style.width = '0%';
        }, 2000);

    } catch (error) {
        console.error('Upload error:', error);
        showError('Failed to upload: ' + error.message);
    } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = 'Upload & Add Record';
    }
}

// Add record with manual IPFS hash (Advanced users only - requires pre-encrypted data)
async function addRecord() {
    const ipfsHash = document.getElementById('ipfsHash').value;
    const metadata = document.getElementById('metadata').value;
    const encryptedKeyHex = document.getElementById('manualEncryptedKey').value;

    if (!ipfsHash || !metadata) {
        showError('Please fill in all fields');
        return;
    }

    if (!encryptedKeyHex || encryptedKeyHex.length < 10) {
        showError('Please provide the encrypted AES key (hex format). Use the "Upload & Add Record" button for automatic encryption.');
        return;
    }

    try {
        // Convert hex to bytes
        const encryptedKeyBytes = CryptoUtils.hexToBytes(encryptedKeyHex);

        const tx = await contract.methods.addRecord(ipfsHash, metadata, encryptedKeyBytes).send({ from: currentAccount, gas: 10000000 });
        showSuccess('Record added successfully! Transaction: ' + tx.transactionHash);

        document.getElementById('ipfsHash').value = '';
        document.getElementById('metadata').value = '';
        document.getElementById('manualEncryptedKey').value = '';
    } catch (error) {
        showError('Failed to add record: ' + error.message);
    }
}

async function grantAccess() {
    const doctorAddress = document.getElementById('doctorAddress').value;
    const grantBtn = document.getElementById('grantAccessBtn');

    if (!web3.utils.isAddress(doctorAddress)) {
        showError('Invalid doctor address');
        return;
    }

    try {
        grantBtn.disabled = true;
        grantBtn.textContent = 'Processing...';

        // Validate: Check if doctor is registered
        console.log('Checking if doctor is registered:', doctorAddress);
        const isDoctorRegistered = await contract.methods.isDoctor(doctorAddress).call();
        if (!isDoctorRegistered) {
            throw new Error('This address is not registered as a doctor. Please ask them to register first.');
        }

        // Validate: Check if already has access
        const hasAccess = await contract.methods.checkAccess(currentAccount, doctorAddress).call();
        if (hasAccess) {
            throw new Error('This doctor already has access to your records.');
        }

        // Step 1: Grant access permission
        console.log('Granting access to doctor:', doctorAddress);
        await contract.methods.grantAccess(doctorAddress).send({ from: currentAccount, gas: 10000000 });
        showSuccess('Access granted! Now sharing encryption keys...');

        // Step 2: Get patient's private key
        const keyPair = CryptoUtils.getKeyPair(currentAccount);
        if (!keyPair || !keyPair.privateKey) {
            throw new Error('Private key not found. Keys must be shared manually.');
        }

        // Step 3: Get doctor's public key from blockchain
        console.log('Fetching doctor public key from blockchain...');
        const doctorPublicKeyBytes = await contract.methods.getDoctorPublicKey(doctorAddress).call();
        console.log('Doctor public key bytes length:', doctorPublicKeyBytes.length, 'bytes');

        if (!doctorPublicKeyBytes || doctorPublicKeyBytes.length === 0) {
            throw new Error('Doctor has no public key registered. Make sure the doctor is registered first.');
        }

        let doctorPublicKey;
        try {
            doctorPublicKey = CryptoUtils.bytesToPublicKey(doctorPublicKeyBytes);
        } catch (error) {
            throw new Error('Failed to process doctor public key: ' + error.message);
        }
        console.log('Doctor public key retrieved successfully');

        // Step 4: Get all patient's records
        console.log('Fetching patient records...');
        const records = await contract.methods.getMyRecords().call({ from: currentAccount });
        console.log('Found', records.length, 'records');

        if (records.length === 0) {
            showSuccess('Access granted successfully! (No records to share yet)');
            grantBtn.disabled = false;
            grantBtn.textContent = 'Grant Access';
            return;
        }

        // Step 5: Re-encrypt all AES keys for the doctor
        const recordIds = [];
        const reEncryptedKeys = [];

        console.log('Starting key re-encryption for', records.length, 'records...');

        for (let i = 0; i < records.length; i++) {
            const record = records[i];
            try {
                console.log(`\n📋 Processing record #${record.id}...`);
                console.log('  - Record IPFS hash:', record.ipfsHash);
                console.log('  - Record metadata:', record.metadata);

                // Get patient's encrypted AES key
                const patientEncryptedKeyBytes = record.encryptedAESKey;
                console.log('  - Patient encrypted key type:', typeof patientEncryptedKeyBytes);
                console.log('  - Patient encrypted key length:', patientEncryptedKeyBytes?.length || 'undefined');

                if (!patientEncryptedKeyBytes || patientEncryptedKeyBytes.length === 0) {
                    console.log(`⚠️  Record #${record.id} has no encryption key, skipping`);
                    continue;
                }

                // Decrypt AES key with patient's private key
                console.log('  - Decrypting patient key with patient private key...');
                const patientEncryptedKey = CryptoUtils.bytesToEncryptedKey(patientEncryptedKeyBytes);
                const aesKey = CryptoUtils.decryptAESKeyWithRSA(patientEncryptedKey, keyPair.privateKey);
                console.log('  - AES key decrypted successfully');

                // Re-encrypt with doctor's public key
                console.log('  - Re-encrypting AES key with doctor public key...');
                const doctorEncryptedKey = CryptoUtils.encryptAESKeyWithRSA(aesKey, doctorPublicKey);
                const doctorEncryptedKeyBytes = CryptoUtils.encryptedKeyToBytes(doctorEncryptedKey);
                console.log('  - Doctor encrypted key length:', doctorEncryptedKeyBytes.length, 'bytes');
                console.log('  - Doctor encrypted key (hex):', CryptoUtils.bytesToHex(doctorEncryptedKeyBytes).substring(0, 50) + '...');

                recordIds.push(record.id);
                reEncryptedKeys.push(doctorEncryptedKeyBytes);

                console.log(`✅ Record #${record.id} key re-encrypted successfully`);
            } catch (error) {
                console.error(`❌ Failed to process record #${record.id}:`, error);
                // Continue with other records
            }
        }

        console.log('\n📊 Key re-encryption summary:');
        console.log('  - Records processed:', recordIds.length);
        console.log('  - Record IDs:', recordIds);
        console.log('  - Keys to share:', reEncryptedKeys.length);

        if (recordIds.length === 0) {
            showSuccess('Access granted successfully! (No keys to share)');
            grantBtn.disabled = false;
            grantBtn.textContent = 'Grant Access';
            return;
        }

        // Step 6: Share all keys in batch
        // Convert Uint8Array keys to hex format for contract transmission
        const reEncryptedKeysHex = reEncryptedKeys.map((key, idx) => {
            const hex = CryptoUtils.bytesToHex(key);
            console.log(`  - Key ${idx} (record ${recordIds[idx]}): ${hex.substring(0, 50)}... (${key.length} bytes)`);
            return hex;
        });

        console.log('\n🔗 Submitting shareAllKeysWithDoctor transaction...');
        console.log('  - Doctor address:', doctorAddress);
        console.log('  - Record IDs:', recordIds);
        console.log('  - Number of keys:', reEncryptedKeysHex.length);

        const tx = await contract.methods.shareAllKeysWithDoctor(doctorAddress, recordIds, reEncryptedKeysHex)
            .send({ from: currentAccount, gas: 10000000 });

        console.log('✅ Transaction confirmed!');
        console.log('  - TX hash:', tx.transactionHash);
        console.log('  - Block number:', tx.blockNumber);
        console.log('  - Gas used:', tx.gasUsed);

        showSuccess(`Access granted and ${recordIds.length} encryption keys shared successfully!`);
        console.log('✅ All keys shared with doctor');

    } catch (error) {
        console.error('Grant access error:', error);
        showError('Failed to grant access: ' + error.message);
    } finally {
        grantBtn.disabled = false;
        grantBtn.textContent = 'Grant Access';
    }
}

async function revokeAccess() {
    const doctorAddress = document.getElementById('doctorAddress').value;

    if (!web3.utils.isAddress(doctorAddress)) {
        showError('Invalid doctor address');
        return;
    }

    try {
        await contract.methods.revokeAccess(doctorAddress).send({ from: currentAccount, gas: 10000000 });
        showSuccess('Access revoked from doctor successfully!');
    } catch (error) {
        showError('Failed to revoke access: ' + error.message);
    }
}

// Manual key sharing removed - now automatic via grantAccess()

async function loadMyRecords() {
    try {
        const records = await contract.methods.getMyRecords().call({ from: currentAccount });
        displayRecords(records, 'myRecordsList', true);
    } catch (error) {
        showError('Failed to load records: ' + error.message);
    }
}

// Doctor Functions
async function doctorUploadRecord() {
    const patientAddress = document.getElementById('doctorPatientAddress').value;
    const fileInput = document.getElementById('doctorRecordFile');
    const metadata = document.getElementById('doctorRecordMetadata').value;
    const uploadBtn = document.getElementById('doctorUploadRecordBtn');

    // Validate inputs
    if (!web3.utils.isAddress(patientAddress)) {
        showError('Invalid patient address');
        return;
    }

    if (!fileInput.files || fileInput.files.length === 0) {
        showError('Please select a PDF file');
        return;
    }

    if (!metadata) {
        showError('Please enter a description');
        return;
    }

    const file = fileInput.files[0];

    try {
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Processing...';

        // Step 1: Verify doctor has access to this patient
        console.log('✓ Checking access to patient:', patientAddress);
        const hasAccess = await contract.methods.checkAccess(patientAddress, currentAccount).call();
        if (!hasAccess) {
            throw new Error('You do not have access to this patient. Ask them to grant you access first.');
        }
        console.log('✓ Access verified');

        // Show progress bar
        const progressDiv = document.getElementById('doctorUploadProgress');
        const progressBar = document.getElementById('doctorProgressBarFill');
        const uploadStatus = document.getElementById('doctorUploadStatus');
        progressDiv.classList.remove('hidden');

        // Step 2: Get patient's public key for encrypting the AES key
        uploadStatus.textContent = 'Fetching patient public key...';
        progressBar.style.width = '10%';
        const patientPublicKeyBytes = await contract.methods.getPatientPublicKey(patientAddress).call();
        if (!patientPublicKeyBytes || patientPublicKeyBytes.length === 0) {
            throw new Error('Patient has no public key registered');
        }
        const patientPublicKey = CryptoUtils.bytesToPublicKey(patientPublicKeyBytes);
        console.log('✓ Patient public key retrieved');

        // Step 3: Generate AES key
        uploadStatus.textContent = 'Generating encryption key...';
        progressBar.style.width = '15%';
        const aesKey = CryptoUtils.generateAESKey();
        console.log('✓ AES key generated');

        // Step 4: Encrypt PDF with AES
        uploadStatus.textContent = 'Encrypting PDF...';
        progressBar.style.width = '25%';
        const { encryptedData, iv } = await CryptoUtils.encryptPDF(file, aesKey);
        console.log('✓ PDF encrypted');

        // Step 5: Create encrypted blob for IPFS
        uploadStatus.textContent = 'Preparing for IPFS...';
        progressBar.style.width = '35%';
        const encryptedBlob = CryptoUtils.createEncryptedBlob(encryptedData, iv);
        console.log('✓ Encrypted blob created, size:', encryptedBlob.size, 'bytes');

        // Step 6: Upload encrypted PDF to IPFS via Pinata
        uploadStatus.textContent = 'Uploading to IPFS via Pinata...';
        const ipfsHash = await IPFSHelper.uploadFile(encryptedBlob, (progress) => {
            const adjustedProgress = 35 + (progress * 0.3); // 35% to 65%
            progressBar.style.width = adjustedProgress + '%';
            uploadStatus.textContent = `Uploading to IPFS... ${Math.round(progress)}%`;
        }, 'pinata', true);

        console.log('✓ Encrypted PDF uploaded to IPFS:', ipfsHash);
        progressBar.style.width = '65%';

        // Step 7: Encrypt AES key with patient's public key (for patient to decrypt)
        uploadStatus.textContent = 'Encrypting AES key for patient...';
        progressBar.style.width = '75%';
        const encryptedAESKey = CryptoUtils.encryptAESKeyWithRSA(aesKey, patientPublicKey);
        const encryptedAESKeyBytes = CryptoUtils.encryptedKeyToBytes(encryptedAESKey);
        console.log('✓ AES key encrypted with patient public key, size:', encryptedAESKeyBytes.length, 'bytes');

        // Step 8: Store on blockchain
        uploadStatus.textContent = 'Adding to blockchain...';
        progressBar.style.width = '85%';
        const tx = await contract.methods.addRecordForPatient(patientAddress, ipfsHash, metadata, encryptedAESKeyBytes)
            .send({ from: currentAccount, gas: 10000000 });

        progressBar.style.width = '100%';
        showSuccess('Record encrypted, uploaded, and added successfully!');
        console.log('✓ Transaction:', tx.transactionHash);
        console.log('✓ IPFS:', ipfsHash, '(encrypted)');

        // Clear inputs
        fileInput.value = '';
        document.getElementById('doctorRecordMetadata').value = '';
        document.getElementById('doctorPatientAddress').value = '';

        setTimeout(() => {
            progressDiv.classList.add('hidden');
            progressBar.style.width = '0%';
        }, 2000);

    } catch (error) {
        console.error('Upload error:', error);
        showError('Failed to upload: ' + error.message);
    } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = 'Upload & Add Record';
    }
}

async function loadPatientRecords() {
    const patientAddress = document.getElementById('patientAddressView').value;

    if (!web3.utils.isAddress(patientAddress)) {
        showError('Invalid patient address');
        return;
    }

    try {
        const records = await contract.methods.getPatientRecords(patientAddress).call({ from: currentAccount });
        // Pass patient address for doctor viewing
        displayRecords(records, 'patientRecordsList', false, patientAddress);
    } catch (error) {
        showError('Failed to load patient records: ' + error.message);
    }
}


async function deleteRecord(recordId) {
    if (!confirm('Are you sure you want to delete this record?')) {
        return;
    }

    try {
        await contract.methods.deleteRecord(recordId).send({ from: currentAccount, gas: 10000000 });
        showSuccess('Record deleted successfully!');
        loadMyRecords();
    } catch (error) {
        showError('Failed to delete record: ' + error.message);
    }
}

// Display Functions
function displayRecords(records, containerId, showDeleteBtn, patientAddress = null) {
    const container = document.getElementById(containerId);

    if (records.length === 0) {
        container.innerHTML = '<p style="color: #6b7280; padding: 20px; text-align: center;">No records found</p>';
        return;
    }

    // Store records in a global map for viewing
    if (!window.recordsMap) window.recordsMap = {};
    records.forEach(record => {
        window.recordsMap[record.id] = record;
    });

    container.innerHTML = records.map(record => {
        const hasKey = record.encryptedAESKey && record.encryptedAESKey.length > 0;
        const viewBtn = hasKey
            ? `<button class="btn btn-primary btn-sm" onclick="viewRecord(${record.id}, '${patientAddress || ''}')">🔓 View PDF</button>`
            : `<button class="btn btn-secondary btn-sm" disabled title="No encryption key available">🔒 No Key</button>`;

        return `
            <div class="record-item">
                <h4>Record #${record.id}</h4>
                <p><strong>IPFS Hash:</strong> <code>${record.ipfsHash.substring(0, 20)}...</code> <span style="font-size: 12px; color: #6b7280;">(encrypted)</span></p>
                <p><strong>Metadata:</strong> ${record.metadata}</p>
                <p><strong>Added By:</strong> ${formatAddress(record.addedBy)}</p>
                <p><strong>Timestamp:</strong> ${new Date(record.timestamp * 1000).toLocaleString()}</p>
                <p><strong>Encryption:</strong> <span style="color: #10b981;">✓ Encrypted</span></p>
                <div class="record-actions" style="margin-top: 10px; display: flex; gap: 10px;">
                    ${viewBtn}
                    ${showDeleteBtn ? `<button class="btn btn-danger btn-sm delete-btn" onclick="deleteRecord(${record.id})">Delete</button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// View record wrapper function (called from HTML onclick)
function viewRecord(recordId, patientAddress) {
    const record = window.recordsMap[recordId];
    if (!record) {
        showError('Record not found');
        return;
    }

    // Determine user type
    const userType = userRole; // 'patient' or 'doctor'
    const patientAddr = patientAddress || null;

    PDFViewer.viewRecord(record, userType, patientAddr);
}

// UI Helper Functions
function formatAddress(address) {
    return address.substring(0, 6) + '...' + address.substring(address.length - 4);
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');

    setTimeout(() => {
        errorDiv.classList.add('hidden');
    }, 5000);
}

function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    successDiv.textContent = message;
    successDiv.classList.remove('hidden');

    setTimeout(() => {
        successDiv.classList.add('hidden');
    }, 5000);
}

// Event Listeners
document.addEventListener('DOMContentLoaded', async () => {
    // Load contract ABI first (required for all operations)
    const abiLoaded = await loadContractABI();
    if (!abiLoaded) {
        console.error('Cannot proceed without ABI');
        return;
    }

    // Auto-connect if previously connected
    if (typeof window.ethereum !== 'undefined') {
        try {
            const accounts = await window.ethereum.request({ method: 'eth_accounts' });
            if (accounts.length > 0) {
                // Auto-connect to previously connected wallet
                await connectWallet();
            }
        } catch (error) {
            console.log('No previous connection found');
        }
    }

    // Wallet
    document.getElementById('connectWallet').addEventListener('click', connectWallet);
    document.getElementById('logoutBtn')?.addEventListener('click', logout);

    // Registration
    document.getElementById('registerBtn').addEventListener('click', register);
    document.querySelectorAll('input[name="userType"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const doctorNameField = document.getElementById('doctorNameField');
            if (e.target.value === 'doctor') {
                doctorNameField.classList.remove('hidden');
            } else {
                doctorNameField.classList.add('hidden');
            }
        });
    });

    // Patient actions
    document.getElementById('uploadRecordBtn')?.addEventListener('click', uploadAndAddRecord);
    document.getElementById('addRecordBtn')?.addEventListener('click', addRecord);
    document.getElementById('grantAccessBtn')?.addEventListener('click', grantAccess);
    document.getElementById('revokeAccessBtn')?.addEventListener('click', revokeAccess);
    document.getElementById('loadMyRecordsBtn')?.addEventListener('click', loadMyRecords);

    // Doctor actions
    document.getElementById('doctorUploadRecordBtn')?.addEventListener('click', doctorUploadRecord);
    document.getElementById('loadPatientRecordsBtn')?.addEventListener('click', loadPatientRecords);
});

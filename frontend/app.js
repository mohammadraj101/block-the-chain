/**
 * Patient Record System - Frontend Application
 * Web3 Integration for Blockchain Patient Records
 */

let web3;
let contract;
let currentAccount;
let userRole = null; // 'patient' or 'doctor'

// Contract configuration
const CONTRACT_ADDRESS = '0x893755C89befB1136cD275Fa9707737de3C49212'; // PatientRecordSystem deployed address (with encryption + key update functions)
const CONTRACT_ABI = [
    {
        "inputs": [{"internalType": "string","name": "_ipfsHash","type": "string"},{"internalType": "string","name": "_metadata","type": "string"},{"internalType": "bytes","name": "_encryptedAESKey","type": "bytes"}],
        "name": "addRecord",
        "outputs": [{"internalType": "uint256","name": "","type": "uint256"}],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "_patient","type": "address"},{"internalType": "string","name": "_ipfsHash","type": "string"},{"internalType": "string","name": "_metadata","type": "string"},{"internalType": "bytes","name": "_encryptedAESKey","type": "bytes"}],
        "name": "addRecordForPatient",
        "outputs": [{"internalType": "uint256","name": "","type": "uint256"}],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "p","type": "address"}],
        "name": "getPatientPublicKey",
        "outputs": [{"internalType": "bytes","name": "","type": "bytes"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "d","type": "address"}],
        "name": "getDoctorPublicKey",
        "outputs": [{"internalType": "bytes","name": "","type": "bytes"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "uint256","name": "recordId","type": "uint256"}],
        "name": "getRecordEncryptedKey",
        "outputs": [{"internalType": "bytes","name": "","type": "bytes"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "patientAddr","type": "address"},{"internalType": "address","name": "doctorAddr","type": "address"}],
        "name": "checkAccess",
        "outputs": [{"internalType": "bool","name": "","type": "bool"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "uint256","name": "_recordId","type": "uint256"}],
        "name": "deleteRecord",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "getMyRecords",
        "outputs": [{"components": [{"internalType": "uint256","name": "id","type": "uint256"},{"internalType": "string","name": "ipfsHash","type": "string"},{"internalType": "string","name": "metadata","type": "string"},{"internalType": "address","name": "addedBy","type": "address"},{"internalType": "uint256","name": "timestamp","type": "uint256"},{"internalType": "bool","name": "isDeleted","type": "bool"},{"internalType": "bytes","name": "encryptedAESKey","type": "bytes"}],"internalType": "struct PatientRecordSystem.Record[]","name": "","type": "tuple[]"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "p","type": "address"}],
        "name": "getPatientRecords",
        "outputs": [{"components": [{"internalType": "uint256","name": "id","type": "uint256"},{"internalType": "string","name": "ipfsHash","type": "string"},{"internalType": "string","name": "metadata","type": "string"},{"internalType": "address","name": "addedBy","type": "address"},{"internalType": "uint256","name": "timestamp","type": "uint256"},{"internalType": "bool","name": "isDeleted","type": "bool"},{"internalType": "bytes","name": "encryptedAESKey","type": "bytes"}],"internalType": "struct PatientRecordSystem.Record[]","name": "","type": "tuple[]"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "patientAddr","type": "address"},{"internalType": "uint256","name": "recordId","type": "uint256"}],
        "name": "getReEncryptedKey",
        "outputs": [{"internalType": "bytes","name": "","type": "bytes"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "_doctor","type": "address"}],
        "name": "grantAccess",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "patientAddr","type": "address"},{"internalType": "address","name": "doctorAddr","type": "address"}],
        "name": "checkAccess",
        "outputs": [{"internalType": "bool","name": "","type": "bool"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "addr","type": "address"}],
        "name": "isDoctor",
        "outputs": [{"internalType": "bool","name": "","type": "bool"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "addr","type": "address"}],
        "name": "isPatient",
        "outputs": [{"internalType": "bool","name": "","type": "bool"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "bytes","name": "_publicKey","type": "bytes"},{"internalType": "string","name": "_name","type": "string"}],
        "name": "registerDoctor",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "bytes","name": "_newPublicKey","type": "bytes"}],
        "name": "updatePatientPublicKey",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "bytes","name": "_newPublicKey","type": "bytes"}],
        "name": "updateDoctorPublicKey",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "bytes","name": "_publicKey","type": "bytes"}],
        "name": "registerPatient",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "_doctor","type": "address"}],
        "name": "revokeAccess",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "_doctor","type": "address"},{"internalType": "uint256[]","name": "_recordIds","type": "uint256[]"},{"internalType": "bytes[]","name": "_keys","type": "bytes[]"}],
        "name": "shareAllKeysWithDoctor",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "address","name": "_doctor","type": "address"},{"internalType": "uint256","name": "_recordId","type": "uint256"},{"internalType": "bytes","name": "_reEncryptedKey","type": "bytes"}],
        "name": "shareKeyWithDoctor",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    }
];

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
                document.getElementById('utilitySection').classList.remove('hidden');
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
                document.getElementById('utilitySection').classList.remove('hidden');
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
                const tx = await contract.methods.updatePatientPublicKey(publicKeyBytes).send({ from: currentAccount });
                console.log('✓ Patient public key updated! Tx:', tx.transactionHash);
                showSuccess('New encryption keys generated and registered successfully!');
            } else {
                // New registration
                console.log('✓ Submitting patient registration transaction...');
                const tx = await contract.methods.registerPatient(publicKeyBytes).send({ from: currentAccount });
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
                const tx = await contract.methods.updateDoctorPublicKey(publicKeyBytes).send({ from: currentAccount });
                console.log('✓ Doctor public key updated! Tx:', tx.transactionHash);
                showSuccess('New encryption keys generated and registered successfully!');
            } else {
                // New registration
                console.log('✓ Submitting doctor registration transaction...');
                const tx = await contract.methods.registerDoctor(publicKeyBytes, doctorName).send({ from: currentAccount });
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
            .send({ from: currentAccount });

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

        const tx = await contract.methods.addRecord(ipfsHash, metadata, encryptedKeyBytes).send({ from: currentAccount });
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
        await contract.methods.grantAccess(doctorAddress).send({ from: currentAccount });
        showSuccess('Access granted! Now sharing encryption keys...');

        // Step 2: Get patient's private key
        const keyPair = CryptoUtils.getKeyPair(currentAccount);
        if (!keyPair || !keyPair.privateKey) {
            throw new Error('Private key not found. Keys must be shared manually.');
        }

        // Step 3: Get doctor's public key from blockchain
        console.log('Fetching doctor public key from blockchain...');
        const doctorPublicKeyBytes = await contract.methods.getDoctorPublicKey(doctorAddress).call();
        const doctorPublicKey = CryptoUtils.bytesToPublicKey(doctorPublicKeyBytes);
        console.log('Doctor public key retrieved');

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

        for (let i = 0; i < records.length; i++) {
            const record = records[i];
            try {
                console.log(`Processing record #${record.id}...`);

                // Get patient's encrypted AES key
                const patientEncryptedKeyBytes = record.encryptedAESKey;
                if (!patientEncryptedKeyBytes || patientEncryptedKeyBytes.length === 0) {
                    console.log(`Record #${record.id} has no encryption key, skipping`);
                    continue;
                }

                // Decrypt AES key with patient's private key
                const patientEncryptedKey = CryptoUtils.bytesToEncryptedKey(patientEncryptedKeyBytes);
                const aesKey = CryptoUtils.decryptAESKeyWithRSA(patientEncryptedKey, keyPair.privateKey);

                // Re-encrypt with doctor's public key
                const doctorEncryptedKey = CryptoUtils.encryptAESKeyWithRSA(aesKey, doctorPublicKey);
                const doctorEncryptedKeyBytes = CryptoUtils.encryptedKeyToBytes(doctorEncryptedKey);

                recordIds.push(record.id);
                reEncryptedKeys.push(doctorEncryptedKeyBytes);

                console.log(`Record #${record.id} key re-encrypted for doctor`);
            } catch (error) {
                console.error(`Failed to process record #${record.id}:`, error);
                // Continue with other records
            }
        }

        if (recordIds.length === 0) {
            showSuccess('Access granted successfully! (No keys to share)');
            grantBtn.disabled = false;
            grantBtn.textContent = 'Grant Access';
            return;
        }

        // Step 6: Share all keys in batch
        console.log('Sharing', recordIds.length, 'keys with doctor...');
        await contract.methods.shareAllKeysWithDoctor(doctorAddress, recordIds, reEncryptedKeys)
            .send({ from: currentAccount });

        showSuccess(`Access granted and ${recordIds.length} encryption keys shared successfully!`);
        console.log('All keys shared with doctor');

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
        await contract.methods.revokeAccess(doctorAddress).send({ from: currentAccount });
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
async function addRecordForPatient() {
    const patientAddress = document.getElementById('patientAddressForRecord').value;
    const ipfsHash = document.getElementById('doctorIpfsHash').value;
    const metadata = document.getElementById('doctorMetadata').value;
    const encryptedAESKeyInput = document.getElementById('doctorEncryptedKey');

    if (!web3.utils.isAddress(patientAddress) || !ipfsHash || !metadata) {
        showError('Please fill in all fields');
        return;
    }

    try {
        let encryptedAESKeyBytes;

        // Check if doctor provided encrypted key manually
        if (encryptedAESKeyInput && encryptedAESKeyInput.value) {
            encryptedAESKeyBytes = CryptoUtils.hexToBytes(encryptedAESKeyInput.value);
            console.log('Using manually provided encrypted AES key');
        } else {
            showError('Please provide the encrypted AES key (encrypted with patient\'s public key)');
            return;
        }

        await contract.methods.addRecordForPatient(patientAddress, ipfsHash, metadata, encryptedAESKeyBytes)
            .send({ from: currentAccount });

        showSuccess('Record added for patient successfully!');

        document.getElementById('doctorIpfsHash').value = '';
        document.getElementById('doctorMetadata').value = '';
        if (encryptedAESKeyInput) encryptedAESKeyInput.value = '';
    } catch (error) {
        showError('Failed to add record: ' + error.message);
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

async function getReEncryptedKey() {
    const patientAddress = document.getElementById('keyPatientAddress').value;
    const recordId = document.getElementById('keyRecordId').value;

    if (!web3.utils.isAddress(patientAddress) || !recordId) {
        showError('Please fill in all fields');
        return;
    }

    try {
        const keyBytes = await contract.methods.getReEncryptedKey(patientAddress, recordId).call({ from: currentAccount });

        const keyDisplay = document.getElementById('keyDisplay');
        keyDisplay.classList.remove('hidden');

        if (keyBytes && keyBytes !== '0x') {
            keyDisplay.innerHTML = `<strong>Encrypted Key:</strong><br>${keyBytes}<br><br><small>Decrypt this with your private key to access the record</small>`;
        } else {
            keyDisplay.innerHTML = '<strong>No key available</strong><br><small>The patient has not shared the key for this record yet</small>';
        }
    } catch (error) {
        showError('Failed to get key: ' + error.message);
    }
}

// Utility Functions
async function checkAccess() {
    const patientAddress = document.getElementById('checkPatientAddress').value;
    const doctorAddress = document.getElementById('checkDoctorAddress').value;

    if (!web3.utils.isAddress(patientAddress) || !web3.utils.isAddress(doctorAddress)) {
        showError('Invalid addresses');
        return;
    }

    try {
        const hasAccess = await contract.methods.checkAccess(patientAddress, doctorAddress).call();

        const resultDisplay = document.getElementById('accessResult');
        resultDisplay.classList.remove('hidden');
        resultDisplay.innerHTML = `<strong>Access Status:</strong> ${hasAccess ? '✅ Granted' : '❌ Not Granted'}`;
    } catch (error) {
        showError('Failed to check access: ' + error.message);
    }
}

async function deleteRecord(recordId) {
    if (!confirm('Are you sure you want to delete this record?')) {
        return;
    }

    try {
        await contract.methods.deleteRecord(recordId).send({ from: currentAccount });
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
    document.getElementById('addRecordForPatientBtn')?.addEventListener('click', addRecordForPatient);
    document.getElementById('loadPatientRecordsBtn')?.addEventListener('click', loadPatientRecords);
    document.getElementById('getKeyBtn')?.addEventListener('click', getReEncryptedKey);

    // Utilities
    document.getElementById('checkAccessBtn')?.addEventListener('click', checkAccess);
});

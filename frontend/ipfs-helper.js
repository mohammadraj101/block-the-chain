/**
 * IPFS Helper Functions
 * Handles file upload to IPFS using Pinata or other services
 */

const IPFSHelper = {
    // Pinata configuration (free tier)
    // Get your API keys from https://pinata.cloud
    PINATA_API_KEY: 'b27c4fd4e49f32990d1a',
    PINATA_SECRET_KEY: '78f6a2ab0ba4ad62dfc929bdb04f00ce686714735307a392236d55e51b4ab121',
    PINATA_UPLOAD_URL: 'https://api.pinata.cloud/pinning/pinFileToIPFS',

    /**
     * Upload file to IPFS using Pinata
     * @param {File} file - The file to upload
     * @param {Function} progressCallback - Callback for upload progress
     * @returns {Promise<string>} IPFS hash (CID)
     */
    uploadToPinata: async function(file, progressCallback) {
        // Check if API keys are configured
        if (!this.PINATA_API_KEY || !this.PINATA_SECRET_KEY) {
            throw new Error('Pinata API keys not configured. Please set them in ipfs-helper.js');
        }

        console.log('Uploading to Pinata IPFS...');
        console.log('File size:', file.size, 'bytes');
        console.log('File type:', file.type);

        const formData = new FormData();
        formData.append('file', file);

        const metadata = JSON.stringify({
            name: file.name || 'encrypted-medical-record.json',
            keyvalues: {
                type: 'encrypted-medical-record',
                uploadDate: new Date().toISOString()
            }
        });
        formData.append('pinataMetadata', metadata);

        const options = JSON.stringify({
            cidVersion: 0,
        });
        formData.append('pinataOptions', options);

        try {
            const xhr = new XMLHttpRequest();

            return new Promise((resolve, reject) => {
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) {
                        const percentComplete = (e.loaded / e.total) * 100;
                        console.log('Upload progress:', Math.round(percentComplete) + '%');
                        if (progressCallback) progressCallback(percentComplete);
                    }
                });

                xhr.addEventListener('load', () => {
                    console.log('Pinata response status:', xhr.status);
                    if (xhr.status === 200) {
                        const response = JSON.parse(xhr.responseText);
                        console.log('✓ Uploaded to Pinata IPFS:', response.IpfsHash);
                        console.log('✓ File size:', response.PinSize, 'bytes');
                        resolve(response.IpfsHash);
                    } else {
                        console.error('Pinata upload failed:', xhr.status, xhr.responseText);
                        reject(new Error('Pinata upload failed: ' + xhr.status + ' - ' + xhr.statusText));
                    }
                });

                xhr.addEventListener('error', (e) => {
                    console.error('Network error during Pinata upload:', e);
                    reject(new Error('Network error during Pinata upload'));
                });

                xhr.open('POST', this.PINATA_UPLOAD_URL);
                xhr.setRequestHeader('pinata_api_key', this.PINATA_API_KEY);
                xhr.setRequestHeader('pinata_secret_api_key', this.PINATA_SECRET_KEY);

                console.log('Sending request to Pinata...');
                xhr.send(formData);
            });
        } catch (error) {
            console.error('Pinata upload error:', error);
            throw new Error('Failed to upload to Pinata: ' + error.message);
        }
    },

    /**
     * Upload file to IPFS using web3.storage (free, no API key needed)
     * @param {File} file - The file to upload
     * @param {Function} progressCallback - Callback for upload progress
     * @returns {Promise<string>} IPFS hash (CID)
     */
    uploadToWeb3Storage: async function(file, progressCallback) {
        // For demo: Use a simulated upload
        // In production, integrate with web3.storage or nft.storage
        throw new Error('Web3.Storage integration not yet implemented. Please use Pinata or manual upload.');
    },

    /**
     * Upload to public IPFS gateway (web3.storage / nft.storage style)
     * Works without API keys for small files
     * @param {File|Blob} file - The file to upload
     * @param {Function} progressCallback - Callback for upload progress
     * @returns {Promise<string>} IPFS hash (CID)
     */
    uploadToPublicIPFS: async function(file, progressCallback) {
        // Using a public IPFS upload endpoint
        const IPFS_UPLOAD_URL = 'https://ipfs.infura.io:5001/api/v0/add';

        const formData = new FormData();
        formData.append('file', file);

        try {
            if (progressCallback) progressCallback(10);

            const response = await fetch(IPFS_UPLOAD_URL, {
                method: 'POST',
                body: formData
            });

            if (progressCallback) progressCallback(70);

            if (!response.ok) {
                throw new Error('Public IPFS upload failed. Try using Pinata with API keys.');
            }

            const data = await response.json();

            if (progressCallback) progressCallback(100);

            console.log('Uploaded to public IPFS:', data.Hash);
            return data.Hash;
        } catch (error) {
            console.error('Public IPFS upload error:', error);
            throw new Error('Public IPFS upload failed: ' + error.message + '. Consider using Pinata with API keys for production.');
        }
    },

    /**
     * Simulate file upload (for testing without real IPFS)
     * Generates a fake IPFS hash and stores data in localStorage
     * @param {File|Blob} file - The file or blob to upload
     * @param {Function} progressCallback - Callback for upload progress
     * @returns {Promise<string>} Fake IPFS hash (CID)
     */
    uploadSimulated: async function(file, progressCallback) {
        // Simulate upload progress
        for (let i = 0; i <= 100; i += 10) {
            await new Promise(resolve => setTimeout(resolve, 200));
            if (progressCallback) progressCallback(i);
        }

        // Generate a fake IPFS hash (Qm... format)
        const hash = 'Qm' + this.generateRandomHash(44);
        console.log('Simulated IPFS upload:', hash);
        console.log('File/Blob size:', file.size, 'bytes', 'Type:', file.type);

        // Store the file content in localStorage for later retrieval
        try {
            const reader = new FileReader();
            const fileData = await new Promise((resolve, reject) => {
                reader.onload = (e) => resolve(e.target.result);
                reader.onerror = reject;
                reader.readAsText(file);
            });

            // Store with the hash as key
            localStorage.setItem(`ipfs_${hash}`, fileData);
            console.log('Stored encrypted data in localStorage with key:', `ipfs_${hash}`);
        } catch (error) {
            console.warn('Failed to store in localStorage:', error);
            // Continue anyway - upload still works
        }

        return hash;
    },

    /**
     * Retrieve simulated IPFS file from localStorage
     * @param {string} hash - IPFS hash
     * @returns {string|null} File content or null
     */
    getSimulatedFile: function(hash) {
        try {
            const data = localStorage.getItem(`ipfs_${hash}`);
            if (data) {
                console.log('Retrieved encrypted data from localStorage for hash:', hash);
                return data;
            }
            console.warn('No data found in localStorage for hash:', hash);
            return null;
        } catch (error) {
            console.error('Failed to retrieve from localStorage:', error);
            return null;
        }
    },

    /**
     * Generate random hash for simulation
     */
    generateRandomHash: function(length) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    },

    /**
     * Main upload function - tries different methods
     * @param {File|Blob} file - The file or blob to upload
     * @param {Function} progressCallback - Callback for upload progress
     * @param {string} method - Upload method: 'pinata', 'local', 'simulated'
     * @param {boolean} skipValidation - Skip file type validation (for encrypted blobs)
     * @returns {Promise<string>} IPFS hash (CID)
     */
    uploadFile: async function(file, progressCallback, method = 'simulated', skipValidation = false) {
        console.log('Uploading file to IPFS using method:', method);

        // Validate file
        if (!file) {
            throw new Error('No file provided');
        }

        // Skip validation for encrypted blobs
        if (!skipValidation) {
            if (file.type !== 'application/pdf') {
                throw new Error('Only PDF files are allowed');
            }
        }

        // Warn about large files in simulated mode
        if (method === 'simulated' && file.size > 2 * 1024 * 1024) {
            console.warn(`File size is ${(file.size / 1024 / 1024).toFixed(2)} MB. localStorage has ~5MB limit. Consider using a smaller file for testing.`);
        }

        if (file.size > 10 * 1024 * 1024) { // 10MB limit
            throw new Error('File size must be less than 10MB');
        }

        // Choose upload method
        switch (method) {
            case 'pinata':
                return await this.uploadToPinata(file, progressCallback);

            case 'public':
                return await this.uploadToPublicIPFS(file, progressCallback);

            case 'simulated':
                console.warn('⚠️ SIMULATED MODE: Files stored in localStorage - NOT accessible from other devices!');
                console.warn('⚠️ Use method="public" for real IPFS that works across devices');
                return await this.uploadSimulated(file, progressCallback);

            default:
                throw new Error('Invalid upload method. Use: "public", "pinata", or "simulated"');
        }
    },

    /**
     * Get IPFS gateway URL for a hash
     */
    getIPFSUrl: function(hash, gateway = 'ipfs.io') {
        const gateways = {
            'ipfs.io': `https://ipfs.io/ipfs/${hash}`,
            'cloudflare': `https://cloudflare-ipfs.com/ipfs/${hash}`,
            'pinata': `https://gateway.pinata.cloud/ipfs/${hash}`,
            'dweb': `https://dweb.link/ipfs/${hash}`
        };

        return gateways[gateway] || gateways['ipfs.io'];
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = IPFSHelper;
}

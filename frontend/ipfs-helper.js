/**
 * IPFS Helper Functions
 * Handles file upload to IPFS using Pinata or other services
 */

const IPFSHelper = {
    // Pinata configuration (free tier)
    // Users can get their own API keys from https://pinata.cloud
    PINATA_API_KEY: '', // Leave empty - user will provide or use public gateway
    PINATA_SECRET_KEY: '',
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
            throw new Error('Pinata API keys not configured. Please set them in ipfs-helper.js or use manual upload.');
        }

        const formData = new FormData();
        formData.append('file', file);

        const metadata = JSON.stringify({
            name: file.name,
            keyvalues: {
                type: 'medical-record',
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
                        if (progressCallback) progressCallback(percentComplete);
                    }
                });

                xhr.addEventListener('load', () => {
                    if (xhr.status === 200) {
                        const response = JSON.parse(xhr.responseText);
                        resolve(response.IpfsHash);
                    } else {
                        reject(new Error('Upload failed: ' + xhr.statusText));
                    }
                });

                xhr.addEventListener('error', () => {
                    reject(new Error('Upload failed'));
                });

                xhr.open('POST', this.PINATA_UPLOAD_URL);
                xhr.setRequestHeader('pinata_api_key', this.PINATA_API_KEY);
                xhr.setRequestHeader('pinata_secret_api_key', this.PINATA_SECRET_KEY);
                xhr.send(formData);
            });
        } catch (error) {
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
     * Upload using local IPFS node
     * @param {File} file - The file to upload
     * @param {Function} progressCallback - Callback for upload progress
     * @returns {Promise<string>} IPFS hash (CID)
     */
    uploadToLocalIPFS: async function(file, progressCallback) {
        const IPFS_API_URL = 'http://localhost:5001/api/v0';

        const formData = new FormData();
        formData.append('file', file);

        try {
            if (progressCallback) progressCallback(10);

            const response = await fetch(`${IPFS_API_URL}/add`, {
                method: 'POST',
                body: formData
            });

            if (progressCallback) progressCallback(90);

            if (!response.ok) {
                throw new Error('IPFS upload failed');
            }

            const data = await response.json();

            if (progressCallback) progressCallback(100);

            return data.Hash;
        } catch (error) {
            throw new Error('Local IPFS node not available. Make sure IPFS daemon is running on localhost:5001');
        }
    },

    /**
     * Simulate file upload (for testing without real IPFS)
     * Generates a fake IPFS hash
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

        return hash;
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

        if (file.size > 10 * 1024 * 1024) { // 10MB limit
            throw new Error('File size must be less than 10MB');
        }

        // Choose upload method
        switch (method) {
            case 'pinata':
                return await this.uploadToPinata(file, progressCallback);

            case 'local':
                return await this.uploadToLocalIPFS(file, progressCallback);

            case 'simulated':
                return await this.uploadSimulated(file, progressCallback);

            default:
                throw new Error('Invalid upload method');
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

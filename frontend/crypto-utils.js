/**
 * Crypto Utilities for Patient Record System
 * Implements end-to-end encryption using RSA-2048 and AES-256
 *
 * Libraries used:
 * - JSEncrypt: RSA key generation and encryption/decryption
 * - CryptoJS: AES-256-GCM encryption for PDF files
 *
 * Security Model:
 * - RSA-2048 for asymmetric encryption of AES keys
 * - AES-256 for symmetric encryption of PDF files
 * - Private keys stored in sessionStorage (cleared on session end)
 * - Public keys stored on blockchain
 * - AES keys always encrypted, never plain text on blockchain
 */

const CryptoUtils = {
    /**
     * Generate RSA-2048 key pair for user registration
     * @returns {Promise<Object>} {publicKey: string (PEM), privateKey: string (PEM)}
     */
    generateKeyPair: async function() {
        return new Promise((resolve, reject) => {
            try {
                console.log('Generating RSA-2048 key pair...');
                const crypt = new JSEncrypt({default_key_size: 2048});

                // Generate key pair (this may take a few seconds)
                crypt.getKey();

                const publicKey = crypt.getPublicKey();
                const privateKey = crypt.getPrivateKey();

                if (!publicKey || !privateKey) {
                    reject(new Error('Failed to generate key pair'));
                    return;
                }

                console.log('RSA key pair generated successfully');
                resolve({
                    publicKey: publicKey,
                    privateKey: privateKey
                });
            } catch (error) {
                reject(new Error('Key generation failed: ' + error.message));
            }
        });
    },

    /**
     * Generate random AES-256 key for encrypting a PDF
     * @returns {string} AES key as WordArray
     */
    generateAESKey: function() {
        // Generate 256-bit (32 byte) random key
        const key = CryptoJS.lib.WordArray.random(32);
        return key;
    },

    /**
     * Encrypt PDF file with AES-256-CBC
     * @param {File} file - The PDF file to encrypt
     * @param {WordArray} aesKey - The AES key
     * @returns {Promise<Object>} {encryptedData: string (base64), iv: string (base64)}
     */
    encryptPDF: async function(file, aesKey) {
        return new Promise((resolve, reject) => {
            try {
                const reader = new FileReader();

                reader.onload = function(e) {
                    try {
                        // Get file content as ArrayBuffer
                        const arrayBuffer = e.target.result;

                        // Convert ArrayBuffer to WordArray
                        const wordArray = CryptoUtils.arrayBufferToWordArray(arrayBuffer);

                        // Generate random IV (Initialization Vector)
                        const iv = CryptoJS.lib.WordArray.random(16); // 128 bits

                        // Encrypt with AES-256-CBC
                        const encrypted = CryptoJS.AES.encrypt(wordArray, aesKey, {
                            iv: iv,
                            mode: CryptoJS.mode.CBC,
                            padding: CryptoJS.pad.Pkcs7
                        });

                        // Return encrypted data and IV as base64
                        resolve({
                            encryptedData: encrypted.ciphertext.toString(CryptoJS.enc.Base64),
                            iv: iv.toString(CryptoJS.enc.Base64)
                        });
                    } catch (error) {
                        reject(new Error('Encryption failed: ' + error.message));
                    }
                };

                reader.onerror = function() {
                    reject(new Error('Failed to read file'));
                };

                reader.readAsArrayBuffer(file);
            } catch (error) {
                reject(new Error('PDF encryption failed: ' + error.message));
            }
        });
    },

    /**
     * Decrypt PDF data with AES-256-CBC
     * @param {string} encryptedData - Base64 encrypted data
     * @param {string} ivBase64 - Base64 IV
     * @param {WordArray} aesKey - The AES key
     * @returns {Uint8Array} Decrypted PDF as byte array
     */
    decryptPDF: function(encryptedData, ivBase64, aesKey) {
        try {
            // Parse IV from base64
            const iv = CryptoJS.enc.Base64.parse(ivBase64);

            // Parse encrypted data
            const ciphertext = CryptoJS.enc.Base64.parse(encryptedData);

            // Create CipherParams object
            const cipherParams = CryptoJS.lib.CipherParams.create({
                ciphertext: ciphertext
            });

            // Decrypt
            const decrypted = CryptoJS.AES.decrypt(cipherParams, aesKey, {
                iv: iv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            });

            // Convert WordArray to Uint8Array
            return this.wordArrayToUint8Array(decrypted);
        } catch (error) {
            throw new Error('PDF decryption failed: ' + error.message);
        }
    },

    /**
     * Encrypt AES key with RSA public key
     * @param {WordArray} aesKey - The AES key to encrypt
     * @param {string} publicKeyPEM - RSA public key in PEM format
     * @returns {string} Encrypted key as base64 string
     */
    encryptAESKeyWithRSA: function(aesKey, publicKeyPEM) {
        try {
            console.log('Encrypting AES key with RSA...');
            console.log('Public key PEM length:', publicKeyPEM ? publicKeyPEM.length : 'null');
            console.log('Public key starts with:', publicKeyPEM ? publicKeyPEM.substring(0, 50) : 'null');

            if (!publicKeyPEM || publicKeyPEM.length < 100) {
                throw new Error('Invalid or missing public key');
            }

            const encrypt = new JSEncrypt();
            encrypt.setPublicKey(publicKeyPEM);

            // Convert AES key to hex string
            const aesKeyHex = aesKey.toString(CryptoJS.enc.Hex);
            console.log('AES key hex length:', aesKeyHex.length, 'characters (', aesKeyHex.length / 2, 'bytes)');

            // Encrypt with RSA
            const encrypted = encrypt.encrypt(aesKeyHex);

            if (!encrypted) {
                console.error('JSEncrypt.encrypt() returned null/false');
                console.error('This usually means the public key is invalid or not in PEM format');
                throw new Error('RSA encryption returned null - check public key format');
            }

            console.log('AES key encrypted successfully, encrypted length:', encrypted.length);
            return encrypted;
        } catch (error) {
            console.error('RSA encryption error:', error);
            throw new Error('Failed to encrypt AES key: ' + error.message);
        }
    },

    /**
     * Decrypt AES key with RSA private key
     * @param {string} encryptedKey - Base64 encrypted key
     * @param {string} privateKeyPEM - RSA private key in PEM format
     * @returns {WordArray} Decrypted AES key
     */
    decryptAESKeyWithRSA: function(encryptedKey, privateKeyPEM) {
        try {
            const decrypt = new JSEncrypt();
            decrypt.setPrivateKey(privateKeyPEM);

            // Decrypt with RSA
            const decryptedHex = decrypt.decrypt(encryptedKey);

            if (!decryptedHex) {
                throw new Error('RSA decryption returned null');
            }

            // Convert hex string back to WordArray
            return CryptoJS.enc.Hex.parse(decryptedHex);
        } catch (error) {
            throw new Error('Failed to decrypt AES key: ' + error.message);
        }
    },

    /**
     * Convert PEM public key to bytes for blockchain storage
     * @param {string} publicKeyPEM - PEM format public key
     * @returns {Uint8Array} Public key as bytes
     */
    publicKeyToBytes: function(publicKeyPEM) {
        // Remove PEM headers and whitespace
        const b64 = publicKeyPEM
            .replace('-----BEGIN PUBLIC KEY-----', '')
            .replace('-----END PUBLIC KEY-----', '')
            .replace(/\s/g, '');

        // Decode base64 to bytes
        return this.base64ToBytes(b64);
    },

    /**
     * Convert bytes from blockchain to PEM public key
     * @param {Uint8Array|Array} bytes - Public key bytes
     * @returns {string} PEM format public key
     */
    bytesToPublicKey: function(bytes) {
        // Validate input
        if (!bytes || bytes.length === 0) {
            throw new Error('Public key is empty - user may not be registered as doctor');
        }

        // Handle hex string from blockchain (0x...)
        let uint8Array;
        try {
            if (typeof bytes === 'string' && bytes.startsWith('0x')) {
                // Convert hex string to bytes
                console.log('Converting hex string to bytes for public key');
                uint8Array = this.hexToBytes(bytes);
            } else if (bytes instanceof Uint8Array) {
                uint8Array = bytes;
            } else if (typeof bytes === 'string') {
                // Already base64? Try to use as-is
                throw new Error('Unexpected string format for public key');
            } else {
                // Try to convert array-like to Uint8Array
                uint8Array = new Uint8Array(bytes);
            }
        } catch (error) {
            throw new Error('Invalid public key bytes: ' + error.message);
        }

        if (uint8Array.length === 0) {
            throw new Error('Public key bytes are empty - user may not be registered as doctor');
        }

        console.log('Public key bytes length:', uint8Array.length);

        // Encode to base64
        const b64 = this.bytesToBase64(uint8Array);

        if (!b64 || b64.length === 0) {
            throw new Error('Failed to encode public key to base64');
        }

        // Add PEM headers
        const lines = b64.match(/.{1,64}/g);
        if (!lines) {
            throw new Error('Failed to format public key PEM');
        }

        return '-----BEGIN PUBLIC KEY-----\n' +
               lines.join('\n') +
               '\n-----END PUBLIC KEY-----';
    },

    /**
     * Convert encrypted AES key to bytes for blockchain
     * @param {string} encryptedKey - Base64 encrypted key from RSA
     * @returns {Uint8Array} Encrypted key as bytes
     */
    encryptedKeyToBytes: function(encryptedKey) {
        return this.base64ToBytes(encryptedKey);
    },

    /**
     * Convert bytes from blockchain to base64 encrypted key
     * @param {Uint8Array|Array|string} bytes - Encrypted key bytes or hex string
     * @returns {string} Base64 encrypted key
     */
    bytesToEncryptedKey: function(bytes) {
        if (typeof bytes === 'string') {
            // If it's a hex string from Web3 (0x...)
            bytes = this.hexToBytes(bytes);
        }

        const uint8Array = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        return this.bytesToBase64(uint8Array);
    },

    /**
     * Helper: Convert ArrayBuffer to CryptoJS WordArray
     */
    arrayBufferToWordArray: function(arrayBuffer) {
        const uint8Array = new Uint8Array(arrayBuffer);
        const words = [];

        for (let i = 0; i < uint8Array.length; i += 4) {
            const word = (uint8Array[i] << 24) |
                        (uint8Array[i + 1] << 16) |
                        (uint8Array[i + 2] << 8) |
                        (uint8Array[i + 3]);
            words.push(word);
        }

        return CryptoJS.lib.WordArray.create(words, uint8Array.length);
    },

    /**
     * Helper: Convert CryptoJS WordArray to Uint8Array
     */
    wordArrayToUint8Array: function(wordArray) {
        const words = wordArray.words;
        const sigBytes = wordArray.sigBytes;
        const uint8Array = new Uint8Array(sigBytes);

        for (let i = 0; i < sigBytes; i++) {
            uint8Array[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
        }

        return uint8Array;
    },

    /**
     * Helper: Convert base64 to bytes
     */
    base64ToBytes: function(base64) {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    },

    /**
     * Helper: Convert bytes to base64
     */
    bytesToBase64: function(bytes) {
        let binaryString = '';
        for (let i = 0; i < bytes.length; i++) {
            binaryString += String.fromCharCode(bytes[i]);
        }
        return btoa(binaryString);
    },

    /**
     * Helper: Convert hex string to bytes (for Web3 compatibility)
     */
    hexToBytes: function(hex) {
        const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
        const bytes = new Uint8Array(cleanHex.length / 2);
        for (let i = 0; i < cleanHex.length; i += 2) {
            bytes[i / 2] = parseInt(cleanHex.substr(i, 2), 16);
        }
        return bytes;
    },

    /**
     * Helper: Convert bytes to hex string (for Web3 compatibility)
     */
    bytesToHex: function(bytes) {
        return '0x' + Array.from(bytes)
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    },

    /**
     * Store key pair securely in sessionStorage
     * @param {string} address - User's Ethereum address
     * @param {Object} keyPair - {publicKey, privateKey} in PEM format
     */
    storeKeyPair: function(address, keyPair) {
        try {
            const data = {
                publicKey: keyPair.publicKey,
                privateKey: keyPair.privateKey,
                timestamp: Date.now()
            };

            sessionStorage.setItem(`keyPair_${address.toLowerCase()}`, JSON.stringify(data));
            console.log('Key pair stored securely for:', address);
        } catch (error) {
            console.error('Failed to store key pair:', error);
            throw new Error('Failed to store key pair');
        }
    },

    /**
     * Retrieve key pair from sessionStorage
     * @param {string} address - User's Ethereum address
     * @returns {Object|null} {publicKey, privateKey} or null
     */
    getKeyPair: function(address) {
        try {
            const stored = sessionStorage.getItem(`keyPair_${address.toLowerCase()}`);
            if (!stored) {
                return null;
            }

            const data = JSON.parse(stored);
            return {
                publicKey: data.publicKey,
                privateKey: data.privateKey
            };
        } catch (error) {
            console.error('Failed to retrieve key pair:', error);
            return null;
        }
    },

    /**
     * Clear stored key pair (logout)
     * @param {string} address - User's Ethereum address
     */
    clearKeyPair: function(address) {
        sessionStorage.removeItem(`keyPair_${address.toLowerCase()}`);
        console.log('Key pair cleared for:', address);
    },

    /**
     * Create encrypted PDF blob for IPFS upload
     * @param {string} encryptedData - Base64 encrypted data
     * @param {string} iv - Base64 IV
     * @returns {Blob} Blob containing encrypted PDF and metadata
     */
    createEncryptedBlob: function(encryptedData, iv) {
        // Create JSON with encrypted data and IV
        const data = {
            encryptedData: encryptedData,
            iv: iv,
            version: '1.0',
            algorithm: 'AES-256-CBC'
        };

        return new Blob([JSON.stringify(data)], { type: 'application/json' });
    },

    /**
     * Parse encrypted blob from IPFS
     * @param {string} jsonData - JSON string from IPFS
     * @returns {Object} {encryptedData, iv}
     */
    parseEncryptedBlob: function(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            return {
                encryptedData: data.encryptedData,
                iv: data.iv
            };
        } catch (error) {
            throw new Error('Failed to parse encrypted data: ' + error.message);
        }
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CryptoUtils;
}

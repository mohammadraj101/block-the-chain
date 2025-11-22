/**
 * PDF Viewer Component
 * Handles decryption and display of encrypted PDF files from IPFS
 */

const PDFViewer = {
    /**
     * View a record (decrypt and display PDF)
     * @param {Object} record - Record object from blockchain
     * @param {string} userType - 'patient' or 'doctor'
     * @param {address} patientAddress - Patient address (for doctor viewing)
     */
    viewRecord: async function(record, userType, patientAddress = null) {
        try {
            showSuccess('Decrypting and loading PDF...');

            // Step 1: Get encrypted AES key from blockchain
            let encryptedAESKeyBytes;

            if (userType === 'patient') {
                // Patient fetches their own encrypted key
                console.log('🔑 Patient retrieving encrypted key for record:', record.id);
                encryptedAESKeyBytes = await contract.methods.getRecordEncryptedKey(record.id)
                    .call({ from: currentAccount });
                console.log('  - Key retrieved (patient)');
            } else if (userType === 'doctor') {
                // Doctor fetches re-encrypted key
                if (!patientAddress) {
                    throw new Error('Patient address required for doctor view');
                }
                console.log('🔑 Doctor retrieving re-encrypted key');
                console.log('  - Patient address:', patientAddress);
                console.log('  - Record ID:', record.id);
                console.log('  - Doctor address (from):', currentAccount);

                encryptedAESKeyBytes = await contract.methods.getReEncryptedKey(patientAddress, record.id)
                    .call({ from: currentAccount });

                console.log('  - Key retrieved from blockchain');
                console.log('  - Key value:', encryptedAESKeyBytes);
            } else {
                throw new Error('Invalid user type');
            }

            // Check if key exists
            console.log('\n📊 Key validation:');
            console.log('  - Raw value:', encryptedAESKeyBytes);
            console.log('  - Type:', typeof encryptedAESKeyBytes);
            console.log('  - Length:', encryptedAESKeyBytes?.length || 'undefined');

            if (typeof encryptedAESKeyBytes === 'string') {
                console.log('  - String starts with 0x?', encryptedAESKeyBytes.startsWith('0x'));
                console.log('  - String length (minus 0x):', encryptedAESKeyBytes.length - 2);
            }

            if (!encryptedAESKeyBytes ||
                encryptedAESKeyBytes === '0x' ||
                (typeof encryptedAESKeyBytes === 'string' && encryptedAESKeyBytes.length <= 2) ||
                (typeof encryptedAESKeyBytes === 'object' && encryptedAESKeyBytes.length === 0)) {
                if (userType === 'doctor') {
                    throw new Error('No encryption key found for this record. The patient may not have shared this record with you yet. Debug info: ' + JSON.stringify({
                        patientAddress: patientAddress,
                        recordId: record.id,
                        doctorAddress: currentAccount,
                        keyValue: encryptedAESKeyBytes
                    }));
                } else {
                    throw new Error('No encryption key found for this record. The key may not have been shared yet.');
                }
            }

            console.log('✅ Encrypted AES key retrieved successfully');

            // Step 2: Get user's private key from storage
            const keyPair = CryptoUtils.getKeyPair(currentAccount);
            if (!keyPair || !keyPair.privateKey) {
                throw new Error('Private key not found. Please log out and log in again.');
            }

            // Step 3: Decrypt AES key with RSA private key
            const encryptedAESKeyBase64 = CryptoUtils.bytesToEncryptedKey(encryptedAESKeyBytes);
            const aesKey = CryptoUtils.decryptAESKeyWithRSA(encryptedAESKeyBase64, keyPair.privateKey);

            console.log('AES key decrypted successfully');

            // Step 4: Fetch encrypted PDF from IPFS
            // Try multiple gateways with fallback
            const gateways = ['cloudflare', 'dweb', 'pinata', 'ipfs.io'];
            let response = null;
            let lastError = null;

            for (const gateway of gateways) {
                try {
                    const ipfsUrl = IPFSHelper.getIPFSUrl(record.ipfsHash, gateway);
                    console.log(`Fetching from ${gateway} gateway:`, ipfsUrl);

                    response = await fetch(ipfsUrl, { timeout: 15000 });
                    if (response.ok) {
                        console.log(`✓ Successfully fetched from ${gateway} gateway`);
                        break;
                    } else {
                        lastError = `Status ${response.status}`;
                        console.warn(`✗ ${gateway} gateway failed: ${response.status}`);
                    }
                } catch (error) {
                    lastError = error.message;
                    console.warn(`✗ ${gateway} gateway failed:`, error.message);
                    continue;
                }
            }

            if (!response || !response.ok) {
                throw new Error(`Failed to fetch PDF from IPFS with all gateways. Last error: ${lastError}. The file may not be available on the IPFS network yet (can take a few minutes to propagate). Try again in a moment.`);
            }

            const encryptedDataJson = await response.text();
            console.log('Encrypted PDF fetched from IPFS successfully');

            // Step 5: Parse encrypted blob
            const { encryptedData, iv } = CryptoUtils.parseEncryptedBlob(encryptedDataJson);

            console.log('Encrypted PDF fetched, decrypting...');

            // Step 6: Decrypt PDF with AES key
            const decryptedBytes = CryptoUtils.decryptPDF(encryptedData, iv, aesKey);

            console.log('PDF decrypted successfully, size:', decryptedBytes.length, 'bytes');

            // Step 7: Create blob and display
            const blob = new Blob([decryptedBytes], { type: 'application/pdf' });
            const blobUrl = URL.createObjectURL(blob);

            // Show in modal
            this.showPDFModal(blobUrl, record);

            showSuccess('PDF decrypted and loaded successfully!');

        } catch (error) {
            console.error('Error viewing record:', error);
            showError('Failed to view record: ' + error.message);
        }
    },

    /**
     * Show PDF in modal
     * @param {string} pdfUrl - Blob URL of decrypted PDF
     * @param {Object} record - Record metadata
     */
    showPDFModal: function(pdfUrl, record) {
        // Create modal if it doesn't exist
        let modal = document.getElementById('pdfModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'pdfModal';
            modal.className = 'pdf-modal';
            modal.innerHTML = `
                <div class="pdf-modal-content">
                    <div class="pdf-modal-header">
                        <h3 id="pdfModalTitle">Medical Record</h3>
                        <button class="pdf-modal-close" onclick="PDFViewer.closePDFModal()">&times;</button>
                    </div>
                    <div class="pdf-modal-body">
                        <div class="pdf-info">
                            <p><strong>Record ID:</strong> <span id="pdfRecordId"></span></p>
                            <p><strong>Description:</strong> <span id="pdfMetadata"></span></p>
                            <p><strong>Date:</strong> <span id="pdfDate"></span></p>
                        </div>
                        <iframe id="pdfIframe" style="width:100%; height: 500px; border: 1px solid #ddd; border-radius: 8px;"></iframe>
                        <div class="pdf-actions">
                            <a id="pdfDownload" class="btn btn-primary" download="medical-record.pdf">Download PDF</a>
                            <button class="btn btn-secondary" onclick="PDFViewer.closePDFModal()">Close</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            // Add styles
            const style = document.createElement('style');
            style.textContent = `
                .pdf-modal {
                    display: none;
                    position: fixed;
                    z-index: 1000;
                    left: 0;
                    top: 0;
                    width: 100%;
                    height: 100%;
                    background-color: rgba(0,0,0,0.5);
                    overflow: auto;
                }

                .pdf-modal-content {
                    background-color: #fff;
                    margin: 2% auto;
                    padding: 0;
                    width: 90%;
                    max-width: 1000px;
                    border-radius: 12px;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                }

                .pdf-modal-header {
                    padding: 20px;
                    border-bottom: 1px solid #e5e7eb;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .pdf-modal-header h3 {
                    margin: 0;
                    color: #1f2937;
                }

                .pdf-modal-close {
                    background: none;
                    border: none;
                    font-size: 32px;
                    cursor: pointer;
                    color: #6b7280;
                    line-height: 1;
                    padding: 0;
                    width: 32px;
                    height: 32px;
                }

                .pdf-modal-close:hover {
                    color: #374151;
                }

                .pdf-modal-body {
                    padding: 20px;
                }

                .pdf-info {
                    background: #f9fafb;
                    padding: 15px;
                    border-radius: 8px;
                    margin-bottom: 20px;
                }

                .pdf-info p {
                    margin: 5px 0;
                    color: #374151;
                }

                .pdf-actions {
                    margin-top: 20px;
                    display: flex;
                    gap: 10px;
                    justify-content: center;
                }
            `;
            document.head.appendChild(style);
        }

        // Update modal content
        document.getElementById('pdfRecordId').textContent = record.id;
        document.getElementById('pdfMetadata').textContent = record.metadata;
        document.getElementById('pdfDate').textContent = new Date(record.timestamp * 1000).toLocaleString();

        // Set PDF source
        document.getElementById('pdfIframe').src = pdfUrl;
        document.getElementById('pdfDownload').href = pdfUrl;

        // Show modal
        modal.style.display = 'block';

        // Close on outside click
        modal.onclick = function(event) {
            if (event.target === modal) {
                PDFViewer.closePDFModal();
            }
        };
    },

    /**
     * Close PDF modal
     */
    closePDFModal: function() {
        const modal = document.getElementById('pdfModal');
        if (modal) {
            modal.style.display = 'none';

            // Revoke blob URL to free memory
            const iframe = document.getElementById('pdfIframe');
            if (iframe && iframe.src) {
                URL.revokeObjectURL(iframe.src);
                iframe.src = '';
            }

            const download = document.getElementById('pdfDownload');
            if (download && download.href) {
                URL.revokeObjectURL(download.href);
                download.href = '';
            }
        }
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PDFViewer;
}

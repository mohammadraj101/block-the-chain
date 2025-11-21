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
                encryptedAESKeyBytes = await contract.methods.getRecordEncryptedKey(record.id)
                    .call({ from: currentAccount });
            } else if (userType === 'doctor') {
                // Doctor fetches re-encrypted key
                if (!patientAddress) {
                    throw new Error('Patient address required for doctor view');
                }
                encryptedAESKeyBytes = await contract.methods.getReEncryptedKey(patientAddress, record.id)
                    .call({ from: currentAccount });
            } else {
                throw new Error('Invalid user type');
            }

            // Check if key exists
            if (!encryptedAESKeyBytes || encryptedAESKeyBytes === '0x' || encryptedAESKeyBytes.length <= 2) {
                throw new Error('No encryption key found for this record. The key may not have been shared yet.');
            }

            console.log('Encrypted AES key retrieved:', encryptedAESKeyBytes);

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
            const ipfsUrl = IPFSHelper.getIPFSUrl(record.ipfsHash);
            console.log('Fetching encrypted PDF from IPFS:', ipfsUrl);

            const response = await fetch(ipfsUrl);
            if (!response.ok) {
                throw new Error(`Failed to fetch PDF from IPFS (Status: ${response.status}). The file may not be available on the IPFS network yet (can take a few minutes to propagate).`);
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

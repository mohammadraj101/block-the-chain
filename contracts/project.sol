// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PatientRecordSystem (Updated: Full End-to-End Encryption)
 * @notice
 * - Records store IPFS CID (encrypted PDF) + encrypted AES key
 * - Patients/Doctors register with full RSA public key (stored on-chain for encryption)
 * - Patients upload encrypted records with AES key encrypted for themselves
 * - Patients share AES keys re-encrypted for doctors via shareKeyWithDoctor / shareAllKeysWithDoctor
 * - Doctors fetch the doctor-specific encrypted AES key, decrypt with private key, then decrypt IPFS file
 * - PDFs are always encrypted on IPFS, AES keys always encrypted on blockchain
 *
 * Security improvements:
 * - Full public keys stored for encryption purposes
 * - AES keys stored encrypted (never plain text)
 * - cryptographic blobs use bytes
 * - input length caps
 * - duplicate prevention for patientDoctors
 * - batch size limit for shareAll
 */

contract PatientRecordSystem {

    uint256 private constant MAX_KEY_LENGTH = 512;       // bytes (encrypted key size)
    uint256 private constant MAX_METADATA_LENGTH = 1024; // bytes
    uint256 private constant MAX_IPFS_LENGTH = 120;      // characters for CID
    uint256 private constant MAX_BATCH = 50;

    // -------- STRUCTS -------- //
    struct Record {
        uint256 id;
        string ipfsHash;   // encrypted PDF on IPFS
        string metadata;   // small metadata for UI
        address addedBy;   // who added this record (patient or doctor)
        uint256 timestamp;
        bool isDeleted;
        bytes encryptedAESKey;  // AES key encrypted with patient's public key
    }

    struct Patient {
        bool isRegistered;
        bytes publicKey;   // full RSA public key for encryption
    }

    struct Doctor {
        bool isRegistered;
        bytes publicKey;   // full RSA public key for encryption
        string name;
    }

    // -------- STORAGE -------- //
    mapping(address => Patient) private patients;
    mapping(address => Doctor) private doctors;

    // records and patient mapping
    mapping(uint256 => Record) private records;
    mapping(uint256 => address) private recordToPatient;
    mapping(address => uint256[]) private patientRecordIds;
    uint256 private nextRecordId = 1;

    // access control and doctor bookkeeping
    mapping(address => mapping(address => bool)) private doctorAccess; // patient => doctor => allowed
    mapping(address => address[]) private patientDoctors;             // patient => list of doctor addresses
    mapping(address => mapping(address => bool)) private patientDoctorExists; // avoid duplicates

    // re-encrypted keys (bytes): patient => doctor => recordId => encrypted AES key bytes
    mapping(address => mapping(address => mapping(uint256 => bytes))) private reEncryptedKeys;

    // -------- EVENTS -------- //
    event PatientRegistered(address indexed patient);
    event DoctorRegistered(address indexed doctor, string name);
    event RecordAdded(uint256 indexed recordId, address indexed patient, address indexed addedBy);
    event RecordDeleted(uint256 indexed recordId, address indexed patient);
    event AccessGranted(address indexed patient, address indexed doctor);
    event AccessRevoked(address indexed patient, address indexed doctor);
    event KeyShared(address indexed patient, address indexed doctor, uint256 indexed recordId);

    // -------- MODIFIERS -------- //
    modifier onlyPatient() {
        require(patients[msg.sender].isRegistered, "Not a patient");
        _;
    }

    modifier onlyDoctor() {
        require(doctors[msg.sender].isRegistered, "Not a doctor");
        _;
    }

    modifier hasAccess(address _patient) {
        require(doctorAccess[_patient][msg.sender], "No access");
        _;
    }

    modifier validateKeyBytes(bytes calldata key) {
        require(key.length > 0 && key.length <= MAX_KEY_LENGTH, "Key bytes invalid/too large");
        _;
    }

    modifier validateIPFS(string calldata ipfs) {
        require(bytes(ipfs).length > 0 && bytes(ipfs).length <= MAX_IPFS_LENGTH, "IPFS CID invalid/too long");
        _;
    }

    modifier validateMeta(string calldata m) {
        require(bytes(m).length <= MAX_METADATA_LENGTH, "Metadata too long");
        _;
    }

    // -------- REGISTRATION -------- //

    /// @notice register as patient by submitting your RSA public key (stored on-chain for encryption purposes)
    function registerPatient(bytes calldata _publicKey)
        external
        validateKeyBytes(_publicKey)
    {
        require(!patients[msg.sender].isRegistered, "Already registered");
        require(!doctors[msg.sender].isRegistered, "Already registered as doctor");

        patients[msg.sender] = Patient(true, _publicKey);

        emit PatientRegistered(msg.sender);
    }

    /// @notice register as doctor (supply RSA public key and a name for UI)
    function registerDoctor(bytes calldata _publicKey, string calldata _name)
        external
        validateKeyBytes(_publicKey)
    {
        require(!doctors[msg.sender].isRegistered, "Already registered");
        require(!patients[msg.sender].isRegistered, "Already registered as patient");

        doctors[msg.sender] = Doctor(true, _publicKey, _name);

        emit DoctorRegistered(msg.sender, _name);
    }

    /// @notice Update patient's public key (for when keys are lost)
    /// @dev Allows re-registering with new keys if browser storage was cleared
    function updatePatientPublicKey(bytes calldata _newPublicKey)
        external
        validateKeyBytes(_newPublicKey)
    {
        require(patients[msg.sender].isRegistered, "Not registered as patient");

        patients[msg.sender].publicKey = _newPublicKey;

        emit PatientRegistered(msg.sender);
    }

    /// @notice Update doctor's public key (for when keys are lost)
    /// @dev Allows re-registering with new keys if browser storage was cleared
    function updateDoctorPublicKey(bytes calldata _newPublicKey)
        external
        validateKeyBytes(_newPublicKey)
    {
        require(doctors[msg.sender].isRegistered, "Not registered as doctor");

        doctors[msg.sender].publicKey = _newPublicKey;

        emit DoctorRegistered(msg.sender, doctors[msg.sender].name);
    }

    // -------- RECORD UPLOAD (PATIENT) -------- //

    /// @notice Patient uploads an encrypted PDF's IPFS CID, metadata, and encrypted AES key.
    /// @param _ipfsHash IPFS CID of the encrypted PDF
    /// @param _metadata Brief description/metadata
    /// @param _encryptedAESKey AES key encrypted with patient's own public key
    function addRecord(string calldata _ipfsHash, string calldata _metadata, bytes calldata _encryptedAESKey)
        external
        onlyPatient
        validateIPFS(_ipfsHash)
        validateMeta(_metadata)
        validateKeyBytes(_encryptedAESKey)
        returns (uint256)
    {
        uint256 id = nextRecordId++;

        records[id] = Record({
            id: id,
            ipfsHash: _ipfsHash,
            metadata: _metadata,
            addedBy: msg.sender,
            timestamp: block.timestamp,
            isDeleted: false,
            encryptedAESKey: _encryptedAESKey
        });

        recordToPatient[id] = msg.sender;
        patientRecordIds[msg.sender].push(id);

        emit RecordAdded(id, msg.sender, msg.sender);
        return id;
    }

    // -------- RECORD UPLOAD (DOCTOR FOR PATIENT) -------- //

    /// @notice Doctor adds a record for a patient; must already have access (patient authorized the doctor).
    /// @param _patient The patient address
    /// @param _ipfsHash IPFS CID of the encrypted PDF
    /// @param _metadata Brief description/metadata
    /// @param _encryptedAESKey AES key encrypted with patient's public key (so patient can decrypt)
    function addRecordForPatient(address _patient, string calldata _ipfsHash, string calldata _metadata, bytes calldata _encryptedAESKey)
        external
        onlyDoctor
        hasAccess(_patient)
        validateIPFS(_ipfsHash)
        validateMeta(_metadata)
        validateKeyBytes(_encryptedAESKey)
        returns (uint256)
    {
        require(patients[_patient].isRegistered, "Patient not registered");

        uint256 id = nextRecordId++;

        records[id] = Record({
            id: id,
            ipfsHash: _ipfsHash,
            metadata: _metadata,
            addedBy: msg.sender,
            timestamp: block.timestamp,
            isDeleted: false,
            encryptedAESKey: _encryptedAESKey
        });

        recordToPatient[id] = _patient;
        patientRecordIds[_patient].push(id);

        emit RecordAdded(id, _patient, msg.sender);
        return id;
    }

    // -------- ACCESS CONTROL (GRANT / REVOKE) -------- //

    /// @notice Patient grants doctor access (does not itself share keys; keys shared via shareKeyWithDoctor)
    function grantAccess(address _doctor) external onlyPatient {
        require(doctors[_doctor].isRegistered, "Doctor not registered");
        require(!doctorAccess[msg.sender][_doctor], "Already has access");

        doctorAccess[msg.sender][_doctor] = true;

        if (!patientDoctorExists[msg.sender][_doctor]) {
            patientDoctors[msg.sender].push(_doctor);
            patientDoctorExists[msg.sender][_doctor] = true;
        }

        emit AccessGranted(msg.sender, _doctor);
    }

    /// @notice Patient revokes doctor access. This sets access to false and deletes any stored re-encrypted keys for this doctor.
    /// Note: if patient has thousands of records, this loop can be expensive — consider using batch cleanup if needed.
    function revokeAccess(address _doctor) external onlyPatient {
        require(doctorAccess[msg.sender][_doctor], "No access to revoke");
        doctorAccess[msg.sender][_doctor] = false;

        uint256[] storage ids = patientRecordIds[msg.sender];
        for (uint i = 0; i < ids.length; i++) {
            delete reEncryptedKeys[msg.sender][_doctor][ids[i]];
        }

        emit AccessRevoked(msg.sender, _doctor);
    }

    // -------- KEY SHARING (PATIENT -> DOCTOR) -------- //

    /// @notice Share AES key for a single record encrypted with doctor's public key (bytes)
    /// @param _doctor doctor's address
    /// @param _recordId id of the record that this key unlocks
    /// @param _reEncryptedKey AES key encrypted with doctor's public key (binary bytes)
    function shareKeyWithDoctor(address _doctor, uint256 _recordId, bytes calldata _reEncryptedKey)
        external
        onlyPatient
        validateKeyBytes(_reEncryptedKey)
    {
        require(doctorAccess[msg.sender][_doctor], "Doctor not authorized");
        require(recordToPatient[_recordId] == msg.sender, "Not your record");
        require(!records[_recordId].isDeleted, "Record deleted");

        reEncryptedKeys[msg.sender][_doctor][_recordId] = _reEncryptedKey;

        emit KeyShared(msg.sender, _doctor, _recordId);
    }

    /// @notice Share multiple keys (bounded by MAX_BATCH)
    function shareAllKeysWithDoctor(address _doctor, uint256[] calldata _recordIds, bytes[] calldata _keys)
        external
        onlyPatient
    {
        require(doctorAccess[msg.sender][_doctor], "Doctor not authorized");
        require(_recordIds.length == _keys.length, "Length mismatch");
        require(_recordIds.length <= MAX_BATCH, "Batch too large");

        for (uint256 i = 0; i < _recordIds.length; i++) {
            uint256 id = _recordIds[i];
            require(recordToPatient[id] == msg.sender, "Not your record");
            require(!records[id].isDeleted, "Record deleted");
            require(_keys[i].length <= MAX_KEY_LENGTH, "Key too large");

            reEncryptedKeys[msg.sender][_doctor][id] = _keys[i];
            emit KeyShared(msg.sender, _doctor, id);
        }
    }

    // -------- KEY RETRIEVAL (DOCTOR) -------- //

    /// @notice Doctor fetches the AES key encrypted for them for a specific record (bytes)
    function getReEncryptedKey(address patientAddr, uint256 recordId)
        external
        view
        onlyDoctor
        hasAccess(patientAddr)
        returns (bytes memory)
    {
        return reEncryptedKeys[patientAddr][msg.sender][recordId];
    }

    // -------- RECORD DELETION -------- //

    /// @notice Soft-delete a record (marks deleted so it won't show up in listings)
    /// Note: IPFS file and shared keys might still exist off-chain; true deletion requires off-chain measures.
    function deleteRecord(uint256 _recordId) external onlyPatient {
        require(recordToPatient[_recordId] == msg.sender, "Not your record");
        require(!records[_recordId].isDeleted, "Already deleted");

        // zero out sensitive on-chain fields by marking deleted and clearing re-encrypted keys for all doctors
        records[_recordId].isDeleted = true;

        // clear re-encrypted keys for known doctors (best-effort)
        address[] storage docs = patientDoctors[msg.sender];
        for (uint i = 0; i < docs.length; i++) {
            delete reEncryptedKeys[msg.sender][docs[i]][_recordId];
        }

        emit RecordDeleted(_recordId, msg.sender);
    }

    // -------- VIEW / HELPERS -------- //

    /// @notice Get patient's public key (for encrypting data for them)
    function getPatientPublicKey(address p) external view returns (bytes memory) {
        require(patients[p].isRegistered, "Not registered");
        return patients[p].publicKey;
    }

    /// @notice Get doctor's public key (for encrypting data for them)
    function getDoctorPublicKey(address d) external view returns (bytes memory) {
        require(doctors[d].isRegistered, "Not registered");
        return doctors[d].publicKey;
    }

    /// @notice Get record's encrypted AES key (encrypted with patient's public key)
    /// @dev Patient uses this to retrieve their own encrypted AES key
    function getRecordEncryptedKey(uint256 recordId) external view returns (bytes memory) {
        require(recordToPatient[recordId] == msg.sender, "Not your record");
        require(!records[recordId].isDeleted, "Record deleted");
        return records[recordId].encryptedAESKey;
    }

    function isPatient(address addr) external view returns (bool) {
        return patients[addr].isRegistered;
    }

    function isDoctor(address addr) external view returns (bool) {
        return doctors[addr].isRegistered;
    }

    function checkAccess(address patientAddr, address doctorAddr) external view returns (bool) {
        return doctorAccess[patientAddr][doctorAddr];
    }

    /// @notice Patient list of active (non-deleted) records
    function getMyRecords() external view onlyPatient returns (Record[] memory) {
        return _getRecordsFor(msg.sender);
    }

    /// @notice Doctor fetches patient's records (if authorized)
    function getPatientRecords(address p) external view onlyDoctor hasAccess(p) returns (Record[] memory) {
        return _getRecordsFor(p);
    }

    /// internal helper: assemble records skipping deleted
    function _getRecordsFor(address p) internal view returns (Record[] memory) {
        uint256[] storage ids = patientRecordIds[p];
        uint256 count = 0;
        for (uint i = 0; i < ids.length; i++) {
            if (!records[ids[i]].isDeleted) count++;
        }

        Record[] memory out = new Record[](count);
        uint256 idx = 0;
        for (uint i = 0; i < ids.length; i++) {
            if (!records[ids[i]].isDeleted) {
                out[idx++] = records[ids[i]];
            }
        }
        return out;
    }
}
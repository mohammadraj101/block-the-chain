# Debug Registration Issue

## Changes Made

### 1. Simplified Key Generation
- Switched from RSA-2048 (which was too large) to simple 256-byte random keys
- Keys now stay well within the 512-byte contract limit

### 2. Added Debug Logging
- Console logs now show each step of registration
- You can see exactly where it's stuck

## How to Debug

### Step 1: Open Browser Console
1. Open your browser at http://localhost:8000
2. Press **F12** to open Developer Tools
3. Click on the **Console** tab
4. Keep it open while testing

### Step 2: Hard Refresh
Press `Ctrl+Shift+R` (Windows/Linux) or `Cmd+Shift+R` (Mac) to reload with cleared cache

### Step 3: Try Registration Again
1. Click "Connect Wallet"
2. Approve in MetaMask
3. Select Patient or Doctor
4. Click "Register"
5. **Watch the console for messages**

### Step 4: Check Console Output

You should see messages like:
```
Starting registration as: patient
Generating key pair...
Key pair generated, public key length: 514
Public key bytes length: 256
Submitting patient registration transaction...
```

Then MetaMask should pop up asking you to confirm.

### Common Issues and Solutions

#### Issue 1: "Key too large" error in console
**Solution:** Already fixed! The new code uses 256-byte keys.

#### Issue 2: Stuck at "Submitting transaction..."
**Causes:**
- MetaMask popup blocked or hidden
- Not enough ETH for gas
- Wrong network selected in MetaMask

**Solution:**
- Check for MetaMask popup (might be behind other windows)
- Verify you're on "IIT Bhilai Blockchain" network (Chain ID: 491002)
- Check you have ETH in your account

#### Issue 3: "User rejected transaction"
**Solution:** You clicked "Reject" in MetaMask. Just try again and click "Confirm"

#### Issue 4: Transaction fails in MetaMask
**Causes:**
- Already registered with this address
- Network connection issue
- Contract not deployed

**Solution:**
- Try a different MetaMask account
- Check network connection to http://10.10.0.60:8550
- Verify contract is deployed at: 0x60357129256815f4b249A8f1F668Ca06adDcdd98

#### Issue 5: Button stuck on "Registering..."
**Causes:**
- Transaction pending/taking long
- Error occurred but not caught

**Solution:**
- Wait for transaction to complete (check MetaMask activity)
- If it's been > 30 seconds, refresh page and try again
- Check console for error messages

### Step 5: Check MetaMask

If transaction is submitted, check MetaMask:
1. Click MetaMask extension
2. Click "Activity" tab
3. Look for the latest transaction
4. Check if it's:
   - ✅ **Confirmed** - Success! Wait for page reload
   - ⏳ **Pending** - Wait for it to complete
   - ❌ **Failed** - Check the error message

### Step 6: Check Transaction on Network

If you want to see the actual transaction:
1. Copy the transaction hash from console (after "Tx:")
2. You can use a block explorer if available for your network
3. Or check with your network administrator

## What Should Happen (Normal Flow)

```
1. Click "Register"
   ↓
2. Console: "Starting registration as: patient"
   ↓
3. Console: "Generating key pair..."
   ↓
4. Console: "Key pair generated, public key length: 514"
   ↓
5. Console: "Public key bytes length: 256"
   ↓
6. Console: "Submitting patient registration transaction..."
   ↓
7. MetaMask popup appears
   ↓
8. You click "Confirm" in MetaMask
   ↓
9. Console: "Patient registered! Tx: 0x..."
   ↓
10. Success message appears: "Registered as Patient successfully!"
   ↓
11. Console: "Reloading page in 2 seconds..."
   ↓
12. Page reloads
   ↓
13. Wallet auto-connects
   ↓
14. Dashboard appears!
```

## Still Stuck?

### Quick Checklist:
- [ ] Browser console is open (F12)
- [ ] MetaMask is unlocked
- [ ] MetaMask is on "IIT Bhilai Blockchain" network
- [ ] You have ETH in your account
- [ ] No MetaMask popup is hidden/blocked
- [ ] Contract address in app.js is: 0x60357129256815f4b249A8f1F668Ca06adDcdd98

### Copy Console Errors
If you see errors in the console:
1. Right-click on the error message
2. Select "Copy" or "Copy message"
3. Share the error message for help

### Test with Different Account
Try using a different MetaMask account:
1. Click MetaMask
2. Click account icon (top right)
3. Select or create a different account
4. Refresh page and try again

## Manual Test Transaction

If nothing works, let's test if you can interact with the contract at all:

Open browser console and run:
```javascript
// Test if contract is accessible
contract.methods.isPatient(currentAccount).call()
  .then(result => console.log('Is patient:', result))
  .catch(error => console.error('Error:', error));
```

This should return `false` if you're not registered yet. If this fails, the problem is with the contract connection, not registration.

## Next Steps After Successful Registration

Once registration works:
1. Your dashboard will appear automatically
2. Test adding a record
3. Test with a second account (for doctor/patient interaction)

Good luck! 🚀

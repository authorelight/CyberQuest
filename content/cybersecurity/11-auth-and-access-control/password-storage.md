---
title: Password Storage (Salted Hashing)
---
Never store passwords in plaintext or plain SHA-256. Use a **unique random salt** (to defeat rainbow tables) and a **slow key-derivation function** like `hashlib.pbkdf2_hmac` (or Argon2/bcrypt) to make brute-force guessing expensive.

In this lesson you will examine how **Password Storage (Salted Hashing)** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Without a unique salt, two users with the same password share identical hashes, letting attackers crack thousands of accounts at once.
%% end

%% blueteam Blue Team · Defensive Engineering
Generate a fresh 16-byte salt with `secrets.token_bytes(16)` for every password and use at least 200,000+ PBKDF2 iterations.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
whoami
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import hashlib, secrets
salt = secrets.token_bytes(16)
dk = hashlib.pbkdf2_hmac("sha256", b"P@ssw0rd!", salt, 1000)
print("Derived key bytes:", len(dk))
```

The browser demonstration uses 1,000 rounds to keep the exercise responsive. This is a demonstration setting, not a production recommendation. Real password storage should use a vetted implementation and a suitably high work factor, benchmarked for the application.

%% question q-password-storage-check | choice
Which defensive principle best applies to **Password Storage (Salted Hashing)**?
%% choice
Rely on obscurity and hide configuration details without validating access
%% choice correct
Verify assumptions automatically, apply least privilege, and layer independent controls
%% choice
Disable logging to reduce server overhead during assessments
%% explain
Strong security engineering never relies on obscurity alone. Automated checks, least privilege, and defense in depth ensure mistakes are caught early and contained.
%% end

## Your turn

%% exercise ex-pbkdf2-len | Derive a PBKDF2 key
Derive a PBKDF2-HMAC-SHA256 key for `b'test'` with salt `b'salt'` and `1000` iterations, and print its hex length (`64`).
%% starter
import hashlib
# Print len of hexdigest from pbkdf2_hmac
%% solution
import hashlib
print(len(hashlib.pbkdf2_hmac("sha256", b"test", b"salt", 1000).hex()))
%% tests
expect_output("64")
check(calls("pbkdf2_hmac"), "uses hashlib.pbkdf2_hmac")
expect(hashlib.pbkdf2_hmac("sha256", b"password", b"salt", 1).hex(), "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b", "matches the PBKDF2-HMAC-SHA256 reference vector")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Use PBKDF2-HMAC-SHA256 with a unique random salt per user.
- **Red Team view:** Without a unique salt, two users with the same password share identical hashes, letting attackers crack thousands of accounts at once.
- **Blue Team view:** Generate a fresh 16-byte salt with `secrets.token_bytes(16)` for every password and use at least 200,000+ PBKDF2 iterations.
- Automated verification in Python turns manual security checks into repeatable controls.

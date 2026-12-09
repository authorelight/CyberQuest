---
title: TLS & Common Crypto Pitfalls
---
**TLS 1.3** combines asymmetric key exchange (to agree on a session key) with fast symmetric authenticated encryption (AES-GCM or ChaCha20-Poly1305) for the actual traffic.

In this lesson you will examine how **TLS & Common Crypto Pitfalls** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Using Python's `random` module for session tokens or password reset links is predictable—an attacker can guess future values.
%% end

%% blueteam Blue Team · Defensive Engineering
Always use Python's `secrets` module (`secrets.token_hex(32)`) for tokens, API keys, and nonces.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat notes.md
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import secrets
token = secrets.token_hex(16)
print("Token length:", len(token))
```

%% question q-tls-and-pitfalls-check | choice
Which defensive principle best applies to **TLS & Common Crypto Pitfalls**?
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

%% exercise ex-token-len | Generate secure token length
Use `secrets.token_hex(16)` and print its character length (should be `32`).
%% starter
import secrets
# Generate a 16-byte hex token and print its length
%% solution
import secrets
print(len(secrets.token_hex(16)))
%% tests
expect_output("32")
check(calls("token_hex"), "uses secrets.token_hex")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Avoid rolling your own crypto, weak randomness, and reused nonces.
- **Red Team view:** Using Python's `random` module for session tokens or password reset links is predictable—an attacker can guess future values.
- **Blue Team view:** Always use Python's `secrets` module (`secrets.token_hex(32)`) for tokens, API keys, and nonces.
- Automated verification in Python turns manual security checks into repeatable controls.

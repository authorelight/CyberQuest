---
title: Asymmetric Keys & PKI
---
**Asymmetric cryptography** uses a mathematically linked **public key** and **private key**. Anyone can encrypt or verify signatures with the public key, while only the holder of the private key can decrypt or sign.

In this lesson you will examine how **Asymmetric Keys & PKI** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Without a trusted Public Key Infrastructure (PKI), an attacker on the network could substitute their own public key (Man-in-the-Middle).
%% end

%% blueteam Blue Team · Defensive Engineering
Certificate Authorities (CAs) sign X.509 certificates binding a domain name to its public key, which browsers verify automatically.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat notes.md
```

Now run the live Python example below to see how security engineers automate this check:

```python run
cert = {"subject": "lab-web-01.internal", "expired": False, "trusted_ca": True}
print("CERT VALID" if cert["trusted_ca"] and not cert["expired"] else "CERT REJECTED")
```

%% question q-asymmetric-and-pki-check | choice
Which defensive principle best applies to **Asymmetric Keys & PKI**?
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

%% exercise ex-cert-check | Validate certificate flags
Print `VALID` if `trusted_ca` is True and `expired` is False, else `REJECT`.
%% starter
cert = {"trusted_ca": True, "expired": True}
# Print VALID or REJECT
%% solution
cert = {"trusted_ca": True, "expired": True}
print("VALID" if cert["trusted_ca"] and not cert["expired"] else "REJECT")
%% tests
expect_output("REJECT")
check(uses("If", "IfExp"), "validates both fields")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- See how public/private key pairs solve key exchange and digital signatures.
- **Red Team view:** Without a trusted Public Key Infrastructure (PKI), an attacker on the network could substitute their own public key (Man-in-the-Middle).
- **Blue Team view:** Certificate Authorities (CAs) sign X.509 certificates binding a domain name to its public key, which browsers verify automatically.
- Automated verification in Python turns manual security checks into repeatable controls.

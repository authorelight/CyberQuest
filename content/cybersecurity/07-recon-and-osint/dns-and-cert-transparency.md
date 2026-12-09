---
title: DNS & Certificate Transparency
---
Every publicly trusted TLS certificate is recorded in **Certificate Transparency (CT)** logs. Defenders and authorized testers query these logs to spot newly issued or forgotten subdomains.

In this lesson you will examine how **DNS & Certificate Transparency** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Wildcard or expired certificates on decommissioned subdomains can lead to subdomain takeover if dangling DNS CNAME records remain.
%% end

%% blueteam Blue Team · Defensive Engineering
Remove DNS records immediately when decommissioning a cloud host or storage bucket.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
dig lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
certs = ["app.lab.internal", "old.lab.internal", "other.external"]
print([c for c in certs if c.endswith(".lab.internal")])
```

%% question q-dns-and-cert-transparency-check | choice
Which defensive principle best applies to **DNS & Certificate Transparency**?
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

%% exercise ex-ct-filter | Filter in-scope CT entries
Print only the domains ending with `.lab.internal`.
%% starter
certs = ["api.lab.internal", "partner.other.com", "auth.lab.internal"]
# Filter to .lab.internal
%% solution
certs = ["api.lab.internal", "partner.other.com", "auth.lab.internal"]
print([c for c in certs if c.endswith(".lab.internal")])
%% tests
expect_output("['api.lab.internal', 'auth.lab.internal']")
check(calls("endswith"), "uses endswith()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- See how public TLS certificate logs reveal subdomains.
- **Red Team view:** Wildcard or expired certificates on decommissioned subdomains can lead to subdomain takeover if dangling DNS CNAME records remain.
- **Blue Team view:** Remove DNS records immediately when decommissioning a cloud host or storage bucket.
- Automated verification in Python turns manual security checks into repeatable controls.

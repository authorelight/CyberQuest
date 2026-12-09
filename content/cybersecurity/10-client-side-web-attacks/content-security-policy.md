---
title: Content Security Policy (CSP)
---
A **Content Security Policy (CSP)** tells the browser which script sources are allowed. Avoiding `'unsafe-inline'` and wildcards (`*`) provides strong defense in depth even if an injection bug slips through.

In this lesson you will examine how **Content Security Policy (CSP)** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Adding `'unsafe-inline'` or `https:` to `script-src` weakens CSP so injected inline scripts can still execute.
%% end

%% blueteam Blue Team · Defensive Engineering
Start with `default-src 'self'; object-src 'none'; base-uri 'self'` and use nonces for any required scripts.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
csp = "default-src 'self'; script-src 'self'"
print("Strong CSP?", "'unsafe-inline'" not in csp and "*" not in csp)
```

%% question q-content-security-policy-check | choice
Which defensive principle best applies to **Content Security Policy (CSP)**?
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

%% exercise ex-csp-audit | Audit CSP for unsafe-inline
Print `WEAK` if `'unsafe-inline'` is in `csp`, else `STRONG`.
%% starter
csp = "default-src 'self'; script-src 'self' 'unsafe-inline'"
# Check for unsafe-inline
%% solution
csp = "default-src 'self'; script-src 'self' 'unsafe-inline'"
print("WEAK" if "'unsafe-inline'" in csp else "STRONG")
%% tests
expect_output("WEAK")
check(uses("If", "IfExp"), "checks unsafe-inline")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Restrict where scripts, styles, and frames can load from.
- **Red Team view:** Adding `'unsafe-inline'` or `https:` to `script-src` weakens CSP so injected inline scripts can still execute.
- **Blue Team view:** Start with `default-src 'self'; object-src 'none'; base-uri 'self'` and use nonces for any required scripts.
- Automated verification in Python turns manual security checks into repeatable controls.

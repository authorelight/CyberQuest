---
title: Strict Input Validation
---
An **allowlist** defines exactly what valid input looks like (for example, `^[a-zA-Z0-9_]{3,20}$` for a username) and rejects everything else. Allowlists are far stronger than blocklists, which attackers bypass with encoding tricks.

In this lesson you will examine how **Strict Input Validation** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Blocklists that only strip `SELECT` or `'` are routinely bypassed with mixed case, comments, or alternative encodings.
%% end

%% blueteam Blue Team · Defensive Engineering
Validate format, length, and type at the edge, AND parameterize every downstream query.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat web.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import re
pat = re.compile(r"^[a-zA-Z0-9_]{3,20}$")
for u in ["amina_01", "a", "admin'--"]:
    print(u, "->", bool(pat.match(u)))
```

%% question q-strict-input-validation-check | choice
Which defensive principle best applies to **Strict Input Validation**?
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

%% exercise ex-username-allow | Validate a username
Print `VALID` if `user` matches `^[a-zA-Z0-9_]{3,16}$`, else `REJECT`.
%% starter
import re
user = "sec_analyst"
# Validate against allowlist regex
%% solution
import re
user = "sec_analyst"
print("VALID" if re.match(r"^[a-zA-Z0-9_]{3,16}$", user) else "REJECT")
%% tests
expect_output("VALID")
check(calls("match"), "uses re.match")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Combine parameterization with allowlist regexes for defense in depth.
- **Red Team view:** Blocklists that only strip `SELECT` or `'` are routinely bypassed with mixed case, comments, or alternative encodings.
- **Blue Team view:** Validate format, length, and type at the edge, AND parameterize every downstream query.
- Automated verification in Python turns manual security checks into repeatable controls.

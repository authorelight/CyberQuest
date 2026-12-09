---
title: Output Encoding & XSS Prevention
---
**Cross-Site Scripting (XSS)** occurs when untrusted input is rendered into HTML without escaping, letting `<script>` or event handlers run inside another user's browser session.

In this lesson you will examine how **Output Encoding & XSS Prevention** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Stored XSS in a comment field or profile bio executes automatically for every user—including admins—who views the page.
%% end

%% blueteam Blue Team · Defensive Engineering
Always escape untrusted strings for the exact output context (HTML body, attribute, JS) using `html.escape(text, quote=True)` or auto-escaping templates.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import html
untrusted = '<script>alert("xss")</script>'
print(html.escape(untrusted, quote=True))
```

%% question q-xss-and-encoding-check | choice
Which defensive principle best applies to **Output Encoding & XSS Prevention**?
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

%% exercise ex-html-escape | Escape untrusted HTML
Use `html.escape` to neutralize `<b>hi</b>` and print the escaped string.
%% starter
import html
raw = "<b>hi</b>"
# Print HTML-escaped string
%% solution
import html
raw = "<b>hi</b>"
print(html.escape(raw, quote=True))
%% tests
expect_output("&lt;b&gt;hi&lt;/b&gt;")
check(calls("escape"), "uses html.escape")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Escape untrusted text with `html.escape` so browsers render text, never scripts.
- **Red Team view:** Stored XSS in a comment field or profile bio executes automatically for every user—including admins—who views the page.
- **Blue Team view:** Always escape untrusted strings for the exact output context (HTML body, attribute, JS) using `html.escape(text, quote=True)` or auto-escaping templates.
- Automated verification in Python turns manual security checks into repeatable controls.

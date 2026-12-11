---
title: "The Security Mindset: cheat sheet"
---
## What security protects (CIA)

| Pillar | Means | Example failure |
| --- | --- | --- |
| **Confidentiality** | only the right people can see it | order details sent to a stranger |
| **Integrity** | it is correct and unchanged | a price changed without approval |
| **Availability** | it works when needed | the website down on Saturday |

## The risk words

| Word | Meaning | TundeMart example |
| --- | --- | --- |
| **Asset** | something valuable that could be harmed | the customer list |
| **Threat** | something that could cause harm | a criminal gang |
| **Vulnerability** | a weakness a threat could exploit | the password `tundemart123` |
| **Risk** | likelihood times impact | 4 x 5 = 20, HIGH |
| **Control** | something that reduces a risk | a tested backup |

## Permission and scope

- **No written permission, no testing.** Good intentions are not permission.
- Permission names **who**, **what**, **when**, and is signed by the **owner**.
- **Scope** lists what may be tested. Anything else is out of scope.
- **Rules of engagement**: stay in the window, no denial of service, no phishing, stop at personal data, keep notes, know the emergency contact.
- Found something by accident? Stop, write it down, report it privately (**responsible disclosure**).

## Method and notes

`Plan -> Discover -> Test -> Verify -> Report`, then **retest** after fixes.

A good note: `09:20 | 10.10.0.21 | nmap | 5 open ports | ask Chidi about 3306`

## Lab terminal basics

```shell
help                          # what the lab understands
man grep                      # short manual for a command
cat scope.txt                 # print a file
head -n 3 evidence/auth.log   # first 3 lines
grep analyst evidence/auth.log  # lines containing a word
```

The prompt `analyst@lab-ws:~$` means user `analyst`, machine `lab-ws`, folder `~` (home).

## Python patterns from this module

```python
risk = 4 * 5                         # 20
level = "HIGH" if risk >= 15 else "LOWER"

in_scope = {"10.10.0.21", "10.10.0.22"}
"10.10.0.50" in in_scope             # False

sorted({22, 80, 3306} - {22, 80})    # [3306]: open but not needed
" -> ".join(["Plan", "Test"])        # 'Plan -> Test'
"a,b,c".split(",")                   # ['a', 'b', 'c']
```

---
title: Mapping an Attack Surface
---
An **attack surface** is the sum of every exposed entry point where an untrusted actor can send data or interact with a system: open network ports, web forms, APIs, file uploads, and authentication flows.

In this lesson you will examine how **Mapping an Attack Surface** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Every unnecessary open port, debug route, or default credential expands the surface an adversary can probe.
%% end

%% blueteam Blue Team · Defensive Engineering
Reducing the attack surface—closing unused ports, disabling debug endpoints, and isolating internal databases—eliminates entire classes of risk.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat scope.txt
```

Now run the live Python example below to see how security engineers automate this check:

```python run
ports = [22, 80, 443, 5432]
public = [p for p in ports if p in (80, 443)]
print("Public web ports:", public)
```

%% question q-attack-surfaces-check | choice
Which defensive principle best applies to **Mapping an Attack Surface**?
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

%% exercise ex-surface-count | Count exposed services
Given a list of ports, print how many are outside the approved web set `{80, 443}`.
%% starter
open_ports = [22, 80, 443, 3306, 8080]
approved = {80, 443}
# Count and print how many ports are not in approved
%% solution
open_ports = [22, 80, 443, 3306, 8080]
approved = {80, 443}
print(sum(1 for p in open_ports if p not in approved))
%% tests
expect_output("3")
check(calls("print"), "prints the count")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end


## Start with the system, not the scanner

Imagine Chidi is reviewing a small online shop. Customers use a website to browse products, sign in, upload proof of payment and check delivery updates. Staff use a separate dashboard to manage stock. The shop also relies on a database and a third-party payment service.

Every place where a person, device or another system can interact with these components may be part of the **attack surface**. It includes more than open network ports. Web pages, APIs, login forms, file uploads, remote administration tools, cloud storage and supplier connections can all create entry points.

A useful assessment begins with an inventory. Identify the systems, their owners, the information they handle and how they connect. Do not assume that a service is safe because it is not visible on the public website. Internal services and third-party integrations still need appropriate protection.

```python run
entry_points = ["website", "staff dashboard", "payment API", "file upload"]
for item in entry_points:
    print("Review:", item)
```

This list is only an example inventory. A real inventory should be checked with system owners and approved documentation. It should not be built by probing systems outside the agreed scope.

## Understand trust boundaries

A **trust boundary** is a point where information or control moves between areas with different levels of trust. A customer browser sending a request to a web server is one boundary. A web server querying a database is another. A staff member using an administrative dashboard crosses a different boundary from an ordinary customer.

At each boundary, ask what data crosses it, who controls that data, how the receiving system validates it and what permissions apply. Data supplied by a browser should be treated as untrusted, even if the website itself is operated by the organisation.

A common design mistake is to rely on a control at the front end while leaving the back end unprotected. Hiding an administrator button does not stop someone from sending a request directly to the server. The server must check the user's identity and permission for the requested action.

```python run
requests = [
    {"source": "customer", "action": "view_product"},
    {"source": "customer", "action": "change_stock"},
    {"source": "staff", "action": "change_stock"}
]
for request in requests:
    print(request["source"], "requests", request["action"])
```

The output helps us inspect who is requesting which action. It does not decide whether the request is allowed. That decision belongs in an access-control rule enforced by the server.

## Reduce unnecessary exposure

An exposed service is not automatically vulnerable, and a closed port does not prove that a system is secure. The goal is to understand why each service exists, who needs it and whether its exposure is appropriate.

A database may need to accept connections from an application server but not from the public internet. A debugging page may be useful during development but should not remain available in a production environment. An old account may no longer be needed and should be reviewed.

Use an approved inventory to compare expected services with observed configuration. Investigate differences rather than making assumptions. Changes should follow the organisation's change process, because closing a service without understanding its purpose can interrupt legitimate work.

```python run
services = ["https", "ssh", "database", "debug-console"]
public_services = {"https"}
for service in services:
    if service in public_services:
        print(service, "public")
    else:
        print(service, "review access")
```

This is a classification exercise, not a network scan. In a real environment, confirm service ownership and business need before changing access.

## Prioritise what matters

A long list of entry points can overwhelm a team. Prioritise using context: the sensitivity of the information, the importance of the service, the exposure of the entry point, the strength of existing controls and the likely impact of misuse.

For example, an internet-facing login system that protects staff access to customer records deserves careful attention. A low-impact internal status page may require a different level of effort. The point is not to ignore small systems, but to use evidence to decide where limited time should go first.

Keep the reasoning visible. Record why an entry point matters, what evidence supports the assessment and which owner is responsible for the next action. This makes the review useful to both technical staff and decision-makers.

```python run
assets = ["customer records", "payment service", "status page"]
priority = {"customer records": "high", "payment service": "high", "status page": "review"}
for asset in assets:
    print(asset, ":", priority[asset])
```

%% question q-attack-surface-boundary | choice
A website hides the stock-management button from customers, but the server accepts stock changes without checking the user's role. Which issue does this illustrate?
%% choice
The website has no attack surface
%% choice correct
A trust-boundary control is missing on the server
%% choice
The database must be publicly accessible
%% explain
The browser interface is not a security boundary. The server must verify the user's permission for every protected action, regardless of which buttons the interface displays.
%% end

## Your turn: map and review

%% exercise ex-surface-review-list | Identify services that need review
Print each service that is not in the approved public set.
%% starter
services = ["https", "ssh", "database", "debug-console"]
approved_public = {"https"}
# Print services that need an access review
%% solution
services = ["https", "ssh", "database", "debug-console"]
approved_public = {"https"}
for service in services:
    if service not in approved_public:
        print(service)
%% tests
expect_output("ssh\ndatabase\ndebug-console")
check(uses("For"), "reviews every service")
%% hint
The approved set contains only the public service.
%% hint
Print a service when it is not in the approved set.
%% end

%% exercise ex-surface-count-entrypoints | Count the entry points
Print how many entry points are listed in the inventory.
%% starter
entry_points = ["login", "search", "upload", "staff-api"]
# Print the number of entry points
%% solution
entry_points = ["login", "search", "upload", "staff-api"]
print(len(entry_points))
%% tests
expect_output("4")
check(calls("len"), "counts the inventory")
%% hint
The list already contains the entry points.
%% hint
Use len to count the items in the list.
%% end

## What you learned

- Identify entry points, exposed services, and trust boundaries in modern systems.
- **Red Team view:** Every unnecessary open port, debug route, or default credential expands the surface an adversary can probe.
- **Blue Team view:** Reducing the attack surface—closing unused ports, disabling debug endpoints, and isolating internal databases—eliminates entire classes of risk.
- Automated verification in Python turns manual security checks into repeatable controls.

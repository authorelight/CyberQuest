---
title: Reading JSON Alerts Safely
---
TundeMart's hosting company runs basic monitoring on the shop server. When something looks wrong, it raises an **alert** and adds it to a file in a format called **JSON**. On a quiet day there are a handful; on a bad day, hundreds. Zainab wants the triage bot to answer one question every morning: "Which alerts should a person look at first?"

There is a second, quieter question. The alerts are written by a program, but some of their contents come from the outside world: addresses taken from network traffic, user names typed by strangers. So the bot must keep working when an alert is missing a field, has an odd value or arrives half-written, and it must never treat the contents as instructions. In this lesson you will read JSON, rank and group alerts, and handle messy data without crashing or being fooled.

## JSON in two minutes

**JSON** (JavaScript Object Notation) is a way of writing data as text. Almost every web service, security tool and API speaks it. It has only a few building blocks, and each becomes a familiar Python type:

| JSON | Example | Python |
| --- | --- | --- |
| object | `{"id": "A-1001", "severity": "medium"}` | dictionary |
| array | `["A-1001", "A-1002"]` | list |
| string | `"web01"` | text (`str`) |
| number | `3`, `48.5` | `int`, `float` |
| `true`, `false` | `true` | `True`, `False` |
| `null` | `null` | `None` |

`json.loads()` (load from a string) turns JSON text into Python values, and `json.dumps()` (dump to a string) goes the other way:

```python run
import json

data = json.loads('{"blocked": true, "reason": null, "count": 3}')
print(data)
print(data["count"] + 1)

print(json.dumps({"id": "A-1003", "checked": True, "note": None}, indent=2))
```

`indent=2` spreads the output over several lines, indented by two spaces, which makes it easier for people to read.

## Loading the alerts

Here is the monitoring file:

```shell sim label="Analyst workstation"
cat evidence/alerts.json
grep -c high evidence/alerts.json
```

`grep` counts three lines containing "high", which happens to be right. But it would also count an alert whose rule was "high CPU use" with a severity of "low". Reading the JSON properly, field by field, removes that guesswork. The file is attached:

%% file alerts.json
[
  {"id": "A-1001", "time": "09:02:14", "rule": "SSH brute force", "host": "web01", "src": "203.0.113.45", "severity": "medium"},
  {"id": "A-1002", "time": "09:03:12", "rule": "Sensitive file served", "host": "web01", "src": "203.0.113.45", "severity": "high"},
  {"id": "A-1003", "time": "09:05:44", "rule": "Login from unusual network", "host": "web01", "src": "198.51.100.77", "severity": "high"},
  {"id": "A-1004", "time": "09:06:02", "rule": "Sudo denied", "host": "web01", "src": "198.51.100.77", "severity": "medium"},
  {"id": "A-1005", "time": "09:12:30", "rule": "Outbound to unknown address", "host": "web01", "src": "10.10.0.21", "severity": "high"},
  {"id": "A-1006", "time": "09:20:00", "rule": "Antivirus definitions updated", "host": "lab-ws", "src": "10.10.0.5", "severity": "low"}
]
%% end

```python run
import json

alerts = json.loads(open("alerts.json").read())
print(len(alerts), "alerts; the first is a", type(alerts[0]).__name__)

for alert in alerts:
    if alert["severity"] == "high":
        print(alert["time"], alert["rule"], "from", alert["src"])
```

The file is an array of objects, so Python gives a list of dictionaries: the same records you built from log lines in the first lesson, delivered ready-made.

%% question q-json-types | predict
What does this program print?

```python
import json
print(json.loads('{"blocked": true, "reason": null}'))
```
%% answer
{'blocked': True, 'reason': None}
%% explain
JSON's `true` becomes Python's `True` and `null` becomes `None`. Python prints dictionaries with single quotes, while JSON always uses double quotes: the same data, written in two languages.
%% end

## Putting the worst first

A list in time order buries the important alerts. **Sorting by severity** brings them to the top. Words like "high" and "low" do not sort usefully as text (alphabetically, "high" comes before "low" and "medium"), so give each one a number:

```python run
import json

RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def rank(alert):
    return RANK.get(alert.get("severity"), 5)

alerts = json.loads(open("alerts.json").read())
for alert in sorted(alerts, key=rank, reverse=True):
    print(f"{alert['severity']:<7} {alert['id']}  {alert['rule']}")
```

`sorted(..., key=rank)` calls `rank()` on every alert and sorts by the numbers it returns; `reverse=True` puts the biggest first. Alerts with the same rank keep their original order, here the time order.

Look at the `5`: a severity the bot does not recognise, or a missing one, ranks **above** critical. That is a deliberate choice called **failing safe**: when the program cannot tell how bad something is, it asks a person instead of hiding it at the bottom.

## Grouping alerts

Single alerts are clues; groups tell stories. Collect the alert numbers for each source address:

```python run
import json

alerts = json.loads(open("alerts.json").read())
by_source = {}
for alert in alerts:
    by_source.setdefault(alert["src"], []).append(alert["id"])

for source, ids in by_source.items():
    print(f"{source:<15} {ids}")
```

`setdefault(key, [])` returns the list stored under the key, first creating an empty one if there is none, so `.append()` always has a list to add to.

Two stories jump out. `203.0.113.45` guessed passwords and then downloaded a sensitive file. `198.51.100.77` logged in from an unusual network and then tried to become the administrator. Grouping turned six lines into two incidents: that is triage.

## When the data is messy

The hosting company also offers alerts through an **API**, a web address that programs call to fetch data. The API's JSON is less tidy. Here is a real-looking batch, and what goes wrong:

```python run
import json

batch = '''[
  {"id": "B-1", "severity": "HIGH", "src": "203.0.113.45"},
  {"id": "B-2"},
  {"id": "B-3", "severity": null, "src": 42},
  {"id": "B-4", "severity": "urgent", "src": "198.51.100.23"}
]'''

for alert in json.loads(batch):
    try:
        print(alert["id"], alert["severity"].lower(), alert["src"])
    except (KeyError, AttributeError) as error:
        print(alert["id"], "crashed with", type(error).__name__)
```

`B-2` has no `severity` at all, so `alert["severity"]` raises a `KeyError`. `B-3` has `null`, and `None` has no `.lower()`. Both would crash a program that trusts the data. The fix is to **clean** every alert into a fixed shape before using it:

```python run
import json

def clean(alert):
    severity = alert.get("severity")
    if isinstance(severity, str):
        severity = severity.lower()
    else:
        severity = "unknown"
    return {"id": str(alert.get("id", "?")),
            "severity": severity,
            "src": str(alert.get("src", "unknown"))}

batch = '[{"id": "B-1", "severity": "HIGH", "src": "203.0.113.45"}, {"id": "B-2"}, {"id": "B-3", "severity": null, "src": 42}]'
for alert in json.loads(batch):
    print(clean(alert))
```

`alert.get("severity")` returns `None` instead of crashing when the key is missing. `isinstance(severity, str)` asks "is this text?", so `.lower()` only runs when it can work. `str()` turns the stray number `42` into text, so later code can rely on every field being text.

%% question q-json-get | choice
`alert = {"id": "B-2"}`. Which expression gives `"unknown"` instead of crashing?
%% choice
`alert["severity"]`
%% choice correct
`alert.get("severity", "unknown")`
%% choice
`alert.severity`
%% choice
`alert.get["severity"]`
%% explain
Square brackets raise a `KeyError` for a missing key. `.get(key, default)` returns the default instead. Dictionaries have no attributes named after their keys, and `get` is a method, so it needs round brackets.
%% end

## Broken JSON, and data that pretends to be code

Sometimes the text is not valid JSON at all: a file cut short, an error page instead of data. `json.loads()` then raises `json.JSONDecodeError`, which you catch like any other error:

```python run
import json

for text in ['[{"id": "C-1", "severity": "high"}]',
             '[{"id": "C-1", "severity": "high"},',
             "__import__('os').listdir('/')"]:
    try:
        alerts = json.loads(text)
        print("read", len(alerts), "alert(s)")
    except json.JSONDecodeError as error:
        print("not JSON, skipped:", error)
```

The third text is a line of Python that would list the server's files if Python ran it. `json.loads()` refuses it: JSON can only describe data, so loading it never runs anything. Python's `eval()`, which **does** run text as code, has been used by careless programs to "load" data, and every such program can be taken over by whoever writes its input.

%% redteam Poisoned fields
Attackers shape the data that alerts are made from: a user name containing HTML for the dashboard, an address field that is not an address, a field ten megabytes long. Each one aims at whatever reads the alert next.
%% end

%% blueteam Clean at the door
Load with `json.loads()`, never `eval()`. Clean every record into a fixed shape, check types before using values, limit how much you read, and count the records you reject so a person can look at them.
%% end

## Your turn

%% exercise ex-json-read | Read one alert
`text` holds one alert as JSON. Load it with `json.loads()` and print its rule and its source address, separated by a space.

```output
Sudo denied 198.51.100.77
```
%% starter
import json

text = '{"id": "A-1004", "rule": "Sudo denied", "src": "198.51.100.77", "severity": "medium"}'
# Load the alert and print its rule and source
%% solution
import json

text = '{"id": "A-1004", "rule": "Sudo denied", "src": "198.51.100.77", "severity": "medium"}'
alert = json.loads(text)
print(alert["rule"], alert["src"])
%% tests
expect_output("Sudo denied 198.51.100.77")
check(calls("loads"), "uses json.loads()")
%% hint
`alert = json.loads(text)` gives a dictionary.
%% hint
Print `alert["rule"]` and `alert["src"]` with one `print()`.
%% end

%% exercise ex-json-high | The urgent ones
Write a function `urgent_ids(alerts)` that takes a list of alert dictionaries and returns the ids of the alerts whose severity is `"high"` or `"critical"`, in any mix of capital letters, keeping their order. Alerts with a missing or non-text severity are not urgent here (the next exercise deals with them).
%% starter
def urgent_ids(alerts):
    # Keep the ids of high and critical alerts
    pass
%% solution
def urgent_ids(alerts):
    ids = []
    for alert in alerts:
        severity = alert.get("severity")
        if isinstance(severity, str) and severity.lower() in ("high", "critical"):
            ids.append(alert.get("id"))
    return ids
%% tests
import json
alerts = json.loads(open("alerts.json").read())
expect(urgent_ids(alerts), ["A-1002", "A-1003", "A-1005"], "the attached alerts")
expect(urgent_ids([{"id": "B-1", "severity": "HIGH"}, {"id": "B-2"}, {"id": "B-3", "severity": None}, {"id": "B-4", "severity": "Critical"}, {"id": "B-5", "severity": 3}]), ["B-1", "B-4"], "messy alerts")
expect(urgent_ids([]), [], "no alerts")
%% hint
Use `alert.get("severity")` so a missing key gives `None` instead of a crash.
%% hint
Only call `.lower()` after checking `isinstance(severity, str)`, then test `in ("high", "critical")`.
%% end

%% exercise ex-json-worst | Challenge: worst first
Write a function `worst_first(text)` that takes JSON text holding a list of alerts and returns their ids, worst first:

- rank `critical` 4, `high` 3, `medium` 2, `low` 1 (in any capitals)
- a missing, `null`, non-text or unrecognised severity ranks **5**, above everything, so a person checks it
- alerts with the same rank keep their original order; an alert without an id is shown as `"?"`
- if the text is not valid JSON, return an empty list
%% starter
import json

RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def worst_first(text):
    # Load safely, rank each alert, sort worst first
    pass
%% solution
import json

RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def rank(alert):
    severity = alert.get("severity")
    if isinstance(severity, str):
        return RANK.get(severity.lower(), 5)
    return 5

def worst_first(text):
    try:
        alerts = json.loads(text)
    except json.JSONDecodeError:
        return []
    ordered = sorted(alerts, key=rank, reverse=True)
    return [alert.get("id", "?") for alert in ordered]
%% tests
expect(worst_first(open("alerts.json").read()), ["A-1002", "A-1003", "A-1005", "A-1001", "A-1004", "A-1006"], "the attached alerts")
batch = '[{"id": "B-1", "severity": "low"}, {"id": "B-2"}, {"id": "B-3", "severity": "HIGH"}, {"severity": "medium"}, {"id": "B-5", "severity": "urgent"}, {"id": "B-6", "severity": null}]'
expect(worst_first(batch), ["B-2", "B-5", "B-6", "B-3", "?", "B-1"], "messy alerts")
expect(worst_first('[{"id": "C-1", "severity": "high"},'), [], "broken JSON")
expect(worst_first("[]"), [], "no alerts")
%% hint
Write a helper `rank(alert)` that returns a number: look the lower-case severity up in `RANK` with a default of 5, and return 5 when the severity is not text.
%% hint
Wrap `json.loads(text)` in `try` and return `[]` in `except json.JSONDecodeError:`.
%% hint
`sorted(alerts, key=rank, reverse=True)` puts the worst first and keeps ties in order. Then collect `alert.get("id", "?")` for each.
%% end

## What you learned

- **JSON** writes data as text: objects, arrays, strings, numbers, `true`/`false` and `null` become dictionaries, lists, text, numbers, `True`/`False` and `None`.
- `json.loads()` reads JSON text and `json.dumps(..., indent=2)` writes it; loading JSON never runs code, unlike `eval()`, which must never be used on data.
- Sort alerts with a ranking function, `sorted(alerts, key=rank, reverse=True)`, and **fail safe**: unknown severities go to the top for a person to check.
- Grouping alerts by source turns many lines into a few incidents.
- Messy data is normal: use `.get()` with defaults, check types with `isinstance()`, clean each record into a fixed shape, and catch `json.JSONDecodeError`.

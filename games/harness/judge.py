"""Test-case harness for the judge game engine."""
import ast
import builtins
import contextlib
import io
import json
import math
import traceback

def setup(level):
    prelude = ""
    for item in (level.get("sections") or {}).get("prelude", []):
        prelude += item.get("text", "") + "\n"
    names = {}
    if prelude.strip():
        exec(compile(prelude, "<prelude>", "exec"), names)
    return {"names": names}

def _prelude_names(level):
    """The names a level's %% prelude defines, fresh for each run, so tests see them too."""
    names = setup(level).get("names") or {}
    return {k: v for k, v in names.items() if not k.startswith("__")}

def _normal(text, level):
    text = str(text or "").replace("\r\n", "\n").strip()
    if str(cfg(level, "ignore_space", "false")).lower() in ("1", "true", "yes"):
        text = " ".join(text.split())
    if str(cfg(level, "ignore_case", "false")).lower() in ("1", "true", "yes"):
        text = text.lower()
    return text

def _error_text(error):
    if not error:
        return ""
    return "{}: {}".format(error.get("type", "Error"), error.get("message", "Program error"))

def _finish_result(ctx, cases, mode):
    source, level = ctx["source"], ctx["level"]
    problems = rule_problems(source, level)
    if problems:
        cases = [{"name": "Code rules", "hidden": False, "ok": False, "error": " ".join(problems), "input": "", "expected": "", "got": ""}]
    passed = bool(cases) and all(c.get("ok") for c in cases) and not problems
    stars = stars_for(source, level, passed)
    lines = code_lines(source)
    par = cfg(level, "par", "")
    return {
        "passed": passed, "stars": stars,
        "message": ("All {} tests passed.".format(len(cases)) if passed else "{} of {} tests passed.".format(sum(1 for c in cases if c.get("ok")), len(cases))),
        "detail": ("{} lines of code; par is {}.".format(lines, par) if par else "{} lines of code.".format(lines)),
        "stats": {"lines": lines, "par": par},
        "mode": mode, "cases": cases
    }

def finish(ctx):
    level, source = ctx["level"], ctx["source"]
    mode = str(cfg(level, "mode", "io")).lower()
    cases = []
    if mode == "io":
        ins = secs(level, "in")
        outs = secs(level, "out")
        for index, item in enumerate(ins):
            arg = str(item.get("arg", ""))
            hidden = "hidden" in arg.lower().split()
            label = " ".join(x for x in arg.split() if x.lower() != "hidden") or "Test {}".format(index + 1)
            expected = (outs[index].get("text", "") if index < len(outs) else "")
            result = run_source(source, names=_prelude_names(level), files=None, stdin=item.get("text", ""))
            got = result.get("stdout", "")
            error = result.get("error")
            ok = not error and _normal(got, level) == _normal(expected, level)
            cases.append({
                "name": label, "hidden": hidden, "ok": ok,
                "input": item.get("text", ""), "expected": expected, "got": got,
                "error": _error_text(error) if error else ""
            })
    elif mode == "function":
        initial = run_source(source, names=_prelude_names(level))
        ns = initial.get("ns") or {}
        if initial.get("error"):
            cases.append({"name": "Program setup", "hidden": False, "ok": False, "input": "", "expected": "", "got": "", "error": _error_text(initial["error"])})
        else:
            calls, returns = secs(level, "call"), secs(level, "returns")
            for index, item in enumerate(calls):
                arg = str(item.get("arg", ""))
                hidden = "hidden" in arg.lower().split()
                label = " ".join(x for x in arg.split() if x.lower() != "hidden") or "Test {}".format(index + 1)
                expected_text = returns[index].get("text", "") if index < len(returns) else ""
                try:
                    actual = eval(compile(item.get("text", ""), "<game-call>", "eval"), ns)
                    expected = eval(compile(expected_text, "<game-expected>", "eval"), {})
                    approx = float(cfg(level, "approx", 0) or 0)
                    ok = abs(actual - expected) <= approx if approx else actual == expected
                    err = ""
                    got = repr(actual)
                except BaseException as exc:
                    ok, err, got = False, "{}: {}".format(type(exc).__name__, exc), ""
                cases.append({"name": label, "hidden": hidden, "ok": ok, "input": item.get("text", ""), "expected": expected_text, "got": got, "error": err})
    elif mode == "script":
        initial = run_source(source, names=_prelude_names(level))
        ns = initial.get("ns") or {}
        if initial.get("error"):
            cases.append({"name": "Program setup", "hidden": False, "ok": False, "input": "", "expected": "", "got": "", "error": _error_text(initial["error"])})
        else:
            for index, item in enumerate(secs(level, "test")):
                arg = str(item.get("arg", ""))
                hidden = "hidden" in arg.lower().split()
                label = " ".join(x for x in arg.split() if x.lower() != "hidden") or "Test {}".format(index + 1)
                failures = []
                def check(condition, message="Check failed"):
                    if not condition: failures.append(str(message))
                def expect(actual, expected, label=""):
                    if actual != expected: failures.append(label or "Expected {!r}, got {!r}".format(expected, actual))
                def raises(exc_type, fn, *args):
                    try: fn(*args)
                    except exc_type: return True
                    except BaseException: return False
                    return False
                def printed(fn, *args, **kwargs):
                    stream = io.StringIO()
                    with contextlib.redirect_stdout(stream): fn(*args, **kwargs)
                    return stream.getvalue()
                env = dict(ns, check=check, expect=expect, raises=raises, printed=printed, source=lambda: source)
                try:
                    exec(compile(item.get("text", ""), "<game-test>", "exec"), env)
                except BaseException as exc:
                    failures.append("{}: {}".format(type(exc).__name__, exc))
                cases.append({"name": label, "hidden": hidden, "ok": not failures, "input": item.get("text", ""), "expected": "", "got": "", "error": "; ".join(failures)})
    else:
        cases.append({"name": "Game configuration", "hidden": False, "ok": False, "input": "", "expected": "", "got": "", "error": "Unknown judge mode: " + mode})
    return _finish_result(ctx, cases, mode)

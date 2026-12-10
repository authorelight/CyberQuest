"""Shared helpers for CyberQuest game harnesses."""
import ast
import re

def sec(level, name, default=""):
    items = (level.get("sections") or {}).get(name) or []
    return items[0].get("text", default) if items else default

def secs(level, name):
    return list((level.get("sections") or {}).get(name) or [])

def cfg(level, name, default=None):
    return (level.get("config") or {}).get(name, default)

def words(value):
    if isinstance(value, (list, tuple, set)):
        return [str(x) for x in value]
    return [x for x in re.split(r"[\s,]+", str(value or "").strip()) if x]

def code_lines(source):
    return sum(1 for line in str(source or "").splitlines() if line.strip() and not line.lstrip().startswith("#"))

def short(value, limit=180):
    text = value if isinstance(value, str) else repr(value)
    return text if len(text) <= limit else text[:limit - 1] + "…"

def uses(source, word):
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return False
    for node in ast.walk(tree):
        if isinstance(node, (ast.Name, ast.Call)) and getattr(node, "id", None) == word:
            return True
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == word:
            return True
        if isinstance(node, (ast.For, ast.AsyncFor)) and word == "for":
            return True
        if isinstance(node, ast.While) and word == "while":
            return True
        if isinstance(node, ast.If) and word == "if":
            return True
    return False

def rule_problems(source, level):
    problems = []
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return problems
    forbidden = set(words(cfg(level, "forbid", "")))
    required = set(words(cfg(level, "require", "")))
    construct_nodes = {
        "for": (ast.For, ast.AsyncFor), "while": (ast.While,), "if": (ast.If,),
        "def": (ast.FunctionDef, ast.AsyncFunctionDef), "class": (ast.ClassDef,),
        "import": (ast.Import, ast.ImportFrom), "lambda": (ast.Lambda,),
        "try": (ast.Try,), "with": (ast.With, ast.AsyncWith), "return": (ast.Return,),
        "yield": (ast.Yield, ast.YieldFrom), "assert": (ast.Assert,), "raise": (ast.Raise,),
        "await": (ast.Await,), "global": (ast.Global,),
    }
    for word in forbidden:
        nodes = construct_nodes.get(word)
        found = any(isinstance(n, nodes) for n in ast.walk(tree)) if nodes else any(
            isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == word for n in ast.walk(tree)
        )
        if found:
            problems.append("This level asks you not to use " + word + ".")
    for word in required:
        if not uses(source, word):
            problems.append("This level requires you to use " + word + ".")
    minimum = int(cfg(level, "comments", 0) or 0)
    comments = sum(1 for line in str(source).splitlines() if line.lstrip().startswith("#"))
    if comments < minimum:
        problems.append("Add at least " + str(minimum) + " comment line(s).")
    maximum = cfg(level, "max_lines")
    if maximum is not None and code_lines(source) > int(maximum):
        problems.append("Use no more than " + str(maximum) + " lines of code.")
    return problems

def stars_for(source, level, passed):
    if not passed:
        return 0
    lines = code_lines(source)
    try:
        par = max(1, int(cfg(level, "par", 9999)))
    except (TypeError, ValueError):
        par = 9999
    if cfg(level, "solution_viewed"):
        return 1
    if lines <= par:
        return 3
    if lines <= par * 1.5:
        return 2
    return 1

def friendly_error(error):
    if not error:
        return ""
    kind = error.get("type", "Error")
    msg = error.get("message", "Something went wrong")
    return kind + ": " + msg

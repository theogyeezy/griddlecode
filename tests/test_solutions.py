import ast
import importlib.util
import json
import pathlib

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent / "problems"
PROBLEM_DIRS = sorted(p for p in ROOT.iterdir() if (p / "meta.json").exists()) if ROOT.exists() else []


def _load(path: pathlib.Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_discovers_at_least_one_problem():
    assert PROBLEM_DIRS


@pytest.mark.parametrize("pdir", PROBLEM_DIRS, ids=lambda p: p.name)
def test_reference_solution(pdir):
    meta = json.loads((pdir / "meta.json").read_text())
    cases = json.loads((pdir / "cases.json").read_text())
    mod = _load(pdir / "solution.py", "sol_" + pdir.name.replace("-", "_"))
    fn = getattr(mod, meta["functionName"]["python"])
    checker = None
    if meta["compare"]["type"] == "checker":
        checker = _load(pdir / "checker.py", "chk_" + pdir.name.replace("-", "_")).check
    for case in cases["examples"] + cases["hidden"]:
        args = json.loads(json.dumps(case["args"]))
        got = fn(*args)
        if checker:
            ok, reason = checker(case["args"], got)
            assert ok, reason
        else:
            assert got == case["expected"], f"args={case['args']}"


@pytest.mark.parametrize("pdir", PROBLEM_DIRS, ids=lambda p: p.name)
def test_starter_parses(pdir):
    ast.parse((pdir / "starter.py").read_text())

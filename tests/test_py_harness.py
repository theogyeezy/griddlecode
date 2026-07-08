import json
import pathlib

HARNESS_PATH = pathlib.Path(__file__).resolve().parent.parent / "src" / "judge" / "harness.py"
ns: dict = {}
exec(compile(HARNESS_PATH.read_text(), str(HARNESS_PATH), "exec"), ns)
run = ns["__run"]


def test_runs_cases_and_captures_stdout():
    code = "def add(a, b):\n    print('mixing')\n    return a + b"
    out = json.loads(run(code, "add", json.dumps([{"args": [2, 3]}])))
    assert out["runs"][0]["got"] == 5
    assert out["runs"][0]["stdout"] == "mixing"
    assert out["runs"][0]["ms"] >= 0


def test_fatal_when_function_missing():
    out = json.loads(run("x = 1", "cook", "[]"))
    assert "cook" in out["fatal"]


def test_fatal_on_syntax_error():
    out = json.loads(run("def broken(:", "broken", "[]"))
    assert "fatal" in out


def test_error_recorded_per_case():
    code = "def boom(a):\n    raise ValueError('burnt')"
    out = json.loads(run(code, "boom", json.dumps([{"args": [1]}])))
    assert "burnt" in out["runs"][0]["error"]


def test_unserializable_return_becomes_repr():
    code = "def weird(a):\n    return {1, 2}"
    out = json.loads(run(code, "weird", json.dumps([{"args": [0]}])))
    assert isinstance(out["runs"][0]["got"], str)

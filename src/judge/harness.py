import io
import json
import sys
import time
import traceback


def __run(user_code, function_name, cases_json):
    ns = {}
    try:
        exec(compile(user_code, "<solution>", "exec"), ns)
    except Exception:
        return json.dumps({"fatal": traceback.format_exc(limit=3)})
    fn = ns.get(function_name)
    if not callable(fn):
        return json.dumps({"fatal": f"Define a function named {function_name}."})
    runs = []
    for case in json.loads(cases_json):
        buf = io.StringIO()
        old = sys.stdout
        sys.stdout = buf
        t0 = time.perf_counter()
        try:
            got = fn(*case["args"])
            ms = (time.perf_counter() - t0) * 1000
            runs.append({"got": got, "stdout": buf.getvalue().rstrip("\n"), "ms": ms})
        except Exception:
            ms = (time.perf_counter() - t0) * 1000
            runs.append(
                {
                    "stdout": buf.getvalue().rstrip("\n"),
                    "ms": ms,
                    "error": traceback.format_exc(limit=3),
                }
            )
        finally:
            sys.stdout = old
    try:
        return json.dumps({"runs": runs})
    except TypeError:
        for r in runs:
            if "got" in r:
                try:
                    json.dumps(r["got"])
                except TypeError:
                    r["got"] = repr(r["got"])
        return json.dumps({"runs": runs})

"""Use per-tensor reads on Windows without changing the synthesis or pickup identity."""
from functools import partial
from inspect import signature
from pathlib import Path
from runpy import run_path


if __name__ == "__main__":
    from transformers import modeling_utils

    # The normal writable mapping reserves commit for the entire checkpoint.
    reader = modeling_utils.safe_open
    if "backend" in signature(reader).parameters:
        modeling_utils.safe_open = partial(reader, backend="pread")
    run_path(str(Path(__file__).with_name("speech.py")), run_name="__main__")

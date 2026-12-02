"""Offline MiniMax HTTP fixture for the real voice CLI and Python producer."""
import io
import json
import os
import subprocess
import sys
import urllib.request


def fixture(request, **kwargs):
    global timing
    url = request.full_url if isinstance(request, urllib.request.Request) else request
    if url == 'https://fixture.invalid/timing':
        return io.BytesIO(json.dumps(timing).encode())
    if url != 'https://fixture.invalid/v1/t2a_v2':
        raise AssertionError(f'Unexpected test URL {url}')
    payload = json.loads(request.data)
    text = payload['text']
    with open(os.environ['FIXTURE_CALLS'], 'a') as log:
        print(len(text), file=log)
    duration = len(text) * 0.06
    source = f'sine=frequency=330:duration={duration}'
    if os.environ.get('FIXTURE_MUTED_SECOND'):
        source += f",volume=0:enable='gte(t,{duration / 2 - 0.05})'"
    flac = subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', source, '-f', 'flac', '-'])
    timing = [{'text_begin': 0, 'time_begin': 0, 'timestamped_words': [
        {'word': ch, 'word_begin': i, 'word_end': i+1, 'time_begin': i*60, 'time_end': (i+1)*60}
        for i, ch in enumerate(text)]}]
    return io.BytesIO(json.dumps({'data': {'audio': flac.hex(), 'subtitle_file': 'https://fixture.invalid/timing'}}).encode())


urllib.request.urlopen = fixture
if os.environ.get('FIXTURE_MISSING_FX'):
    sys.modules['pyloudnorm'] = None

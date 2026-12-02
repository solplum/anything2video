"""Drain FFmpeg's ebur128 filter and read its exported double-valued meters."""
import ctypes as C
from ctypes.util import find_library
import json
import os
from pathlib import Path
import shutil
import sys


def library(name):
    # Homebrew keeps libav* beside the selected ffmpeg, outside dyld's search path.
    prefix = Path(shutil.which('ffmpeg')).resolve().parent.parent
    for ext in ('dylib', 'so'):
        candidate = prefix / 'lib' / f'lib{name}.{ext}'
        if candidate.is_file():
            return C.CDLL(str(candidate))
    location = find_library(name)
    if not location:
        raise RuntimeError(f'Cannot locate FFmpeg shared library lib{name}')
    return C.CDLL(location)


def function(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.restype = result
    fn.argtypes = args
    return fn


def measure(filename):
    filt, util = library('avfilter'), library('avutil')
    ptr, string, integer = C.c_void_p, C.c_char_p, C.c_int
    graph = ptr(function(filt, 'avfilter_graph_alloc', ptr)())
    frame = ptr(function(util, 'av_frame_alloc', ptr)())
    def check(code):
        if code < 0:
            buf = C.create_string_buffer(256)
            function(util, 'av_strerror', integer, integer, string, C.c_size_t)(code, buf, len(buf))
            raise RuntimeError(buf.value.decode())
    def node(name, options):
        kind = function(filt, 'avfilter_get_by_name', ptr, string)(name)
        ctx = function(filt, 'avfilter_graph_alloc_filter', ptr, ptr, ptr, string)(graph, kind, name)
        if not ctx:
            raise RuntimeError(f'Cannot allocate {name!r}')
        for key, value in options.items():
            check(function(util, 'av_opt_set', integer, ptr, string, string, integer)(ctx, key, value, 1))
        check(function(filt, 'avfilter_init_str', integer, ptr, string)(ctx, None))
        return ctx
    try:
        source = node(b'amovie', {b'filename': os.fsencode(filename)})
        meter = node(b'ebur128', {b'peak': b'true', b'framelog': b'quiet'})
        sink = node(b'abuffersink', {})
        link = function(filt, 'avfilter_link', integer, ptr, C.c_uint, ptr, C.c_uint)
        check(link(source, 0, meter, 0))
        check(link(meter, 0, sink, 0))
        check(function(filt, 'avfilter_graph_config', integer, ptr, ptr)(graph, None))
        pull = function(filt, 'av_buffersink_get_frame', integer, ptr, ptr)
        unref = function(util, 'av_frame_unref', None, ptr)
        frames = 0
        while True:
            code = pull(sink, frame)
            if code == -541478725:  # AVERROR_EOF
                break
            check(code)
            frames += 1
            unref(frame)
        if not frames:
            raise ValueError('Selected AAC stream has no decoded frames')
        result = {}
        for key in ('integrated', 'true_peak'):
            value = C.c_double()
            check(function(util, 'av_opt_get_double', integer, ptr, string, integer, C.POINTER(C.c_double))(
                meter, key.encode(), 1, C.byref(value)))
            if key == 'true_peak':
                # The exported option is dBTP. Convert before JSON encoding (-inf is silence).
                result['true_peak_linear'] = 10 ** (value.value / 20)
            else:
                result[key] = value.value
        return result
    finally:
        function(util, 'av_frame_free', None, C.POINTER(ptr))(C.byref(frame))
        function(filt, 'avfilter_graph_free', None, C.POINTER(ptr))(C.byref(graph))


if __name__ == '__main__':
    print(json.dumps(measure(sys.argv[1]), allow_nan=False))

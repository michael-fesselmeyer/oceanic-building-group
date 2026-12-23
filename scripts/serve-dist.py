"""Serve the built site for the browser tests: python3 scripts/serve-dist.py <port>

The same as `python3 -m http.server`, with a longer queue of waiting connections. The standard
queue holds five, and a page full of photographs opened by several tests at once overflows it:
connections are dropped and photographs fail to load at random.
"""

import functools
import http.server
import sys


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory="dist/client")
Server(("127.0.0.1", int(sys.argv[1])), handler).serve_forever()

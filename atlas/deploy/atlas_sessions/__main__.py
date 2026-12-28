import argparse
import os
import sys
import time

from atlas_pusher.pusher import Stopped, stop_on_signals

from .collector import Collector, ConfigError, Tally, failed, load_config, lock, log_line


def main(argv=None):
    ap = argparse.ArgumentParser(
        prog="atlas_sessions",
        description="Report the sessions of this Mac's accounts, their weekly usage, the heavy-jobs slots and what each "
                    "task has used to the atlas server, until SIGTERM (deploy/README.md, Collector).")
    ap.add_argument("--config", required=True, help="a JSON file that only its owner can read")
    ap.add_argument("--once", action="store_true",
                    help="read everything once, print the report that would be sent, and send nothing")
    args = ap.parse_args(argv)
    os.dup2(os.open(os.devnull, os.O_RDONLY), 0)  # the commands inherit it: none can wait for an answer
    try:
        with stop_on_signals():
            collector = Collector(load_config(args.config), tally=lambda: Tally(args.config))
            if args.once:
                collector.read_all()
                print(collector.text(collector.report()))
                return 0
            with lock(collector.config.state):
                log_line(f"started: {len(collector.accounts)} accounts")
                try:
                    while True:
                        time.sleep(collector.step())
                finally:
                    collector.close()
    except ConfigError as e:
        log_line(str(e))
        return 1
    except Stopped as e:
        log_line(f"stopped by {e}")
        return 128 + e.signum if args.once else 0
    except Exception as e:
        log_line(failed(e))
        return 1


if __name__ == "__main__":
    sys.exit(main())

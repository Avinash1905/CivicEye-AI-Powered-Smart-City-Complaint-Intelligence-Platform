"""CLI health-check probe for CI/CD and container readiness verification."""

import sys
import urllib.request


def main() -> int:
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/health"
    try:
        with urllib.request.urlopen(url, timeout=5) as resp:
            print(f"Health check {url}: HTTP {resp.status}")
            return 0 if resp.status == 200 else 1
    except Exception as exc:
        print(f"Health check failed for {url}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

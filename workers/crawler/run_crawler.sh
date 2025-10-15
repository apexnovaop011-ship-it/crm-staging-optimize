#!/usr/bin/env bash
set -euo pipefail
python -m playwright install --with-deps chromium
python workers/crawler/main_crawler.py --headless

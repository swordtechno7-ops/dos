#!/bin/sh
# Runs the whole suite in four processes. Starts are staggered: see snapshot() in tests/harness.luau.
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d)
pids=""
for shard in 1 2 3 4; do
	"${LUNE:-lune}" run tests/run "$shard/4" >"$out/$shard" 2>&1 &
	pids="$pids $!"
	sleep 0.6
done
status=0
for pid in $pids; do
	wait "$pid" || status=1
done
grep -h "ok  \|FAIL\|^        " "$out"/*
grep -h "passed" "$out"/*
rm -r "$out"
exit $status

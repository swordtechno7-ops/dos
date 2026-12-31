#!/bin/sh
# Runs the whole suite in five processes (about 15 seconds).
# Lune occasionally spins forever while reading files next to other Lune processes, so starts are staggered
# and a shard that exceeds its time limit is started again. Failed tests are never retried.
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d)
shard() {
	for attempt in 1 2 3; do
		timeout 40 "${LUNE:-lune}" run tests/run "$1/5" >"$out/$1" 2>&1
		code=$?
		[ $code -ne 124 ] && return $code
	done
	echo "  FAIL  shard $1 timed out three times" >>"$out/$1"
	return 1
}
pids=""
for index in 1 2 3 4 5; do
	shard $index &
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

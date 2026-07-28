#!/usr/bin/env bash
# Wait for a TCP service to be available
HOST=$1
PORT=$2
RETRIES=${3:-30}
COUNT=0
while ! nc -z $HOST $PORT; do
  COUNT=$((COUNT+1))
  if [ $COUNT -ge $RETRIES ]; then
    echo "Service $HOST:$PORT not available after $RETRIES retries"
    exit 1
  fi
  sleep 2
done
exit 0

#!/bin/bash
cd ~/Desktop/stage/projet/ericsson-radio-stock
nohup ./start-tunnel.sh > /tmp/tunnel-output.log 2>&1 &
disown
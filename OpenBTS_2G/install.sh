#!/usr/bin/bash

source ~/scripts/common.sh

function openbts_uhd_soft_install() {
        # Check architecture
    ARCH=$(uname -m)
    if [[ "$ARCH" != "x86_64" ]]; then
        criticalecho-noexit "[-] Unsupported architecture: $ARCH"
        exit 0
    fi
        goodecho "[+] Feching OpenBTS"
        [ -d /stackstation/ ] || mkdir -p /stackstation/
        cd /stackstation/
        goodecho "[+] Cloning OpenBTS"
        # We could also make the user clone the repo locally and copy it using the Dockerfile
        installfromnet "git clone https://github.com/PentHertz/OpenBTS.git"
        cd OpenBTS
        ./preinstall.sh
        ./autogen.sh
        ./configure --with-uhd
        make -j$(nproc)
        make install
        ldconfig
        ln -s Transceiver52M/transceiver .
}

openbts_uhd_soft_install

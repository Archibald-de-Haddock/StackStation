#!/usr/bin/bash

source ~/scripts/common.sh

function openbts_umts_soft_install() {
    local ARCH=$(uname -m)

    case "$ARCH" in
        x86_64|amd64)
            openbts_umts_soft_install_call
            ;;
        i?86)
            openbts_umts_soft_install_call
            ;;
        *)
            criticalecho-noexit "[-] Unsupported architecture: $ARCH. OpenBTS UMTS installation is not supported on this architecture."
            ;;
    esac
}

function openbts_umts_soft_install_call() {
	goodecho "[+] Installing srsRAN_4G dependencies"
        apt-get update
        install_dependencies "sqlite3"
        goodecho "[+] Feching OpenBTS UMTS from penthertz"
        [ -d /stackstation/ ] || mkdir -p /stackstation/
        cd /stackstation/
        goodecho "[+] Cloning OpenBTS UMTS"
        installfromnet "git clone https://github.com/PentHertz/OpenBTS-UMTS.git"
        cd OpenBTS-UMTS
        git submodule init
        git submodule update
        ./install_dependences.sh
        ./autogen.sh
        ./configure
        make
        sudo make install
        sudo mkdir /var/log/OpenBTS-UMTS
        #mv OpenBTS OpenBTS-UMTS
        sudo sqlite3 /etc/OpenBTS-UMTS/OpenBTS-UMTS.db ".read /etc/OpenBTS-UMTS/OpenBTS-UMTS.example.sql"

        #cd /stackstation/OpenBTS-UMTS/TransceiverRAD1/ && ./clkit_61_44mhz.sh
}

openbts_umts_soft_install

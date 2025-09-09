#!/usr/bin/bash

# source utils from the container
source ~/scripts/common.sh

function srsran4G_5GNSA_soft_install() {
	set +e
	set +o pipefail
	goodecho "[+] Installing srsRAN_4G dependencies"
	install_dependencies "build-essential cmake libfftw3-dev libmbedtls-dev libboost-program-options-dev libconfig++-dev libsctp-dev"
	goodecho "[+] Feching srsRAN_4G"
	[ -d /stackstation/ ] || mkdir -p /stackstation/
	cd /stackstation
	goodecho "[+] Cloning and installing srsRAN 4G"
	installfromnet "git clone https://github.com/srsran/srsRAN_4G.git"
	cd srsRAN_4G
	mkdir build
	cd build
	cmake ../
	make -j$(nproc)
	make install
	set -e
	set -o pipefail
}

srsran4G_5GNSA_soft_install

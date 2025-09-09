FROM penthertz/rfswift:sdrsa_devices

LABEL "org.container.project"="stackstation_openbts_2G"
LABEL "org.container.author"="Killian Chateau"

ENV DEBIAN_FRONTEND=noninteractive

# Install OpenBTS with our custom script
COPY ./install.sh /scripts/install_openbts_2G.sh
RUN chmod +x /scripts/install_openbts_2G.sh

# INSTALL missing dependencies (not in preinstall.sh)
# RUN apt update
# RUN apt-get install -y autoconf libtool build-essential libuhd-dev uhd-host libzmq3-dev libosip2-dev libortp-dev libusb-1.0-0-dev asn1c libtool-bin libsqlite3-dev libreadline-dev libboost-system-dev libboost-all-dev psmisc

# Enable universe and update
RUN apt-get update && apt-get install -y software-properties-common && add-apt-repository universe && apt-get update

# Install common deps
RUN apt-get install -y autoconf libtool build-essential libuhd-dev uhd-host libzmq3-dev libusb-1.0-0-dev libsqlite3-dev libreadline-dev libboost-system-dev libboost-all-dev

# Try install extra packages (allow failure)
RUN apt-get install -y libosip2-dev libortp-dev asn1c libtool-bin psmisc || true

#RUN bash -c "/scripts/install_openbts_2G.sh"
RUN /scripts/install_openbts_2G.sh


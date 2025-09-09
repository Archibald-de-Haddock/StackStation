#FROM penthertz/rfswift:corebuild
FROM penthertz/rfswift:sdrsa_devices

LABEL "org.container.project"="stackstation_openbts_3G"
LABEL "org.container.author"="Killian Chateau"

ENV DEBIAN_FRONTEND=noninteractive

# Install OpenBTS-UMTS with our custom script
COPY ./install.sh /scripts/install_openbts_3G.sh
RUN chmod +x /scripts/install_openbts_3G.sh

# INSTALL missing dependencies (not in preinstall.sh)
RUN apt update
RUN apt install -y libboost-system-dev libboost-all-dev psmisc

#RUN bash -c "/scripts/install_openbts_3G.sh"
RUN /scripts/install_openbts_3G.sh

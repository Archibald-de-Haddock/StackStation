FROM penthertz/rfswift:sdrsa_devices

LABEL "org.container.project"="stackstation_srsran-4G-5G_nsa"
LABEL "org.container.author"="Killian Chateau"

ENV DEBIAN_FRONTEND=noninteractive

# Install srsran-4G-5G_nsa with our custom script
COPY ./install.sh /scripts/install_srsran-4G-5G_nsa.sh

# Install default config files
RUN mkdir -p /usr/local/share/srsran
COPY ./config/ /usr/local/share/srsran/

# INSTALL missing dependencies (not in preinstall.sh):
RUN apt update && apt install -y libboost-system-dev libboost-all-dev libuhd-dev uhd-host
RUN /usr/lib/uhd/utils/uhd_images_downloader.py
# Source utils functions used in our custom install script
RUN chmod +x /scripts/install_srsran-4G-5G_nsa.sh
RUN /scripts/install_srsran-4G-5G_nsa.sh && /stackstation/srsRAN_4G/build/srsran_install_configs.sh user

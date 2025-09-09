import path from 'path';

// To mimic __dirname in ES modules:
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const OPENBTS_2G = "stackstation_openbts_2G_container";
export const OPENBTS_3G = "stackstation_openbts_3G_container";
export const SRSRAN_4G = "stackstation_srsran_4G_container";
export const SRSRAN_5G = "stackstation_srsran_5G_gnb_container";
export const OPEN5GS = "stackstation_open5gs_5gc_container";
export const ENB_CONF_PATH = "/root/.config/srsran/enb.conf";

export const PROJECT_ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
// points to stackstation directory

export const GNB_CONF_PATH = path.join(PROJECT_ROOT, "srsRAN-5G_SA/srsRAN_Project/configs/gnb_rf_b200_tdd_n78_20mhz.yml");
export const SRSRAN_5G_DOCKER_COMPOSE_PATH = path.join(PROJECT_ROOT, "srsRAN-5G_SA/srsRAN_Project/docker/docker-compose.yml");
export const OPENBTS_3G_LOGS = path.join(PROJECT_ROOT, "docker-web-gui/backend/utilities/stackstation_openbts_3G_container.log");
export const OPEN5GS_LOGS = path.join(PROJECT_ROOT, "srsRAN-5G_SA/open5gs.log");

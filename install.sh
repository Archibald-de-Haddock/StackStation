#!/bin/bash

# Color codes
GREEN='\e[32m'
RED='\e[31m'
YELLOW='\e[33m'
NC='\e[0m' # No Color

# Track started containers for cleanup
started_containers=()

# Copy custom docker-compose to srsRAN submodule (instead of having to fork the repo for one file)
cp ./srsRAN-5G_SA/config/docker-compose.yml ./srsRAN-5G_SA/srsRAN_Project/docker/docker-compose.yml

# Check if Docker image exists
function image_exists() {
  local image_name="$1"
  docker image inspect "$image_name" >/dev/null 2>&1
}

# Build and run image as container
function build_image_and_run() {
  local image="$1"
  local context="$2"
  local label="$3"
  local container_name="stackstation_${label// /_}_container"

  if image_exists "$image"; then
    echo -e "${YELLOW}⚠️  Docker image '$image' already exists.${NC}"
    read -p "Do you want to rebuild $label? (y/n): " rebuild
    if [[ "$rebuild" =~ ^[Yy]$ ]]; then
      echo "Rebuilding $label..."
      if [[ "$label" == "srsran_5G_gnb" ]]; then
        docker compose -f ./srsRAN-5G_SA/srsRAN_Project/docker/docker-compose.yml up --build -d || return 1
      else
        docker build -t "$image" "$context" || return 1
      fi
    else
      echo -e "${YELLOW}⏭️  Skipping build for $label.${NC}"
      #return 2
    fi
  else
    echo "Building $label..."
    if [[ "$label" == "srsran_5G_gnb" ]]; then
      docker compose -f ./srsRAN-5G_SA/srsRAN_Project/docker/docker-compose.yml up -d || return 1
    else
      docker build -t "$image" "$context" || return 1
    fi
  fi

  echo -e "${GREEN}✅ Build complete.${NC}"

  echo -e "Launching $label..."
  if [[ "$label" == "srsran_5G_gnb" ]]; then
    echo -e "${GREEN}🚀 srsRAN 5G is running via docker-compose.${NC}"
  else
    rfswift run -i "$image" -n "$container_name" --network=host -s /dev/net/tun:/dev/net/tun -a NET_ADMIN >/dev/null 2>&1 &
    #docker create --name "$container_name" --network host --device /dev/net/tun:/dev/net/tun --cap-add NET_ADMIN "$image"
  fi

  if [ $? -eq 0 ]; then
    echo -e "${GREEN}🚀 Container '$container_name' is alive!${NC}"
    started_containers+=("$label")
    sleep 3
    docker stop $container_name
    return 0
  else
    echo -e "${RED}❌ Failed to start container for $label.${NC}"
    return 1
  fi
}

# Cleanup
#if [ ${#started_containers[@]} -gt 0 ]; then
#  echo -e "${YELLOW}🛑 Stopping started containers for a clean build...${NC}"
#  for label in "${started_containers[@]}"; do
#    if [[ "$label" == "srsran_5G_gnb" ]]; then
#      docker compose -f ./srsRAN-5G_SA/srsRAN_Project/docker/docker-compose.yml stop >/dev/null 2>&1
#      echo -e "${GREEN}✅ srsRAN 5G (compose stack) stopped.${NC}"
#    else
#      local cname="stackstation_${label// /_}_container"
#      docker stop "$cname" >/dev/null 2>&1
#      echo -e "${GREEN}✅ Container $cname stopped and removed.${NC}"
#    fi
#  done
#fi

# Installation functions
function install_openbts_2G() {
  build_image_and_run "penthertz/rfswift:stackstation_openbts_2G_image" "OpenBTS_2G" "openbts_2G"
}

function install_openbts_3G() {
  build_image_and_run "penthertz/rfswift:stackstation_openbts_3G_image" "OpenBTS_3G" "openbts_3G"
}

function install_srsran_4G() {
  build_image_and_run "penthertz/rfswift:stackstation_srsran_4G_image" "srsRAN-4G-5G_NSA" "srsran_4G"
}

function install_srsran_5G() {
  build_image_and_run "srsran/gnb" "srsRAN-5G_SA" "srsran_5G_gnb"
}

TUN_PATH="/dev/net/tun"

# Ensure /dev/net directory exists
if [ ! -d "/dev/net" ]; then
  echo "/dev/net does not exist, creating it..."
  sudo mkdir -p /dev/net
fi

# Function to create tun device
create_tun_device() {
  echo "Creating TUN device at $TUN_PATH ..."
  sudo mknod $TUN_PATH c 10 200
  sudo chmod 0666 $TUN_PATH
  echo "TUN device created successfully."
}

# Check if tun device exists
if [ -e "$TUN_PATH" ]; then
  echo "TUN device already exists at $TUN_PATH."
  read -p "Do you want to overwrite it? (y/n): " answer
  case "$answer" in
    [Yy]* )
      sudo rm -f $TUN_PATH
      create_tun_device
      ;;
    * )
      echo "Leaving existing TUN device intact."
      ;;
  esac
else
  create_tun_device
fi

# Check for rfswift alias
rfswift_path=$(which rfswift)
if [ -z "$rfswift_path" ]; then
  echo -e "${RED}❌ RFSWIFT not found${NC}"
  echo -e "${RED}Please install RFSWIFT and make sure 'rfswift' is available in PATH${NC}"
  exit 1
else
  echo -e "${GREEN}✅ RFSWIFT found at $rfswift_path${NC}"
fi

# Installation menu
declare -A options=(
  ["OpenBTS 2G"]="install_openbts_2G"
  ["OpenBTS 3G"]="install_openbts_3G"
  ["srsRAN 4G"]="install_srsran_4G"
  ["srsRAN 5G"]="install_srsran_5G"
)


# Prompt user
for name in "${!options[@]}"; do
  read -p "Do you want to install ${name}? (y/n): " yn
  if [[ "$yn" =~ ^[Yy]$ ]]; then
    ${options[$name]}
    result=$?
    if [ $result -eq 0 ]; then
      echo -e "${GREEN}✅ $name installed.${NC}"
    elif [ $result -eq 2 ]; then
      echo -e "${YELLOW}⏭️  $name build skipped by user.${NC}"
    else
      echo -e "${RED}❌ $name installation or container run failed.${NC}"
    fi
  else
    echo -e "${YELLOW}⏭️  Skipping $name.${NC}"
  fi
done

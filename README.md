# 🧾 Stackstation

> Stackstation aims to provide a unified GUI interface to seamlessly manipulate different Software-Defined Telecom such as OpenBTS and SRSRan. GUI based on https://github.com/rakibtg/docker-web-gui.

---

## 📦 Table of Contents

- [Introduction](#-introduction)
- [Features](#-features)
- [Installation](#-installation)
- [Usage](#-usage)
- [Configuration](#-configuration)
- [Contributing](#-contributing)
- [FAQ](#-faq)

---

## 🧩 Introduction

Stackstation aims to provide a unified GUI interface to seamlessly manipulate different Software-Defined Telecom such as OpenBTS and SRSRan.


---

## 🚀 Features

- ✅ OpenBTS
- ✅ OpenBTS-UMTS
- ✅ SRSRan-4G-5G-NA
- ✅ SRSRan-5G-SA

---

## 🛠️ Installation

You are required to have RF-SWIFT installed on your machine:
please see https://rfswift.io/docs/quick-start/

Install the uhd driver set for your host:

On UBUNTU
```bash
sudo apt-get install uhd-host
```

On Arch based distributions
```bash
sudo pacman -S libuhd
sudo pacman -S libuhd-utils
```


```bash
git clone --recursive https://git.tu-berlin.de/kchateau/stackstation.git
cd stackstation
# or if you forgot the --recursive flag
cd stackstation
git submodule update --init --recursive

./install.sh

```

---

## 📚 Usage

### First Use:

```
# plug in your uhd device
sudo uhd_images_downloader

# Your user must be able to run docker without sudo
sudo usermod -aG docker $USER
```

### Offline Use:
```
cd docker-web-gui
node app.js
```

### Local Network Use:
#### For server:
```
LISTEN_IP=<your_ip_on_your_interface> node app.js
```

#### For client:
```
- Select your container
- Change his IP to the remote backend server's IP
```

![Network usage diagram](images/network_diagram.png)

---

## ⚙️ Configuration
If you need to change the backend, go to "docker-web
```env

```

## Creating your own images
By default, the base station source codes for OpenBTS and srsRAN are pulled from a remote github repository.
If you want to use a custom version of one of these:
- Go to the corresponding folder (e.g OpenBTS_2G)
- Copy your fork of the repo here
- Edit the Dockerfile:
    - Add: COPY your_repo_name /stackstation/
- Edit install.sh
    - comment the "installfromnet" line that clones the repo
- Go back to the root directory (stackstation)
- Run install.sh and rebuild the image of the project you want to modify

## Changing source code
If you want to modify the Web Interface, you can do so by changing the code in the docker-web-gui folder.
In the client directory, don't forget to use the "make" command if you made any change to the frontend.

---

## 🤝 Contributing

1. Fork the repository
2. Create your branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -am 'Add new feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

---

## ❓ FAQ

**Q: Does this project work on Windows?**  
A: I don't know

**Q: Does this project work on MacOS?**  
A: I don't know


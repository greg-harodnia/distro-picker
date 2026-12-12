---
title: How to Set Up Kubuntu After a Fresh Install
date: 2026-12-03
description: What to do after installing Kubuntu — updates, Flatpak, NVIDIA drivers, HDR, KDE theming and panels, zswap and keyboard layouts.
---

A fresh Kubuntu install is usable right away, but a handful of settings are worth changing before you start living with it. Here they are, roughly in the order you will need them.

## Update the system

Skip this if you already updated during the installation. Otherwise open **Discover** and install the updates it lists, or run:

```bash
sudo apt update && sudo apt full-upgrade
```

## Enable the Flatpak backend in Discover

Discover offers no Flatpak apps until you turn the backend on. Open **Discover → Settings**, enable **Flatpak**, and turn on the **Flathub** repository on the same page. The backend on its own only lets you add repositories by hand; Flathub is what actually fills Discover with applications.

Flatpak apps are sandboxed, but the permissions each one gets — file system paths, devices, network — are not shown in Discover. [Flatseal](https://flathub.org/apps/com.github.tchx84.Flatseal) is a small GUI for reviewing and overriding them:

```bash
flatpak install flathub com.github.tchx84.Flatseal
```

## Install the NVIDIA driver

If your machine has an NVIDIA GPU, it is most likely running the open-source Nouveau driver, which is slow for games and 3D work. Open **System Settings → Driver Manager**, pick the recommended proprietary driver, apply, and reboot. AMD and Intel GPUs need nothing: their drivers ship with the kernel and Mesa.

## Reset the theme

I find the stock Kubuntu theme slightly broken (the bottom panel is too tall, for one thing). To get plain KDE Plasma back, open **System Settings → Global Theme**, choose **Breeze**, and make sure both **Appearance settings** and **Desktop and window layout** are checked.

After that, the application launcher shows the stock KDE icon. To put the Kubuntu logo back, right-click the launcher, choose **Configure Application Launcher**, click the icon button, then **Choose**, and pick the Kubuntu icon from the **Other** category.

## Enable panel translucency and disable floating (optional)

Both switches sit in the panel configuration: right-click the panel and choose **Show Panel Configuration**.

- **Opacity** — **Translucent** keeps the panel see-through at all times; **Adaptive** turns it opaque whenever a window touches it, which stays readable on busy screens.
- **Floating** — Plasma 6 floats the panel by default, leaving a gap all around it. Set **Floating** to **Disabled** if you want the bar flush with the screen edge; the height slider next to it sets how thick it is.

## Enable zswap

zswap compresses pages on their way to the swap file, so a system under memory pressure writes to disk less often and stays responsive. Ubuntu's kernel includes zswap but does not enable it by default.

It is a cache in front of swap, so there has to be swap behind it. Check that first:

```bash
swapon --show
```

A default Kubuntu install creates a swap file (`/swap.img`); if the output is empty, create one before going further. Then check whether zswap is already running:

```bash
cat /sys/module/zswap/parameters/enabled
```

`N` means disabled. To turn it on permanently, open `/etc/default/grub` with `sudo nano /etc/default/grub` and add the parameters to `GRUB_CMDLINE_LINUX_DEFAULT` (before the closing quotes):

```
GRUB_CMDLINE_LINUX_DEFAULT="quiet splash zswap.enabled=1 zswap.compressor=zstd"
```

Then apply the change and reboot:

```bash
sudo update-grub
```

`zstd` gives the best compression ratio, which is what you want with 2–8 GB of RAM or a slow disk. On a desktop with more than 8 GB, `lz4` is the better trade: it decompresses at memory speed, so returning to a swapped-out app feels instant.

## Enable natural scrolling

On a laptop, open **System Settings → Mouse & Touchpad** (older versions: **Input Devices → Touchpad**) and enable **Invert scroll direction** if you prefer touch-style scrolling.

## Enable HDR if your display supports it

When the monitor advertises HDR support, **System Settings → Display & Monitor → High Dynamic Range** offers an **Enable HDR** checkbox for that screen. Tick it and apply. The checkbox simply is not there for displays that do not report HDR support, so there is nothing to do on a regular SDR monitor.

SDR windows tend to look dim once HDR is on: turn up **Brightness** on the same page (or with the brightness keys). With HDR enabled that slider only affects non-HDR content, so the HDR material keeps its full peak brightness. Games are a separate matter — they need gamescope and `DXVK_HDR=1`, because applications running through Xwayland are limited to sRGB.

## Add keyboard layouts and change the switch shortcut

With more than one layout, open **System Settings → Keyboard → Layouts**, check **Configure layouts**, and **Add** each layout you need. The first entry in the list is the default, and the arrows beside the list change the order.

The switching shortcut lives at the bottom of the same page — Plasma 6 keeps it behind **Configure Switching**, earlier releases show it directly. Set something you are used to, or keep the default **Meta+Alt+K**.

# O'talk Desktop for Linux

## Table of Contents

- [Install](#install)
- [User Guide](#user-guide)
- [License](#license)


## Install

If you installed the application via a package manager, it's ready to use in your system. Please follow the [User Guide](#user-guide) for further information.

Otherwise, first locate the extracted directory in your desired directory (e.g. `/opt/otalk-desktop`) and follow the steps below. (This directory also contains this README here.)

### Desktop launcher

Execute the script file to create a `com.okrbest.otalk.Desktop.desktop` file.

```
/opt/otalk-desktop/create_desktop_file.sh
```

Then move it to the appropriate directory of your desktop environment. For example, on Ubuntu it's `~/.local/share/applications/` for the current user.

```
mv com.okrbest.otalk.Desktop.desktop ~/.local/share/applications/
```

### Terminal command

Set a `PATH` environment variable to enable launching from the terminal. For example, you can append the following line into `~/.bashrc`.

```sh
# assuming that /opt/otalk-desktop/com.okrbest.otalk.Desktop is the executable file.
export PATH=$PATH:/opt/otalk-desktop
```

Alternatively, you can also create a symbolic link for the application.

```sh
sudo ln -s /opt/otalk-desktop/com.okrbest.otalk.Desktop /usr/local/bin/otalk-desktop
```

You're now all set! See the [User Guide](#user-guide) below for instructions.


## User Guide

After launching, you need to configure the application to interact with your server.

1. If you don't see the screen for adding a server, select **File** > **Settings…** from the menu bar.
2. Click **Add new server** in the Server Management section.
3. Enter **Name** and a valid **URL**, which begins with either `http://` or `https://`.
4. Click **Add**.

More information is available at <https://okr.best>.


## License

Apache License, Version 2.0. O'talk Desktop is built from the Mattermost Desktop App. See `LICENSE.txt` and `NOTICE.txt` in this directory.

'use strict';

const DEFAULT_BYPASS_LIST = ['localhost', '127.0.0.1', '::1'];
const NO_PROXY_VALUE = '';

let profiles = [];
let activeProfile = null;

function setIcon(enabled) {
    chrome.action.setIcon({
        path: {
            '128': enabled ? 'icons/global_on_128.png' : 'icons/global_off_128.png'
        }
    });
}

function displayCurrentProxyConfiguration() {
    chrome.proxy.settings.get(
        { 'incognito': false },
        function (cfg) {
            const lblCurrentCfg = document.getElementById('lblCurrentConfiguration');
            lblCurrentCfg.innerText = JSON.stringify(cfg, null, 4);

            setIcon(cfg.value !== null && cfg.value !== undefined && cfg.value.mode === 'fixed_servers');
        }
    )
}

displayCurrentProxyConfiguration();

function initializeConfiguration() {
    chrome.storage.local.get(['profiles', 'activeProfile', 'bypassList'], function (cfg) {
        profiles = Array.isArray(cfg.profiles) ? cfg.profiles : [];
        activeProfile = cfg.activeProfile !== null && cfg.activeProfile !== undefined ? cfg.activeProfile : null;

        let bypassList;

        if (Array.isArray(cfg.bypassList) && cfg.bypassList.length > 0) {
            bypassList = cfg.bypassList;
        }
        else {
            bypassList = DEFAULT_BYPASS_LIST;
        }

        document.getElementById('tbBypassList').value = bypassList.join('\n');

        populateProfilesDropdown();
    });
}

function populateProfilesDropdown() {
    const selProfiles = document.getElementById('selProfiles');
    selProfiles.innerHTML = '';

    const noProxy = document.createElement('option');
    noProxy.value = NO_PROXY_VALUE;
    noProxy.innerText = 'No Proxy';
    selProfiles.appendChild(noProxy);

    profiles.forEach(function (profile) {
        const option = document.createElement('option');
        option.value = profile.name;
        option.innerText = profile.name;
        selProfiles.appendChild(option);
    });

    if (activeProfile !== null && profiles.some(function (p) { return p.name === activeProfile; })) {
        selProfiles.value = activeProfile;
        loadProfileIntoForm(activeProfile);
    }
    else {
        selProfiles.value = NO_PROXY_VALUE;
    }
}

function loadProfileIntoForm(name) {
    const profile = profiles.find(function (p) { return p.name === name; });
    if (profile === undefined)
        return;

    document.getElementById('tbProfileName').value = profile.name;
    document.getElementById('selScheme').value = profile.scheme;
    document.getElementById('tbServer').value = profile.server;
    document.getElementById('tbPort').value = profile.port;
}

function clearProfileForm() {
    document.getElementById('tbProfileName').value = '';
    document.getElementById('tbServer').value = '';
    document.getElementById('tbPort').value = '';
}

function getSelectedProfileName() {
    return document.getElementById('selProfiles').value;
}

// Section 1: selecting a profile applies it; "No Proxy" resets to system.
document.getElementById('selProfiles').onchange = function () {
    const name = getSelectedProfileName();

    if (name === NO_PROXY_VALUE) {
        clearProfileForm();
        resetToSystemProxy();
        return;
    }

    loadProfileIntoForm(name);
    const profile = profiles.find(function (p) { return p.name === name; });

    if (profile !== undefined)
        applyProxy(profile);
};

function resetToSystemProxy() {
    activeProfile = null;
    chrome.storage.local.set({ activeProfile: null });

    chrome.proxy.settings.set({ value: { mode: 'system' }, scope: 'regular' }, function () {
        setMessage('Proxy configuration is reset to "system".');
        displayCurrentProxyConfiguration();
    });
}

function getBypassListArray() {
    const bypassList = document.getElementById('tbBypassList').value.trim();
    const bypassListArray = [];

    if (bypassList !== '') {
        let bypassItems = bypassList.split('\n');
        bypassItems.forEach(function (item) {
            const trimmedItem = item.trim();

            if (trimmedItem !== '') {
                bypassListArray.push(trimmedItem);
            }
        });
    }

    return bypassListArray;
}

// Bypass list is shared: persist edits and re-apply to the active profile.
document.getElementById('tbBypassList').onchange = function () {
    chrome.storage.local.set({ bypassList: getBypassListArray() });

    if (activeProfile !== null) {
        const profile = profiles.find(function (p) { return p.name === activeProfile; });

        if (profile !== undefined)
            applyProxy(profile);
    }
};

function readFormProfile() {
    const name = document.getElementById('tbProfileName').value.trim();
    const scheme = document.getElementById('selScheme').value;
    const server = document.getElementById('tbServer').value.trim();
    const port = parseInt(document.getElementById('tbPort').value, 10);

    if (name === '') {
        setMessage('Profile name is required.');
        return null;
    }

    if (server === '') {
        setMessage('Server is required.');
        return null;
    }

    if (isNaN(port) || port < 1 || port > 65535) {
        setMessage('Port must be a number between 1 and 65535.');
        return null;
    }

    return { name: name, scheme: scheme, server: server, port: port };
}

function saveProfiles() {
    return new Promise(function (resolve) {
        chrome.storage.local.set({ profiles: profiles }, resolve);
    });
}

function applyProxy(profile) {
    const proxyCfg = {
        mode: 'fixed_servers',
        rules: {
            singleProxy: {
                scheme: profile.scheme,
                host: profile.server,
                port: profile.port
            },
            bypassList: getBypassListArray()
        }
    };

    chrome.proxy.settings.set(
        { value: proxyCfg, scope: 'regular' },
        function () {
            displayCurrentProxyConfiguration();
        }
    );

    activeProfile = profile.name;
    chrome.storage.local.set({ activeProfile: activeProfile });
}

// Section 2: Save adds a new profile (in "No Proxy" mode) or overwrites
// the profile named in the Profile Name field, then applies it.
const btnSave = document.getElementById('btnSave');

btnSave.onclick = function () {
    const profile = readFormProfile();

    if (profile === null)
        return;

    const existingIndex = profiles.findIndex(function (p) { return p.name === profile.name; });

    if (existingIndex >= 0) {
        profiles[existingIndex] = profile;
    }
    else {
        profiles.push(profile);
    }

    saveProfiles().then(function () {
        populateProfilesDropdown();
        document.getElementById('selProfiles').value = profile.name;
        chrome.storage.local.set({ bypassList: getBypassListArray() });
        applyProxy(profile);
        setMessage('Proxy profile "' + profile.name + '" is saved and applied.');
    });
};

const btnRename = document.getElementById('btnRename');

btnRename.onclick = function () {
    const selected = getSelectedProfileName();

    if (selected === NO_PROXY_VALUE) {
        setMessage('Select a profile to rename.');
        return;
    }

    const newName = document.getElementById('tbProfileName').value.trim();

    if (newName === '') {
        setMessage('Profile name is required.');
        return;
    }

    if (newName === selected)
        return;

    if (profiles.some(function (p) { return p.name === newName; })) {
        setMessage('A profile named "' + newName + '" already exists.');
        return;
    }

    const profile = profiles.find(function (p) { return p.name === selected; });
    if (profile === undefined)
        return;

    profile.name = newName;

    if (activeProfile === selected) {
        activeProfile = newName;
        chrome.storage.local.set({ activeProfile: newName });
    }

    saveProfiles().then(function () {
        populateProfilesDropdown();
        document.getElementById('selProfiles').value = newName;
        setMessage('Profile renamed to "' + newName + '".');
    });
};

const btnDelete = document.getElementById('btnDelete');

btnDelete.onclick = function () {
    const selected = getSelectedProfileName();

    if (selected === NO_PROXY_VALUE) {
        setMessage('Select a profile to delete.');
        return;
    }

    const wasActive = activeProfile === selected;
    profiles = profiles.filter(function (p) { return p.name !== selected; });

    saveProfiles().then(function () {
        // If the deleted profile was active, fall back to "No Proxy".
        if (wasActive) {
            activeProfile = null;
            chrome.storage.local.set({ activeProfile: null });
            resetToSystemProxy();
        }

        populateProfilesDropdown();
        setMessage('Profile "' + selected + '" is deleted.');
    });
};

initializeConfiguration();

function setMessage(msg) {
    const lblMsg = document.getElementById('lblMsg');
    lblMsg.innerText = msg;
    clearMessage();
}

function clearMessage() {
    window.setTimeout(function () {
        const lblMsg = document.getElementById('lblMsg');
        lblMsg.innerText = '';
    }, 2000);
}
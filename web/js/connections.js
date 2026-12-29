export async function openConnections() {
    const dialog = document.createElement('dialog');
    dialog.className = 'glass-effect rounded-2xl w-full max-w-lg m-auto text-white p-6 backdrop:bg-black/70';
    dialog.innerHTML = `
        <form class="space-y-4" autocomplete="off">
            <div class="flex justify-between items-center">
                <h2 class="text-xl font-semibold">Plex &amp; API Keys</h2>
                <button type="button" aria-label="Close">&times;</button>
            </div>
            <p class="text-sm text-plex-light">Leave fields blank to keep saved values. Changing the Plex URL requires a new token.</p>
            <div class="space-y-3" id="connections"></div>
            <p role="status" class="text-sm text-amber-400">Loading settings...</p>
            <div class="flex gap-3">
                <button type="submit" class="btn-primary rounded-xl py-2 px-4" disabled>Save changes</button>
                <button type="button" id="test-apis" class="btn-secondary rounded-xl py-2 px-4" disabled>Test saved APIs</button>
            </div>
        </form>`;
    const form = dialog.querySelector('form');
    const fields = form.querySelector('#connections');
    const status = form.querySelector('[role=status]');
    const save = form.querySelector('[type=submit]');
    const test = form.querySelector('#test-apis');
    form.querySelector('[aria-label=Close]').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();

    try {
        const response = await fetch('/api/settings');
        if (!response.ok) throw new Error('Could not load settings.');
        const { settings, plex, managed } = await response.json();
        if (managed) fields.innerHTML = '<p>Manage Plex, TMDb and TheTVDB in Home Assistant.</p>';
        const inputs = [
            ['url', 'Plex server URL', plex.configured],
            ['token', 'Plex token', plex.configured],
            ['tmdb', 'TMDb key', settings.tmdb.configured],
            ['thetvdb', 'TheTVDB key', settings.thetvdb.configured],
            ['thetvdbPin', 'TheTVDB subscriber PIN', settings.thetvdb.pinConfigured],
            ['omdb', 'OMDb key', settings.omdb.configured],
            ['openai', 'OpenAI key', settings.openai.configured]
        ];
        for (const [name, label, configured] of inputs) {
            if (managed && !['omdb', 'openai'].includes(name)) continue;
            fields.insertAdjacentHTML('beforeend', `
                <label class="block text-sm">${label}
                    <input name="${name}" id="api-${name}" type="${name === 'url' ? 'url' : 'password'}"
                        autocomplete="${name === 'url' ? 'off' : 'new-password'}"
                        placeholder="${configured ? 'Configured - leave blank to keep' : name === 'url' ? 'http://localhost:32400' : 'Not configured'}"
                        class="mt-1 w-full p-2 bg-plex-dark rounded-lg border border-plex-gray">
                </label>`);
        }
        fields.insertAdjacentHTML('beforeend', `
            <label class="block text-sm"><input type="checkbox" name="openaiEnabled">
                Allow OpenAI fallback and verification (sends show data and may incur charges)</label>`);
        form.elements.openaiEnabled.checked = settings.openai.enabled;
        status.textContent = '';
        save.disabled = test.disabled = false;
        if (!plex.configured) form.elements.url?.focus();

        form.onsubmit = async event => {
            event.preventDefault();
            const { url, token, openaiEnabled, ...keys } = Object.fromEntries(new FormData(form));
            const payload = {};
            for (const [name, value] of Object.entries(keys)) {
                if (value.trim()) payload[name] = value.trim();
            }
            if (url?.trim() || token?.trim()) payload.plex = { url: url.trim() || undefined, token: token.trim() };
            if (!!openaiEnabled !== settings.openai.enabled) payload.openaiEnabled = !!openaiEnabled;
            if (!Object.keys(payload).length) {
                status.textContent = 'No changes to save.';
                return;
            }
            save.disabled = test.disabled = true;
            try {
                const result = await fetch('/api/settings', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
                });
                if (!result.ok) {
                    status.textContent = (await result.json()).error;
                    return;
                }
                dialog.close();
                window.showNotification('success', 'Settings saved');
                if (payload.plex) document.dispatchEvent(new Event('plex-config-saved'));
            } catch {
                status.textContent = 'Could not save settings.';
            } finally {
                save.disabled = test.disabled = false;
            }
        };
        test.onclick = async () => {
            save.disabled = test.disabled = true;
            status.textContent = 'Testing saved keys...';
            try {
                const result = await fetch('/api/test-apis');
                if (!result.ok) throw new Error('Could not test settings.');
                const { results } = await result.json();
                status.textContent = Object.entries(results).map(([name, ok]) =>
                    `${name}: ${ok ? 'connected' : !settings[name].configured ? 'not configured' :
                        settings[name].enabled === false ? 'disabled' : 'failed'}`).join(' · ');
            } catch {
                status.textContent = 'Could not test settings.';
            } finally {
                save.disabled = test.disabled = false;
            }
        };
    } catch {
        status.textContent = 'Could not load settings.';
    }
}

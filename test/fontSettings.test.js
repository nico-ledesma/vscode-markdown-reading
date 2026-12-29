const assert = require('node:assert/strict');
const { test } = require('node:test');
const manifest = require('../package.json');
const { FONT_FAMILIES, WRAP_COLUMNS, synchronizeFontSettings, synchronizeChatSettings } = require('../fontSettings');

function createState() {
    const values = new Map();

    return {
        get: key => values.get(key),
        async update(key, value) {
            if (value === undefined) {
                values.delete(key);
            } else {
                values.set(key, value);
            }
        }
    };
}

function createHarness({ preference = {}, applyToChat = {}, editor = {}, preview = {}, wrap = {}, chat = {}, hasWorkspace = true } = {}) {
    const writes = [];
    const scopes = { global: 1, workspace: 2 };
    const chatSettings = { fontFamily: {}, fontSize: {}, 'editor.fontFamily': {}, ...chat };

    const vscode = {
        ConfigurationTarget: { Global: scopes.global, Workspace: scopes.workspace },
        workspace: {
            workspaceFolders: hasWorkspace ? [{}] : undefined,
            getConfiguration(section, resourceScope) {
                if (section === 'markdownComfort') {
                    return { inspect: key => ({ ...(key === 'applyToChat' ? applyToChat : preference) }) };
                }

                const isEditor = section === 'editor';
                const settingsFor = key => {
                    if (section === 'chat') {
                        return chatSettings[key];
                    }
                    if (isEditor && key === 'wordWrapColumn') {
                        return wrap;
                    }
                    assert.equal(key, 'fontFamily');
                    return isEditor ? editor : preview;
                };

                if (isEditor) {
                    assert.deepEqual(resourceScope, { languageId: 'markdown' });
                }

                return {
                    inspect: key => ({ ...settingsFor(key) }),
                    async update(key, value, target, overrideInLanguage) {
                        const settings = settingsFor(key);
                        assert.equal(overrideInLanguage, isEditor);
                        const scope = target === scopes.global ? 'global' : 'workspace';
                        const inspectionKey = `${scope}${isEditor ? 'Language' : ''}Value`;

                        if (value === undefined) {
                            delete settings[inspectionKey];
                        } else {
                            settings[inspectionKey] = value;
                        }

                        writes.push({ section, key, scope, value, overrideInLanguage });
                    }
                };
            }
        }
    };

    const context = { globalState: createState(), workspaceState: createState() };

    return {
        editor,
        preview,
        wrap,
        chat: chatSettings,
        preference,
        applyToChat,
        writes,
        async synchronize() {
            await synchronizeFontSettings(vscode, context);
            await synchronizeChatSettings(vscode, context);
        }
    };
}

test('serif is the declarative default for both editor and preview', async () => {
    const config = manifest.contributes;
    assert.equal(config.configuration.properties['markdownComfort.fontStyle'].default, 'serif');
    assert.equal(config.configurationDefaults['[markdown]']['editor.fontFamily'], FONT_FAMILIES.serif);
    assert.equal(config.configurationDefaults['markdown.preview.fontFamily'], FONT_FAMILIES.serif);
    assert.equal(config.configurationDefaults['[markdown]']['editor.wordWrapColumn'], WRAP_COLUMNS.serif);
    assert.equal(config.configurationDefaults['[markdown]']['editor.wordWrap'], 'bounded');
    assert.equal(config.configurationDefaults['[markdown]']['editor.wrappingStrategy'], 'advanced');

    const harness = createHarness({ editor: { globalLanguageValue: 'Custom font' } });
    await harness.synchronize();

    assert.equal(harness.writes.length, 0);
    assert.equal(harness.editor.globalLanguageValue, 'Custom font');
});

test('a user-level sans-serif preference updates only user-level Markdown settings', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif' } });
    await harness.synchronize();

    assert.equal(harness.editor.globalLanguageValue, FONT_FAMILIES['sans-serif']);
    assert.equal(harness.preview.globalValue, FONT_FAMILIES['sans-serif']);
    assert.ok(harness.writes.every(write => write.scope === 'global'));
    assert.ok(harness.editor.globalLanguageValue.startsWith('Corbel'));
    assert.equal(harness.wrap.globalLanguageValue, WRAP_COLUMNS['sans-serif']);
    assert.equal(harness.writes.length, 3);

    await harness.synchronize();
    assert.equal(harness.writes.length, 3, 'repeated activation must not rewrite settings');
});

test('a workspace preference overrides the user preference without changing its scope', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif', workspaceValue: 'serif' } });
    await harness.synchronize();

    assert.equal(harness.editor.globalLanguageValue, FONT_FAMILIES['sans-serif']);
    assert.equal(harness.preview.globalValue, FONT_FAMILIES['sans-serif']);
    assert.equal(harness.editor.workspaceLanguageValue, FONT_FAMILIES.serif);
    assert.equal(harness.preview.workspaceValue, FONT_FAMILIES.serif);
    assert.equal(harness.wrap.globalLanguageValue, WRAP_COLUMNS['sans-serif']);
    assert.equal(harness.wrap.workspaceLanguageValue, WRAP_COLUMNS.serif);
});

test('resetting a workspace preference restores its prior font values', async () => {
    const harness = createHarness({
        preference: { globalValue: 'serif', workspaceValue: 'sans-serif' },
        editor: { workspaceLanguageValue: 'My workspace font' }
    });

    await harness.synchronize();
    delete harness.preference.workspaceValue;
    await harness.synchronize();

    assert.equal(harness.editor.workspaceLanguageValue, 'My workspace font');
    assert.equal(harness.preview.workspaceValue, undefined);
    assert.equal(harness.editor.globalLanguageValue, FONT_FAMILIES.serif);
    assert.equal(harness.preview.globalValue, FONT_FAMILIES.serif);
    assert.equal(harness.wrap.workspaceLanguageValue, undefined);
    assert.equal(harness.wrap.globalLanguageValue, WRAP_COLUMNS.serif);
});

test('changing style and then resetting restores the original user settings', async () => {
    const harness = createHarness({
        preference: { globalValue: 'sans-serif' },
        editor: { globalLanguageValue: 'Original editor font' },
        preview: { globalValue: 'Original preview font' }
    });

    await harness.synchronize();
    harness.preference.globalValue = 'serif';
    await harness.synchronize();
    assert.equal(harness.editor.globalLanguageValue, FONT_FAMILIES.serif);
    assert.equal(harness.wrap.globalLanguageValue, WRAP_COLUMNS.serif);

    delete harness.preference.globalValue;
    await harness.synchronize();
    assert.equal(harness.editor.globalLanguageValue, 'Original editor font');
    assert.equal(harness.preview.globalValue, 'Original preview font');
    assert.equal(harness.wrap.globalLanguageValue, undefined);
});

test('resetting does not erase an independently edited native font setting', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif' } });
    await harness.synchronize();

    harness.editor.globalLanguageValue = 'New custom font';
    harness.wrap.globalLanguageValue = 110;
    delete harness.preference.globalValue;
    await harness.synchronize();

    assert.equal(harness.editor.globalLanguageValue, 'New custom font');
    assert.equal(harness.preview.globalValue, undefined);
    assert.equal(harness.wrap.globalLanguageValue, 110);
});

test('a window without an open workspace never writes workspace settings', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif' }, hasWorkspace: false });
    await harness.synchronize();

    assert.equal(harness.writes.length, 3);
    assert.ok(harness.writes.every(write => write.scope === 'global'));
});

test('a user-specified wrap column is not overwritten when choosing a font style', async () => {
    const harness = createHarness({
        preference: { globalValue: 'sans-serif' },
        wrap: { globalLanguageValue: 110 }
    });
    await harness.synchronize();
    assert.equal(harness.wrap.globalLanguageValue, 110);
    assert.equal(harness.writes.length, 2);
    harness.preference.globalValue = 'serif';
    await harness.synchronize();
    assert.equal(harness.wrap.globalLanguageValue, 110);
});

test('a manually changed managed wrap column remains in place on subsequent synchronizations', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif' } });
    await harness.synchronize();
    harness.wrap.globalLanguageValue = 105;
    harness.preference.globalValue = 'serif';
    await harness.synchronize();
    assert.equal(harness.wrap.globalLanguageValue, 105);
    delete harness.preference.globalValue;
    await harness.synchronize();
    assert.equal(harness.wrap.globalLanguageValue, 105);
});

test('the Markdown Editor is the declarative default for .md files but not diffs', () => {
    const defaults = manifest.contributes.configurationDefaults;
    assert.deepEqual(defaults['workbench.editorAssociations'], { '*.md': 'vscode.markdown.editor' });
    assert.deepEqual(defaults['workbench.diffEditorAssociations'], { '*.md': 'default' });
    assert.equal(defaults['workbench.editor.markdownDefaultEditorInAgentsWindow'], true);
});

test('chat styling is opt-in and follows the user font style when enabled', async () => {
    const config = manifest.contributes.configuration.properties['markdownComfort.applyToChat'];
    assert.equal(config.default, false);
    const harness = createHarness({ hasWorkspace: false });
    await harness.synchronize();
    assert.equal(harness.writes.length, 0);

    harness.applyToChat.globalValue = true;
    await harness.synchronize();
    assert.deepEqual(harness.chat, {
        fontFamily: { globalValue: FONT_FAMILIES.serif },
        fontSize: { globalValue: 17 },
        'editor.fontFamily': { globalValue: "'Cascadia Mono', Menlo, 'DejaVu Sans Mono', monospace" }
    });
    await harness.synchronize();
    assert.equal(harness.writes.length, 3, 'repeated activation must not rewrite chat settings');

    harness.preference.globalValue = 'sans-serif';
    await harness.synchronize();
    assert.equal(harness.chat.fontFamily.globalValue, FONT_FAMILIES['sans-serif']);

    harness.applyToChat.globalValue = false;
    await harness.synchronize();
    assert.deepEqual(harness.chat, { fontFamily: {}, fontSize: {}, 'editor.fontFamily': {} });
    assert.equal(harness.editor.globalLanguageValue, FONT_FAMILIES['sans-serif']);
});

test('workspace chat styling can follow the workspace font without changing user chat styling', async () => {
    const harness = createHarness({
        preference: { globalValue: 'sans-serif', workspaceValue: 'serif' },
        applyToChat: { globalValue: true, workspaceValue: true }
    });
    await harness.synchronize();
    assert.equal(harness.chat.fontFamily.globalValue, FONT_FAMILIES['sans-serif']);
    assert.equal(harness.chat.fontFamily.workspaceValue, FONT_FAMILIES.serif);
    assert.equal(harness.chat.fontSize.workspaceValue, 17);

    delete harness.applyToChat.workspaceValue;
    await harness.synchronize();
    assert.deepEqual(harness.chat.fontFamily, { globalValue: FONT_FAMILIES['sans-serif'] });
    assert.deepEqual(harness.chat.fontSize, { globalValue: 17 });
});

test('explicit chat settings take precedence over the preset and survive disabling it', async () => {
    const harness = createHarness({
        preference: { globalValue: 'sans-serif' },
        applyToChat: { workspaceValue: true },
        chat: {
            fontFamily: { globalValue: 'My chat font' },
            'editor.fontFamily': { workspaceValue: 'My code font' }
        }
    });
    await harness.synchronize();
    assert.deepEqual(harness.chat.fontFamily, { globalValue: 'My chat font' });
    assert.deepEqual(harness.chat['editor.fontFamily'], { workspaceValue: 'My code font' });
    assert.deepEqual(harness.chat.fontSize, { workspaceValue: 17 });

    harness.chat.fontSize.workspaceValue = 20;
    await harness.synchronize();
    harness.applyToChat.workspaceValue = false;
    await harness.synchronize();
    assert.deepEqual(harness.chat.fontSize, { workspaceValue: 20 });
});

test('a new user chat setting takes precedence over a managed workspace value', async () => {
    const harness = createHarness({
        preference: { globalValue: 'sans-serif' },
        applyToChat: { workspaceValue: true }
    });
    await harness.synchronize();
    assert.deepEqual(harness.chat.fontFamily, { workspaceValue: FONT_FAMILIES['sans-serif'] });

    harness.chat.fontFamily.globalValue = 'My chat font';
    await harness.synchronize();
    assert.deepEqual(harness.chat.fontFamily, { globalValue: 'My chat font' });
});

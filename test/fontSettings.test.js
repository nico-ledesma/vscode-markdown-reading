const assert = require('node:assert/strict');
const { test } = require('node:test');
const manifest = require('../package.json');
const { FONT_FAMILIES, synchronizeFontSettings } = require('../fontSettings');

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

function createHarness({ preference = {}, editor = {}, preview = {}, hasWorkspace = true } = {}) {
    const writes = [];
    const scopes = { global: 1, workspace: 2 };

    const vscode = {
        ConfigurationTarget: { Global: scopes.global, Workspace: scopes.workspace },
        workspace: {
            workspaceFolders: hasWorkspace ? [{}] : undefined,
            getConfiguration(section, resourceScope) {
                if (section === 'markdownComfort') {
                    return { inspect: () => ({ ...preference }) };
                }

                const isEditor = section === 'editor';
                const settings = isEditor ? editor : preview;

                if (isEditor) {
                    assert.deepEqual(resourceScope, { languageId: 'markdown' });
                }

                return {
                    inspect: key => {
                        assert.equal(key, 'fontFamily');
                        return { ...settings };
                    },
                    async update(key, value, target, overrideInLanguage) {
                        assert.equal(key, 'fontFamily');
                        assert.equal(overrideInLanguage, isEditor);
                        const scope = target === scopes.global ? 'global' : 'workspace';
                        const inspectionKey = `${scope}${isEditor ? 'Language' : ''}Value`;

                        if (value === undefined) {
                            delete settings[inspectionKey];
                        } else {
                            settings[inspectionKey] = value;
                        }

                        writes.push({ section, scope, value, overrideInLanguage });
                    }
                };
            }
        }
    };

    const context = { globalState: createState(), workspaceState: createState() };

    return {
        editor,
        preview,
        preference,
        writes,
        async synchronize() {
            await synchronizeFontSettings(vscode, context);
        }
    };
}

test('serif is the declarative default for both editor and preview', async () => {
    const config = manifest.contributes;
    assert.equal(config.configuration.properties['markdownComfort.fontStyle'].default, 'serif');
    assert.equal(config.configurationDefaults['[markdown]']['editor.fontFamily'], FONT_FAMILIES.serif);
    assert.equal(config.configurationDefaults['markdown.preview.fontFamily'], FONT_FAMILIES.serif);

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
    assert.equal(harness.writes.length, 2);

    await harness.synchronize();
    assert.equal(harness.writes.length, 2, 'repeated activation must not rewrite settings');
});

test('a workspace preference overrides the user preference without changing its scope', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif', workspaceValue: 'serif' } });
    await harness.synchronize();

    assert.equal(harness.editor.globalLanguageValue, FONT_FAMILIES['sans-serif']);
    assert.equal(harness.preview.globalValue, FONT_FAMILIES['sans-serif']);
    assert.equal(harness.editor.workspaceLanguageValue, FONT_FAMILIES.serif);
    assert.equal(harness.preview.workspaceValue, FONT_FAMILIES.serif);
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

    delete harness.preference.globalValue;
    await harness.synchronize();
    assert.equal(harness.editor.globalLanguageValue, 'Original editor font');
    assert.equal(harness.preview.globalValue, 'Original preview font');
});

test('resetting does not erase an independently edited native font setting', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif' } });
    await harness.synchronize();

    harness.editor.globalLanguageValue = 'New custom font';
    delete harness.preference.globalValue;
    await harness.synchronize();

    assert.equal(harness.editor.globalLanguageValue, 'New custom font');
    assert.equal(harness.preview.globalValue, undefined);
});

test('a window without an open workspace never writes workspace settings', async () => {
    const harness = createHarness({ preference: { globalValue: 'sans-serif' }, hasWorkspace: false });
    await harness.synchronize();

    assert.equal(harness.writes.length, 2);
    assert.ok(harness.writes.every(write => write.scope === 'global'));
});

const FONT_FAMILIES = Object.freeze({
    serif: "'Sitka Text', Georgia, serif",
    'sans-serif': "Corbel, Candara, 'Segoe UI', sans-serif"
});

async function synchronizeFontSettings(vscode, context) {
    const preference = vscode.workspace.getConfiguration('markdownComfort').inspect('fontStyle');

    await synchronizeScope(vscode, context.globalState, vscode.ConfigurationTarget.Global, preference.globalValue, 'global');

    if (vscode.workspace.workspaceFolders?.length || vscode.workspace.workspaceFile) {
        await synchronizeScope(vscode, context.workspaceState, vscode.ConfigurationTarget.Workspace, preference.workspaceValue, 'workspace');
    }
}

async function synchronizeScope(vscode, state, target, style, scope) {
    const desired = Object.hasOwn(FONT_FAMILIES, style) ? FONT_FAMILIES[style] : undefined;
    const editor = vscode.workspace.getConfiguration('editor', { languageId: 'markdown' });
    const preview = vscode.workspace.getConfiguration('markdown.preview');

    await synchronizeSetting({
        config: editor,
        target,
        state,
        stateKey: 'managedEditorFont',
        inspectionKey: `${scope}LanguageValue`,
        languageOverride: true,
        desired
    });

    await synchronizeSetting({
        config: preview,
        target,
        state,
        stateKey: 'managedPreviewFont',
        inspectionKey: `${scope}Value`,
        languageOverride: false,
        desired
    });
}

async function synchronizeSetting({ config, target, state, stateKey, inspectionKey, languageOverride, desired }) {
    const key = 'fontFamily';
    const inspection = config.inspect(key);

    if (!inspection) {
        return;
    }

    const current = inspection[inspectionKey];
    const managed = state.get(stateKey);
    const ownsCurrentValue = managed && current === managed.appliedValue;

    if (desired === undefined) {
        if (ownsCurrentValue) {
            await config.update(key, managed.originalValue, target, languageOverride);
        }

        if (managed) {
            await state.update(stateKey, undefined);
        }

        return;
    }

    if (current === desired) {
        if (managed && !ownsCurrentValue) {
            await state.update(stateKey, undefined);
        }

        return;
    }

    const originalValue = ownsCurrentValue ? managed.originalValue : current;

    await config.update(key, desired, target, languageOverride);
    await state.update(stateKey, { originalValue, appliedValue: desired });
}

module.exports = { FONT_FAMILIES, synchronizeFontSettings };

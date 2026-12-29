const FONT_FAMILIES = Object.freeze({
    serif: "'Sitka Text', Georgia, 'Noto Serif', 'DejaVu Serif', serif",
    'sans-serif': "Corbel, Candara, 'Segoe UI', 'Helvetica Neue', 'Noto Sans', 'DejaVu Sans', sans-serif"
});

// Use round column counts across platforms. Actual width depends on the font.
const WRAP_COLUMNS = Object.freeze({
    serif: 80,
    'sans-serif': 90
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
        key: 'fontFamily',
        target,
        state,
        stateKey: 'managedEditorFont',
        inspectionKey: `${scope}LanguageValue`,
        languageOverride: true,
        desired
    });

    await synchronizeSetting({
        config: preview,
        key: 'fontFamily',
        target,
        state,
        stateKey: 'managedPreviewFont',
        inspectionKey: `${scope}Value`,
        languageOverride: false,
        desired
    });

    await synchronizeSetting({
        config: editor,
        key: 'wordWrapColumn',
        target,
        state,
        stateKey: 'managedWrapColumn',
        inspectionKey: `${scope}LanguageValue`,
        languageOverride: true,
        desired: Object.hasOwn(WRAP_COLUMNS, style) ? WRAP_COLUMNS[style] : undefined,
        preserveExplicit: true
    });
}

async function synchronizeSetting({ config, key, target, state, stateKey, inspectionKey, languageOverride, desired, preserveExplicit = false }) {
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

    if (preserveExplicit && current !== undefined && !ownsCurrentValue) {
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

module.exports = { FONT_FAMILIES, WRAP_COLUMNS, synchronizeFontSettings };

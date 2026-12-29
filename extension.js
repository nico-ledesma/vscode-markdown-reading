const vscode = require('vscode');
const { CHAT_FONT_SETTINGS, synchronizeFontSettings, synchronizeChatSettings } = require('./fontSettings');

function activate(context) {
    let pending = Promise.resolve();

    function synchronize(updateSettings) {
        pending = pending
            .then(() => updateSettings(vscode, context))
            .catch(error => {
                console.error('Markdown Comfort: failed to update font settings', error);
                vscode.window.showErrorMessage('Markdown Comfort could not update your font settings. See the extension host log for details.');
            });
    }

    context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(event => {
        const fontStyleChanged = event.affectsConfiguration('markdownComfort.fontStyle');
        if (fontStyleChanged) {
            synchronize(synchronizeFontSettings);
        }
        if (fontStyleChanged || event.affectsConfiguration('markdownComfort.applyToChat')
            || Object.keys(CHAT_FONT_SETTINGS).some(key => event.affectsConfiguration(`chat.${key}`))) {
            synchronize(synchronizeChatSettings);
        }
    }));

    synchronize(synchronizeFontSettings);
    synchronize(synchronizeChatSettings);
}

module.exports = { activate };

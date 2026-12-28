const vscode = require('vscode');
const { synchronizeFontSettings } = require('./fontSettings');

function activate(context) {
    let pending = Promise.resolve();

    function synchronize() {
        pending = pending
            .then(() => synchronizeFontSettings(vscode, context))
            .catch(error => {
                console.error('Markdown Comfort: failed to update font settings', error);
                vscode.window.showErrorMessage('Markdown Comfort could not update your font settings. See the extension host log for details.');
            });
    }

    context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(event => {
        if (event.affectsConfiguration('markdownComfort.fontStyle')) {
            synchronize();
        }
    }));

    synchronize();
}

module.exports = { activate };

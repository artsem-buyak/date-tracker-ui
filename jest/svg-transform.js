// Each flag .svg becomes an empty View with testID "flag-<CODE>" (fr.svg -> "flag-FR").
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ownSource = fs.readFileSync(require.resolve('./svg-transform.js'), 'utf8');

module.exports = {
    process(_src, filename) {
        const code = path.basename(filename, '.svg').toUpperCase();
        return {
            code: `
const React = require('react');
const { View } = require('react-native');
function Flag() {
    return React.createElement(View, { testID: ${JSON.stringify(`flag-${code}`)} });
}
module.exports = { __esModule: true, default: Flag };
`,
        };
    },

    getCacheKey(src, filename) {
        return crypto.createHash('sha1').update(ownSource).update(filename).update(src).digest('hex');
    },
};

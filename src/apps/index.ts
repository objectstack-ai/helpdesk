// The app in this directory. A package whose manifest type is 'app' holds at most one app: another screen is a new entry in
// its navigation. A second app, such as the customer portal, goes in a package of its own. An app file this index does not export is never loaded.
export { default as main } from './main.app.js';

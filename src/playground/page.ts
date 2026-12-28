/**
 * The playground page's script: start the playground inside the website's page, and keep its settings in the URL so a
 * link shares them.
 *
 * @packageDocumentation
 */

import './styles.css';

import { startPlayground } from './app.js';
import { serializeConfig } from './config.js';

const root = document.querySelector<HTMLElement>('#playground-root');

if (root !== null) {
	const hash = decodeURIComponent(location.hash.slice(1));

	startPlayground(root, {
		embedded: true,
		initialJson: hash,
		onConfigChange: (config) => {
			history.replaceState(null, '', `#${encodeURIComponent(JSON.stringify(JSON.parse(serializeConfig(config))))}`);
		},
	});
}

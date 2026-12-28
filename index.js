//@ts-check
import Robots from './Robots.js';

/**
 * @param {string} url
 * @param {string} contents
 */
function robotsParser(url, contents) {
	return new Robots(url, contents);
}

export default robotsParser;

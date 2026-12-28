interface Robot {
	isAllowed(url: string, ua?: string): boolean | undefined;
	/**
	 * @deprecated Use `isAllowed` instead.
	 */
	isDisallowed(url: string, ua?: string): boolean | undefined;
	isExplicitlyDisallowed(url: string, ua: string): boolean | undefined;
	getMatchingLineNumber(url: string, ua?: string): number;
	getCrawlDelay(ua?: string): number | undefined;
	getSitemaps(): string[];
	getPreferredHost(): string | null;
}

declare function robotsParser(url: string, robotstxt: string): Robot;

export default robotsParser;

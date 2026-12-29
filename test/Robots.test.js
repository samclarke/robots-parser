import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';

import robotsParser from '../index.js';

const timeLimit = 500;

function testRobots(url, contents, allowed, disallowed) {
	var robots = robotsParser(url, contents);

	allowed.forEach(function (url) {
		assert.equal(robots.isAllowed(url), true, `should allow url: ${url}`);
	});

	disallowed.forEach(function (url) {
		assert.equal(robots.isDisallowed(url), true, `should reject url: ${url}`);
	});
}

describe('Robots', function () {
	it('should parse the disallow directive', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\n');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should parse the allow directive', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html',
			'Allow: /fish/test.html',
			'Allow: /test.html'
		].join('\n');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/fish/test.html',
			'http://www.example.com/Test.html',
			'http://www.example.com/test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should parse patterns', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish*.php',
			'Disallow: /*.dext$',
			'Disallow: /dir*',
			'Disallow: /tester$',
			'Disallow: /a*b*c',
			'Disallow: /x*$'
		].join('\n');

		var allowed = [
			'http://www.example.com/Fish.PHP',
			'http://www.example.com/Fish.dext1',
			'http://www.example.com/folder/dir.html',
			'http://www.example.com/folder/dir/test.html',
			'http://www.example.com/testers',
			'http://www.example.com/something/tester',
			'http://www.example.com/something/ab'
		];

		var disallowed = [
			'http://www.example.com/fish.php',
			'http://www.example.com/fishheads/catfish.php?parameters',
			'http://www.example.com/AnYthInG.dext',
			'http://www.example.com/Fish.dext.dext',
			'http://www.example.com/dir/test.html',
			'http://www.example.com/directory.html',
			'http://www.example.com/tester',
			'http://www.example.com/abc',
			'http://www.example.com/axbxcx',
			'http://www.example.com/x',
			'http://www.example.com/xyz'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should parse empty patterns', function () {
		var contents = [
			'User-agent: *',
			'Disallow: ****$'
		].join('\n');

		var allowed = [];

		var disallowed = [
			'http://www.example.com/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle end patterns that start and end with same pattern', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /a$',
			'Disallow: /abc$'
		].join('\n');

		var allowed = [
			'http://www.example.com/abca',
			'http://www.example.com/abcXYZabc'
		];

		var disallowed = [
			'http://www.example.com/a',
			'http://www.example.com/abc'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle empty end patterns', function () {
		var contents = [
			'User-agent: *',
			'Disallow: $',
		].join('\n');

		var allowed = [
			'http://www.example.com/',
			'http://www.example.com/test.html'
		];

		var disallowed = [];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should not match start and end of wildcard end patterns twice', function () {
		var contents = [
			'User-agent: *',
			'Disallow: a*a$',
			'Disallow: *a*a$',
		].join('\n');

		var allowed = [
			'http://www.example.com/a',
			'http://www.example.com/ba'
		];

		var disallowed = [
			'http://www.example.com/axa',
			'http://www.example.com/xaxa'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should have the correct order precedence for allow and disallow', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish*.php',
			'Allow: /fish/index.php',
			'Disallow: /test',
			'Allow: /test/',
			'Disallow: /aa/',
			'Allow: /aa/',
			'Allow: /bb/',
			'Disallow: /bb/',
		].join('\n');

		var allowed = [
			'http://www.example.com/test/index.html',
			'http://www.example.com/fish/index.php',
			'http://www.example.com/test/',
			'http://www.example.com/aa/',
			'http://www.example.com/bb/',
			'http://www.example.com/x/'
		];

		var disallowed = [
			'http://www.example.com/fish.php',
			'http://www.example.com/fishheads/catfish.php?parameters',
			'http://www.example.com/test'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should have the correct order precedence for wildcards', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /*/',
			'Allow: /x/',
		].join('\n');

		var allowed = [
			'http://www.example.com/x/',
			'http://www.example.com/fish.php',
			'http://www.example.com/test'
		];
		
		var disallowed = [
			'http://www.example.com/a/',
			'http://www.example.com/xx/',
			'http://www.example.com/test/index.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should parse lines delimitated by \\r', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\r');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should parse lines delimitated by \\r\\n', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\r\n');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});


	it('should parse lines delimitated by mixed line endings', function () {
		var contents = [
			'User-agent: *\r',
			'Disallow: /fish/\r\n',
			'Disallow: /test.html\n\n'
		].join('');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should ignore rules that are not in a group', function () {
		var contents = [
			'Disallow: /secret.html',
			'Disallow: /test',
		].join('\n');

		var allowed = [
			'http://www.example.com/secret.html',
			'http://www.example.com/test/index.html',
			'http://www.example.com/test/'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, []);
	});


	it('should ignore comments', function () {
		var contents = [
			'#',
			'# This is a comment',
			'#',
			'User-agent: *',
			'# This is a comment',
			'Disallow: /fish/ # ignore',
			'# Disallow: fish',
			'Disallow: /test.html'
		].join('\n');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should ignore invalid lines', function () {
		var contents = [
			'invalid line',
			'User-agent: *',
			'Disallow: /fish/',
			':::::another invalid line:::::',
			'Disallow: /test.html',
			'Unknown: tule'
		].join('\n');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should ignore empty user-agent lines', function () {
		var contents = [
			'User-agent:',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\n');

		var allowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html',
			'http://www.example.com/fish/index.php',
			'http://www.example.com/fish/',
			'http://www.example.com/test.html'
		];

		var disallowed = [];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should support groups with multiple user agents (case insensitive)', function () {
		var contents = [
			'User-agent: agenta',
			'User-agent: agentb',
			'Disallow: /fish',
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed("http://www.example.com/fish", "agenta"), false);
	});

	it('should not fallback to * when specified but empty', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish',
			'User-agent: agent',
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed("http://www.example.com/fish", "agent-other"), false);
		assert.equal(robots.isAllowed("http://www.example.com/fish", "agent"), true);
	});
	
	it('should return undefined for invalid urls', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /secret.html',
			'Disallow: /test',
		].join('\n');

		var invalidUrls = [
			'http://example.com/secret.html',
			'http://ex ample.com/secret.html',
			'http://www.example.net/test/index.html',
			'http://www.examsple.com/test/',
			'example.com/test/',
			':::::;;`\\|/.example.com/test/'
		];

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		invalidUrls.forEach(function (url) {
			assert.equal(robots.isAllowed(url), undefined);
		});
	});

	it('should handle Unicode, urlencoded and punycode URLs', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /secret.html',
			'Disallow: /test',
		].join('\n');

		var allowed = [
			'http://www.münich.com/index.html',
			'http://www.xn--mnich-kva.com/index.html',
			'http://www.m%C3%BCnich.com/index.html'
		];

		var disallowed = [
			'http://www.münich.com/secret.html',
			'http://www.xn--mnich-kva.com/secret.html',
			'http://www.m%C3%BCnich.com/secret.html'
		];

		testRobots('http://www.münich.com/robots.txt', contents, allowed, disallowed);
		testRobots('http://www.xn--mnich-kva.com/robots.txt', contents, allowed, disallowed);
		testRobots('http://www.m%C3%BCnich.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle Unicode and urlencoded paths', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /%CF%80',
			'Disallow: /%e2%9d%83',
			'Disallow: /%a%a',
			'Disallow: /💩',
			'Disallow: /✼*t$',
			'Disallow: /%E2%9C%A4*t$',
			'Disallow: /✿%a',
			'Disallow: /http%3A%2F%2Fexample.org',
			'Disallow: /%E0',
			'Disallow: /%00test'
		].join('\n');

		var allowed = [
			'http://www.example.com/✼testing',
			'http://www.example.com/%E2%9C%BCtesting',
			'http://www.example.com/✤testing',
			'http://www.example.com/%E2%9C%A4testing',
			'http://www.example.com/%00allow',
		];

		var disallowed = [
			'http://www.example.com/%CF%80',
			'http://www.example.com/%CF%80/index.html',
			'http://www.example.com/π',
			'http://www.example.com/π/index.html',
			'http://www.example.com/%e2%9d%83',
			'http://www.example.com/%E2%9D%83/index.html',
			'http://www.example.com/❃',
			'http://www.example.com/❃/index.html',
			'http://www.example.com/%F0%9F%92%A9',
			'http://www.example.com/%F0%9F%92%A9/index.html',
			'http://www.example.com/💩',
			'http://www.example.com/💩/index.html',
			'http://www.example.com/%a%a',
			'http://www.example.com/%a%a/index.html',
			'http://www.example.com/✼test',
			'http://www.example.com/%E2%9C%BCtest',
			'http://www.example.com/✤test',
			'http://www.example.com/%E2%9C%A4testt',
			'http://www.example.com/✿%a',
			'http://www.example.com/%E2%9C%BF%atest',
			'http://www.example.com/http%3A%2F%2Fexample.org',
			'http://www.example.com/%E0test',
			'http://www.example.com/%00test'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle urlencoded path segments', function () {
		var contents = [
			'User-agent: *',
			'Allow: /test%2Ftest',
			'Disallow: /test/test'
		].join('\n');

		var allowed = [
			'http://www.example.com/test%2Ftest',
		];

		var disallowed = [
			'http://www.example.com/test/test'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle encoded / in paths an URLs', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /a/b',
			'Allow: /a%2Fb'
		].join('\n');

		var allowed = [
			'http://www.example.com/a%2Fb'
		];
		
		var disallowed = [
			'http://www.example.com/a/b/c',
			'http://www.example.com/a/b'
		];
		
		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should match characters the URL parser percent-encodes', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /a b',
			'Disallow: /*"',
			'Disallow: /*{',
			'Disallow: /*^',
			'Disallow: /c|d',
			'Disallow: /e%7Cf'
		].join('\n');

		var allowed = [
			'http://www.example.com/ab',
			'http://www.example.com/c'
		];

		var disallowed = [
			'http://www.example.com/a b',
			'http://www.example.com/a%20b',
			'http://www.example.com/x"',
			'http://www.example.com/x{y}',
			'http://www.example.com/x^y',
			'http://www.example.com/c|d',
			'http://www.example.com/c%7Cd',
			'http://www.example.com/e|f'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should match an apostrophe in a query', function () {
		var contents = [
			'User-agent: *',
			"Disallow: /search?q='a",
			'Disallow: /encoded?q=%27a',
			"Disallow: /*&name='",
			"Disallow: /it's"
		].join('\n');

		var allowed = [
			'http://www.example.com/search?q=a',
			'http://www.example.com/its'
		];

		var disallowed = [
			"http://www.example.com/search?q='a'",
			'http://www.example.com/search?q=%27a%27',
			"http://www.example.com/encoded?q='a'",
			'http://www.example.com/encoded?q=%27a%27',
			"http://www.example.com/list?id=1&name='b'",
			"http://www.example.com/it's"
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should match a literal * and $ in a URL with %2A and %24', function () {
		// The first two patterns are the examples in RFC 9309 section 2.2.3
		var contents = [
			'User-agent: *',
			'Disallow: /path/file-with-a-%2A.html',
			'Disallow: /path/foo-%24',
			'Disallow: /lower-%2a',
			'Disallow: /mid$dle',
			'Disallow: /end$'
		].join('\n');

		var allowed = [
			'https://www.example.com/path/file-with-a-b.html',
			'https://www.example.com/path/foo-',
			'https://www.example.com/middle',
			'https://www.example.com/end$',
			'https://www.example.com/end%24'
		];

		var disallowed = [
			'https://www.example.com/path/file-with-a-*.html',
			'https://www.example.com/path/file-with-a-%2A.html',
			'https://www.example.com/path/file-with-a-%2a.html',
			'https://www.example.com/path/foo-$',
			'https://www.example.com/path/foo-%24',
			'https://www.example.com/path/foo-$?a=$',
			'https://www.example.com/lower-*',
			'https://www.example.com/mid$dle',
			'https://www.example.com/mid%24dle',
			'https://www.example.com/end'
		];

		testRobots('https://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should keep the ? of an empty query', function () {
		var contents = [
			'User-agent: *',
			'Allow: /$',
			'Disallow: /*?'
		].join('\n');

		var allowed = [
			'http://www.example.com/',
			'http://www.example.com/fish',
			'http://www.example.com/fish#?'
		];

		var disallowed = [
			'http://www.example.com/?',
			'http://www.example.com/fish?',
			'http://www.example.com/fish?#section',
			'http://www.example.com/fish?id=1'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle lone high / low surrogates', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /\uD800',
			'Disallow: /\uDC00'
		].join('\n');

		// These are invalid so can't be disallowed
		var allowed = [
			'http://www.example.com/\uDC00',
			'http://www.example.com/\uD800'
		];

		var disallowed = [];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should ignore host case', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /secret.html',
			'Disallow: /test',
		].join('\n');

		var allowed = [
			'http://www.example.com/index.html',
			'http://www.ExAmPlE.com/index.html',
			'http://www.EXAMPLE.com/index.html'
		];

		var disallowed = [
			'http://www.example.com/secret.html',
			'http://www.ExAmPlE.com/secret.html',
			'http://www.EXAMPLE.com/secret.html'
		];

		testRobots('http://www.eXample.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle relative paths', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish',
			'Allow: /fish/test',
		].join('\n');

		var robots = robotsParser('/robots.txt', contents);
		assert.equal(robots.isAllowed('/fish/test'), true);
		assert.equal(robots.isAllowed('/fish'), false);
	});

	it('should not allow relative paths if domain specified', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish',
			'Allow: /fish/test',
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);
		assert.equal(robots.isAllowed('/fish/test'), undefined);
		assert.equal(robots.isAllowed('/fish'), undefined);
	});

	it('should not treat invalid robots.txt URLs as relative', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish',
			'Allow: /fish/test',
		].join('\n');

		var robots = robotsParser('https://ex ample.com/robots.txt', contents);
		assert.equal(robots.isAllowed('/fish/test'), undefined);
		assert.equal(robots.isAllowed('/fish'), undefined);
	});

	it('should return undefined for invalid URLs if the robots.txt URL is invalid', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish'
		].join('\n');

		var robots = robotsParser('https://ex ample.com/robots.txt', contents);
		assert.equal(robots.isAllowed('https://ex ample.com/fish'), undefined);
		assert.equal(robots.isExplicitlyDisallowed('https://ex ample.com/fish', '*'), undefined);
		assert.equal(robots.getMatchingLineNumber('https://ex ample.com/fish'), -1);
	});

	it('should not allow URls if domain specified and robots.txt is relative', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish',
			'Allow: /fish/test',
		].join('\n');

		var robots = robotsParser('/robots.txt', contents);
		assert.equal(robots.isAllowed('http://www.example.com/fish/test'), undefined);
		assert.equal(robots.isAllowed('http://www.example.com/fish'), undefined);
	});

	it('should allow all if empty robots.txt', function () {
		var allowed = [
			'http://www.example.com/secret.html',
			'http://www.example.com/test/index.html',
			'http://www.example.com/test/'
		];

		var robots = robotsParser('http://www.example.com/robots.txt', '');

		allowed.forEach(function (url) {
			assert.equal(robots.isAllowed(url), true);
		});
	});

	it('should treat null as allowing all', function () {
		var robots = robotsParser('http://www.example.com/robots.txt', null);

		assert.equal(robots.isAllowed("http://www.example.com/", "userAgent"), true);
		assert.equal(robots.isAllowed("http://www.example.com/"), true);
	});

	it('should handle invalid robots.txt urls', function () {
		var contents = [
			'user-agent: *',
			'disallow: /',

			'host: www.example.com',
			'sitemap: /sitemap.xml'
		].join('\n');

		var sitemapUrls = [
			undefined,
			null,
			'null',
			':/wom/test/'
		];

		sitemapUrls.forEach(function (url) {
			var robots = robotsParser(url, contents);
			assert.equal(robots.isAllowed('http://www.example.com/index.html'), undefined);
			assert.equal(robots.getPreferredHost(), 'www.example.com');
			assert.deepEqual(robots.getSitemaps(), ['/sitemap.xml']);
		});
	});

	it('should parse the crawl-delay directive', function () {
		var contents = [
			'user-agent: a',
			'crawl-delay: 1',

			'user-agent: b',
			'disallow: /d',

			'user-agent: c',
			'user-agent: d',
			'crawl-delay: 10'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getCrawlDelay('a'), 1);
		assert.equal(robots.getCrawlDelay('b'), undefined);
		assert.equal(robots.getCrawlDelay('c'), 10);
		assert.equal(robots.getCrawlDelay('d'), 10);
		assert.equal(robots.getCrawlDelay(), undefined);
	});

	it('should ignore invalid crawl-delay directives', function () {
		var contents = [
			'user-agent: a',
			'crawl-delay: 1.2.1',

			'user-agent: b',
			'crawl-delay: 1.a0',

			'user-agent: c',
			'user-agent: d',
			'crawl-delay: 10a'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getCrawlDelay('a'), undefined);
		assert.equal(robots.getCrawlDelay('b'), undefined);
		assert.equal(robots.getCrawlDelay('c'), undefined);
		assert.equal(robots.getCrawlDelay('d'), undefined);
	});

	it('should support manually set crawl delay', function () {
		var robots = robotsParser('http://www.example.com/robots.txt', 'User-agent: a');

		robots.setCrawlDelay(['a'], '2');
		assert.equal(robots.getCrawlDelay('a'), 2);

		robots.setCrawlDelay(['a'], 'invalid');
		assert.equal(robots.getCrawlDelay('a'), 2);
	});

	it('should parse the sitemap directive', function () {
		var contents = [
			'user-agent: a',
			'crawl-delay: 1',
			'sitemap: http://example.com/test.xml',

			'user-agent: b',
			'disallow: /d',

			'sitemap: /sitemap.xml',
			'sitemap:     http://example.com/test/sitemap.xml     '
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.deepEqual(robots.getSitemaps(), [
			'http://example.com/test.xml',
			'/sitemap.xml',
			'http://example.com/test/sitemap.xml'
		]);
	});

	it('should parse the host directive', function () {
		var contents = [
			'user-agent: a',
			'crawl-delay: 1',
			'host: www.example.net',

			'user-agent: b',
			'disallow: /d',

			'host: example.com'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getPreferredHost(), 'example.com');
	});

	it('should parse empty and invalid directives', function () {
		var contents = [
			'user-agent:',
			'user-agent:::: a::',
			'crawl-delay:',
			'crawl-delay:::: 0:',
			'host:',
			'host:: example.com',
			'sitemap:',
			'sitemap:: site:map.xml',
			'disallow:',
			'disallow::: /:',
			'allow:',
			'allow::: /:',
		].join('\n');

		robotsParser('http://www.example.com/robots.txt', contents);
	});

	it('should treat only the last host directive as valid', function () {
		var contents = [
			'user-agent: a',
			'crawl-delay: 1',
			'host: www.example.net',

			'user-agent: b',
			'disallow: /d',

			'host: example.net',
			'host: example.com'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getPreferredHost(), 'example.com');
	});

	it('should return null when there is no host directive', function () {
		var contents = [
			'user-agent: a',
			'crawl-delay: 1',

			'user-agent: b',
			'disallow: /d',
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getPreferredHost(), null);
	});

	it('should fallback to * when a UA has no rules of its own', function () {
        var contents = [
			'User-agent: *',
			'Disallow: /a',

			'user-agent: b',
			'Disallow: /b',

			'user-agent: c',
			'user-agent: d',
			'Disallow: /c',
        ].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed('http://www.example.com/a', 'should-fall-back'), false);
		assert.equal(robots.isAllowed('http://www.example.com/a', 'd'), true);
		assert.equal(robots.isAllowed('http://www.example.com/c', 'should-fall-back'), true);
		assert.equal(robots.isAllowed('http://www.example.com/c', 'd'), false);
	});

	it('should have crawl-delay fallback to * when a UA has no rules of its own', function () {
		var contents = [
			'user-agent: *',
			'crawl-delay: 1',

			'user-agent: b',
			'crawl-delay: 12',

			'user-agent: c',
			'user-agent: d',
			'crawl-delay: 10'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getCrawlDelay('should-fall-back'), 1);
		assert.equal(robots.getCrawlDelay('d'), 10);
		assert.equal(robots.getCrawlDelay('dd'), 1);
	});

	it('should not fallback to * when a UA has rules', function () {
		var contents = [
			'user-agent: *',
			'crawl-delay: 1',

			'user-agent: b',
			'disallow:'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getCrawlDelay('b'), undefined);
	});

	it('should handle UAs with object property names', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish',
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);
		assert.equal(robots.isAllowed('http://www.example.com/fish', 'constructor'), false);
		assert.equal(robots.isAllowed('http://www.example.com/fish', '__proto__'), false);
	});

	it('should ignore version numbers in the UA string', function () {
		var contents = [
			'user-agent: *',
			'crawl-delay: 1',

			'user-agent: b',
			'crawl-delay: 12',

			'user-agent: c',
			'user-agent: d',
			'crawl-delay: 10'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getCrawlDelay('should-fall-back/1.0.0'), 1);
		assert.equal(robots.getCrawlDelay('d/12'), 10);
		assert.equal(robots.getCrawlDelay('dd / 0-32-3'), 1);
		assert.equal(robots.getCrawlDelay('b / 1.0'), 12);
	});

	it('should ignore spaces UA string', function () {
		var contents = [
			'user-agent: *',
			'disallow:',

			'user-agent: b foo',
			'disallow: /b',

			'user-agent: c',
			'disallow: /c'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);
		
		assert.equal(robots.isAllowed('http://www.example.com/b', 'b'), false);
		assert.equal(robots.isAllowed('http://www.example.com/b', 'b foo'), false);
		assert.equal(robots.isAllowed('http://www.example.com/b', 'b anything'), false);
		assert.equal(robots.isAllowed('http://www.example.com/b', 'bC'), true);
		assert.equal(robots.isAllowed('http://www.example.com/b', 'b-c'), true);

		assert.equal(robots.isAllowed('http://www.example.com/c', 'c'), false);
		assert.equal(robots.isAllowed('http://www.example.com/c', 'c foo'), false);
		assert.equal(robots.isAllowed('http://www.example.com/c', 'c anything'), false);
		assert.equal(robots.isAllowed('http://www.example.com/c', 'cC'), true);
		assert.equal(robots.isAllowed('http://www.example.com/c', 'c-c'), true);
	});


	it('should not match different UAs that have no valid product token', function () {
		var contents = [
			'user-agent: *',
			'disallow: /all',

			'user-agent: 360Spider',
			'disallow: /'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed('http://www.example.com/a', '360Spider'), false);
		assert.equal(robots.isAllowed('http://www.example.com/a', '360spider/1.0 (test)'), false);

		assert.equal(robots.isAllowed('http://www.example.com/a', '80legs'), true);
		assert.equal(robots.isAllowed('http://www.example.com/all', '80legs'), false);
		assert.equal(robots.isExplicitlyDisallowed('http://www.example.com/a', '80legs'), false);
	});

	it('should not treat a UA that only starts with * as the * group', function () {
		var contents = [
			'user-agent: *examplebot',
			'disallow: /',
			'crawl-delay: 10',

			'user-agent: * everyone',
			'disallow: /all'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed('http://www.example.com/a', 'b'), true);
		assert.equal(robots.isAllowed('http://www.example.com/a'), true);
		assert.equal(robots.isAllowed('http://www.example.com/all', 'b'), false);
		assert.equal(robots.getCrawlDelay('b'), undefined);
	});

	it('should not create an empty group for invalid user agents', function () {
		var contents = [
			'user-agent: *',
			'disallow: /all',

			'user-agent: /',
			'disallow: /slash',

			'user-agent: /foo',
			'disallow: /foo',

			'user-agent: #foo',
			'disallow: /hash',

			'user-agent: @foo',
			'disallow: /at',

			'user-agent: 123',
			'disallow: /digits'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed('http://www.example.com/slash', '/'), false);
		assert.equal(robots.isAllowed('http://www.example.com/foo', '/foo'), false);
		assert.equal(robots.isAllowed('http://www.example.com/foo', '/'), true);
		assert.equal(robots.isAllowed('http://www.example.com/slash', '/foo'), true);

		assert.equal(robots.isAllowed('http://www.example.com/hash', '#foo'), true);

		assert.equal(robots.isAllowed('http://www.example.com/at', '@foo'), false);
		assert.equal(robots.isAllowed('http://www.example.com/digits', '123'), false);
		assert.equal(robots.isAllowed('http://www.example.com/at', '123'), true);
		assert.equal(robots.isAllowed('http://www.example.com/digits', '@foo'), true);

		assert.equal(robots.isAllowed('http://www.example.com/all', 'SomeBot'), false);
		assert.equal(robots.isAllowed('http://www.example.com/slash', 'SomeBot'), true);
	});

	it('should not match whitespace-only caller UA against any group', function () {
		var contents = [
			'user-agent: *',
			'disallow: /all',

			'user-agent: /',
			'disallow: /slash'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed('http://www.example.com/all', '   '), false);
		assert.equal(robots.isAllowed('http://www.example.com/slash', '   '), true);
		assert.equal(robots.isAllowed('http://www.example.com/all', '\t\n'), false);
	});

	it('should support manually added rules', function () {
		var robots = robotsParser(
			'http://www.example.com/robots.txt',
			'User-agent: a\nUser-agent: b'
		);

		robots.addRule(['a', 'b'], '', false);
		assert.equal(robots.isAllowed('http://www.example.com/', 'a'), true);

		robots.addRule(['a', 'b'], '/private', false, 10);
		assert.equal(robots.isAllowed('http://www.example.com/private', 'a'), false);
		assert.equal(robots.isAllowed('http://www.example.com/private', 'b'), false);
		assert.equal(robots.getMatchingLineNumber('http://www.example.com/private', 'a'), 10);
	});

	it('should return the line number of the matching directive', function () {
		var contents = [
			'',
			'User-agent: *',
			'',
			'Disallow: /fish/',
			'Disallow: /test.html',
			'Allow: /fish/test.html',
			'Allow: /test.html',
			'',
			'User-agent: a',
			'allow: /',
			'',
			'User-agent: b',
			'disallow: /test',
			'disallow: /t*t',
			'',
			'User-agent: c',
			'Disallow: /fish*.php',
			'Allow: /fish/index.php'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.getMatchingLineNumber('http://www.example.com/fish'), -1);
		assert.equal(robots.getMatchingLineNumber('http://www.example.com/fish/test.html'), 6);
		assert.equal(robots.getMatchingLineNumber('http://www.example.com/Test.html'), -1);

		assert.equal(robots.getMatchingLineNumber('http://www.example.com/fish/index.php'), 4);
		assert.equal(robots.getMatchingLineNumber('http://www.example.com/fish/'), 4);
		assert.equal(robots.getMatchingLineNumber('http://www.example.com/test.html'), 7);

		assert.equal(robots.getMatchingLineNumber('http://www.example.com/test.html', 'a'), 10);

		assert.equal(robots.getMatchingLineNumber('http://www.example.com/fish.php', 'c'), 17);
		assert.equal(robots.getMatchingLineNumber('http://www.example.com/fish/index.php', 'c'), 18);
	});

	it('should handle large wildcards efficiently', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /' + '*'.repeat(2048) + '.html',
		].join('\n');

		var allowed = [
			'http://www.example.com/' + 'sub'.repeat(2048) + 'folder/index.php',
		];

		var disallowed = [
			'http://www.example.com/secret.html'
		];

		const start = Date.now();
		testRobots('http://www.eXample.com/robots.txt', contents, allowed, disallowed);
		const end = Date.now();

		// Should take less than 500 ms (high to allow for variableness of
		// machines running the test, should normally be much less)
		assert.ok((end - start) < timeLimit);
	});

	it('should handle a long pattern after a leading wildcard', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /*' + 'test123testing'.repeat(100)
		].join('\n');


		var allowed = [
			'http://www.example.com/' + 'test123testing'.repeat(99),
		];

		var disallowed = [
			'http://www.example.com/' + 'test123testing'.repeat(100000) + 'b',
			'http://www.example.com/b' + 'test123testing'.repeat(100000),
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should handle long repeating patterns', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /' + 'test123testing'.repeat(100) + '*' + 'test123testing'.repeat(100),
		].join('\n');


		var allowed = [
			'http://www.example.com/' + 'test123testing'.repeat(199),
		];

		var disallowed = [
			'http://www.example.com/' + 'test123testing'.repeat(100000) + 'b',
			'http://www.example.com/' + 'test123testing'.repeat(100) + 'x' + 'test123testing'.repeat(100),
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should not have N*M performance for large N or M', function () {
		const n = 100000;

		var contents = [
			'User-agent: *',
			'Disallow: /*' + 'a'.repeat(Math.floor(n / 2)) + 'b',
			'Disallow: /*b' + 'a'.repeat(Math.floor(n / 2)),
		].join('\n');


		var allowed = [
			'http://www.example.com/' + 'a'.repeat(n),
			'http://www.example.com/x' + 'a'.repeat(n),
			'http://www.example.com/' + 'x'.repeat(Math.floor(n / 2)) + 'x'+ 'a'.repeat(n/2),
		];

		var disallowed = [
			'http://www.example.com/' + 'a'.repeat(Math.floor(n / 2)) + 'b',
			'http://www.example.com/b' + 'a'.repeat(n),
		];

		const start = performance.now();
		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
		const end = performance.now();

		// Should take less than 500 ms (high to allow for variableness of
		// machines running the test, should normally be much less)
		assert.ok((end - start) < timeLimit);
	});

	it('should not have N*M performance for large N or M with wildcards', function () {
		const n = 100000;

		var contents = [
			'User-agent: *',
			'Disallow: /' + 'a*'.repeat(Math.floor(n / 2)) + 'b',
			'Disallow: /b' + 'a*'.repeat(Math.floor(n / 2)),
		].join('\n');


		var allowed = [
			'http://www.example.com/' + 'a'.repeat(n),
		];

		var disallowed = [
			'http://www.example.com/' + 'a'.repeat(Math.floor(n / 2)) + 'b',
			'http://www.example.com/b' + 'a'.repeat(n),
		];

		const start = performance.now();
		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
		const end = performance.now();

		// Should take less than 500 ms (high to allow for variableness of
		// machines running the test, should normally be much less)
		assert.ok((end - start) < timeLimit);
	});

	it('should not have N*M performance for a group with many UAs and rules', function () {
		// This is a test of the size of the parsed result as well as the time:
		// N*M rules would be 4 million and take hundreds of MB
		const n = 2000;
		const names = Array.from({ length: n }, function (_, i) {
			return 'bot-' + i.toString(2).replace(/0/g, 'a').replace(/1/g, 'b');
		});

		const start = performance.now();
		[names, Array(n).fill('bot')].forEach(function (names) {
			var contents = names.map((name) => 'User-agent: ' + name)
				.concat(Array(n).fill('Allow: /a'), 'Disallow: /b')
				.join('\n');
			var robots = robotsParser('http://www.example.com/robots.txt', contents);

			assert.equal(robots.isAllowed('http://www.example.com/b', names[0]), false);
			assert.equal(robots.isAllowed('http://www.example.com/b', names[n - 1]), false);
			assert.equal(robots.isAllowed('http://www.example.com/b', 'other'), true);
		});
		const end = performance.now();

		assert.ok((end - start) < 500);
	});

	it('should not have N*M performance for a group with many UAs and crawl-delays', function () {
		const n = 10000;
		const contents = Array.from({ length: n }, function (_, i) {
			return 'User-agent: bot-' + i.toString(2).replace(/0/g, 'a').replace(/1/g, 'b');
		}).concat(Array(n).fill('Crawl-delay: 1'), 'Crawl-delay: 2', 'Crawl-delay: x').join('\n');

		const start = performance.now();
		const robots = robotsParser('http://www.example.com/robots.txt', contents);
		assert.equal(robots.getCrawlDelay('bot-a'), 2);
		const end = performance.now();

		assert.ok((end - start) < 500);
	});

	it('should find matches in long paths that the bad character shift could skip', function () {
		// Forces the Boyer-Moore path in indexOf() (part length >= 10 and
		// part length * path length >= 500000). The only run of 10 a's starts
		// right after the mismatched 'b', which the old bad character shift
		// of m skipped over.
		var contents = [
			'User-agent: *',
			'Disallow: /*aaaaaaaaaa'
		].join('\n');

		var allowed = [
			'http://www.example.com/b' + 'a'.repeat(9) + 'c'.repeat(100000)
		];

		var disallowed = [
			'http://www.example.com/b' + 'a'.repeat(10) + 'c'.repeat(100000)
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should honor given port number', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\n');

		var allowed = [
			'http://www.example.com:8080/fish',
			'http://www.example.com:8080/Test.html'
		];

		var disallowed = [
			'http://www.example.com/fish',
			'http://www.example.com/Test.html',
			'http://www.example.com:80/fish',
			'http://www.example.com:80/Test.html'
		];

		testRobots('http://www.example.com:8080/robots.txt', contents, allowed, disallowed);
	});

	it('should default to port 80 for http: if no port given', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\n');

		var allowed = [
			'http://www.example.com:80/fish',
			'http://www.example.com:80/Test.html'
		];

		var disallowed = [
			'http://www.example.com:443/fish',
			'http://www.example.com:443/Test.html',
			'http://www.example.com:80/fish/index.php',
			'http://www.example.com:80/fish/',
			'http://www.example.com:80/test.html'
		];

		testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should default to port 443 for https: if no port given', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /fish/',
			'Disallow: /test.html'
		].join('\n');

		var allowed = [
			'https://www.example.com:443/fish',
			'https://www.example.com:443/Test.html',
			'https://www.example.com/fish',
			'https://www.example.com/Test.html'
		];

		var disallowed = [
			'http://www.example.com:80/fish',
			'http://www.example.com:80/Test.html',
			'http://www.example.com:443/fish/index.php',
			'http://www.example.com:443/fish/',
			'http://www.example.com:443/test.html'
		];

		testRobots('https://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should not be disallowed when wildcard is used in explicit mode', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /',
		].join('\n')

		var url = 'https://www.example.com/hello'
		var userAgent = 'SomeBot';
		var robots = robotsParser(url, contents);

		assert.equal(robots.isExplicitlyDisallowed(url, userAgent), false)
	});

	it('should be disallowed when user agent equal robots rule in explicit mode', function () {
		var contents = [
			'User-agent: SomeBot',
			'Disallow: /',
		].join('\n')

		var url = 'https://www.example.com/hello'
		var userAgent = 'SomeBot';
		var robots = robotsParser(url, contents);
		
		assert.equal(robots.isExplicitlyDisallowed(url, userAgent), true)
	});

	it('should return undefined when given an invalid URL in explicit mode', function () {
		var contents = [
			'User-agent: SomeBot',
			'Disallow: /',
		].join('\n')

		var url = 'https://www.example.com/hello'
		var userAgent = 'SomeBot';
		var robots = robotsParser('http://example.com', contents);
		
		assert.equal(robots.isExplicitlyDisallowed(url, userAgent), undefined)
	});

	it('should return false when no matching rule specified calling isDisallowed()', function () {
		var contents = [
			'User-agent: OtherBot',
			'Disallow: /',
		].join('\n')

		var url = 'https://example.com/hello'
		var userAgent = 'SomeBot';
		var robots = robotsParser('https://example.com', contents);
		
		assert.equal(robots.isDisallowed(url, userAgent), false)
	});

	it('should ignore content beyond the 2 MiB parsing limit', function () {
        var contents = [
                'User-agent: *',
                'Disallow: /within-limit',
                '#' + 'a'.repeat(2097152),
                'Disallow: /beyond-limit'
        ].join('\n');

		var allowed = [
			'http://www.example.com/beyond-limit'
		];

		var disallowed = [
			'http://www.example.com/within-limit'
		];

        testRobots('http://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should ignore a line that is cut off by the 2 MiB parsing limit', function () {
		var limit = 2097152;
		var start = 'User-agent: *\nDisallow: /within-limit\n#';

		['\n', '\r', '\r\n'].forEach(function (newline) {
			// The limit is right after the / of the last rule
			var end = newline + 'Disallow: /';
			var padding = 'a'.repeat(limit - start.length - end.length);
			var contents = start + padding + end;

			testRobots(
				'http://www.example.com/robots.txt',
				contents + 'private',
				['http://www.example.com/public'],
				['http://www.example.com/within-limit']
			);

			// The last line isn't cut off if it ends at the limit
			testRobots(
				'http://www.example.com/robots.txt',
				contents + newline + 'Allow: /public',
				[],
				['http://www.example.com/public']
			);
		});
	});

	it('should implicitly allow robots.txt URLs', function () {
		var contents = [
			'User-agent: *',
			'Disallow: /robots.txt',
		].join('\n');

		var allowed = [
			'https://www.example.com/robots.txt',
		];
		
		// The spec says /robots.txt URI is implicitly allowed so assuming that
		// is strict and doesn't include query strings
		var disallowed = [
			'https://www.example.com/robots.txt?testing=123',
			'https://www.example.com/robots.txt/something',
			'https://www.example.com/robots.txts'
		];

		testRobots('https://www.example.com/robots.txt', contents, allowed, disallowed);
	});

	it('should start a new group after rules even if other records follow them', function () {
		['Sitemap: http://www.example.com/sitemap.xml', 'Crawl-delay: 1', 'Host: www.example.com', 'Foo: bar'].forEach(function (record) {
			var contents = [
				'User-agent: a',
				'Allow: /fish',
				record,
				'User-agent: b',
				'Disallow: /'
			].join('\n');

			var robots = robotsParser('http://www.example.com/robots.txt', contents);

			assert.equal(robots.isAllowed('http://www.example.com/test.html', 'a'), true, record);
			assert.equal(robots.isAllowed('http://www.example.com/test.html', 'b'), false, record);
		});
	});

	it('should not end a group of user-agent lines on other records', function () {
		var contents = [
			'User-agent: a',
			'Sitemap: http://www.example.com/sitemap.xml',
			'User-agent: b',
			'Disallow: /'
		].join('\n');

		var robots = robotsParser('http://www.example.com/robots.txt', contents);

		assert.equal(robots.isAllowed('http://www.example.com/test.html', 'a'), false);
		assert.equal(robots.isAllowed('http://www.example.com/test.html', 'b'), false);
	});

	it('should pass rfc9309-test-vectors.json tests', function () {
		const file = new URL('./rfc9309-test-vectors.json', import.meta.url)
		const testVectors = JSON.parse(fs.readFileSync(file, 'utf8'));

		testVectors.vectors.forEach(vector => {
			const robots = robotsParser('http://www.example.com/robots.txt', vector.robots_txt);
			const result = robots.isAllowed('http://www.example.com' + vector.path, vector.user_agent);
			const expected = vector.expected === "allowed";

			assert.equal(result, expected, `should pass test id "${vector.id}"`);
		});
	});
});

# Robots Parser [![NPM downloads](https://img.shields.io/npm/dm/robots-parser)](https://www.npmjs.com/package/robots-parser) [![DeepScan grade](https://deepscan.io/api/teams/457/projects/16277/branches/344939/badge/grade.svg)](https://deepscan.io/dashboard#view=project&tid=457&pid=16277&bid=344939) [![GitHub license](https://img.shields.io/github/license/samclarke/robots-parser.svg)](https://github.com/samclarke/robots-parser/blob/master/LICENSE.md) [![Coverage Status](https://coveralls.io/repos/github/samclarke/robots-parser/badge.svg?branch=master)](https://coveralls.io/github/samclarke/robots-parser?branch=master)

A robots.txt parser which aims to be complaint with the [RFC 9309 specification](https://datatracker.ietf.org/doc/html/rfc9309).

The parser currently supports:

-   User-agent:
-   Allow:
-   Disallow (with explicit mode support):
-   Sitemap:
-   Crawl-delay:
-   Host:
-   Paths with wildcards (\*) and EOL matching ($)

## Installation

Via NPM:

    npm install robots-parser

or via Yarn:

    yarn add robots-parser

## Usage

```js
var robotsParser = require('robots-parser');

var robots = robotsParser('http://www.example.com/robots.txt', [
	'User-agent: *',
	'Disallow: /dir/',
	'Disallow: /test.html',
	'Allow: /dir/test.html',
	'Allow: /test.html',
	'Crawl-delay: 1',
	'Sitemap: http://example.com/sitemap.xml',
	'Host: example.com'
].join('\n'));

robots.isAllowed('http://www.example.com/test.html', 'Sams-Bot/1.0'); // true
robots.isAllowed('http://www.example.com/dir/test.html', 'Sams-Bot/1.0'); // true
robots.isDisallowed('http://www.example.com/dir/test2.html', 'Sams-Bot/1.0'); // true
robots.isExplicitlyDisallowed('http://www.example.com/dir/test2.html', 'Sams-Bot/1.0'); // false
robots.getCrawlDelay('Sams-Bot/1.0'); // 1
robots.getSitemaps(); // ['http://example.com/sitemap.xml']
robots.getPreferredHost(); // example.com
```

### isAllowed(url, [ua])

**boolean or undefined**

Returns true if crawling the specified URL is allowed for the specified user-agent.

This will return `undefined` if the URL isn't valid for this robots.txt.

### isDisallowed(url, [ua])

> **Deprecated since 3.1.3:** Use `!isAllowed(url, ua)` instead.

**boolean or undefined**

Returns true if crawling the specified URL is not allowed for the specified user-agent.

This will return `undefined` if the URL isn't valid for this robots.txt.

### isExplicitlyDisallowed(url, ua)

**boolean or undefined**

> [!CAUTION]
> This is not part of the robots.txt specification and should only be used with
> the websites owners permission.
> This method is only intended for special purposes where a user-agent shouldn't
> fallback to matching against global (*) rules.
>
> An example of this behaviour is [Google AdsBot](https://developers.google.com/search/docs/crawling-indexing/google-special-case-crawlers)
> which must be explicitly excluded. This is done with the website owners permission.

Returns trues if explicitly disallowed for the specified user agent (User Agent wildcards are discarded).

This will return undefined if the URL is not valid for this robots.txt file.

### getMatchingLineNumber(url, [ua])

**number or undefined**

Returns the line number of the matching directive for the specified URL and user-agent if any.

Line numbers start at 1 and go up (1-based indexing).

Returns -1 if there is no matching directive. If a rule is manually added without a lineNumber then this will return undefined for that rule.

### getCrawlDelay([ua])

**number or undefined**

Returns the number of seconds the specified user-agent should wait between requests.

Returns undefined if no crawl delay has been specified for this user-agent.

### getSitemaps()

**array**

Returns an array of sitemap URLs specified by the `sitemap:` directive.

### getPreferredHost()

**string or null**

Returns the preferred host name specified by the `host:` directive or null if there isn't one.

# Changes

## Version 3.1.2

-   Fixed bug with non-encoded special characters in `allow` and `disallow` paths, and now handles non-encoded spaces inside paths.
    &ndash; Thanks to @bardrop for reporting and fixing.

## Version 3.1.1

-   Fixed bug from 3.1.0 with sitemap, crawl-delay, host and unknown directives not terminating groups.
    &ndash; Thanks to @bardrop for reporting and fixing.

## Version 3.1.0

-   Updated README to point to RFC 9309 instead of the draft specification.
    &ndash; Thanks to @joepie91 for reporting.
-   Fixed CommonJS export type in typescript definitions.
    &ndash; Thanks to @markedwards for fixing.
-   Added `isExplicitlyDisallowed()` method.
    &ndash; Thanks to @AuDigent for implementing.
-   Fixed grouping to match RFC 9309 by not treating non-standard directives like crawl-delay as terminating a group.
    &ndash; Thanks to @bensynapse for reporting.
-   Fixed URL encoded path handling to match RFC 9309.
    &ndash; Thanks to @bensynapse for reporting.
-   Fixed bug with /robots.txt not being implicitly allowed as required by RFC 9309.
    &ndash; Thanks to @bensynapse for reporting.
-   Fixed bug with user-agent not followed by any directives not creating new group.
    &ndash; Thanks to @bensynapse for reporting.
-   Added Synapse rfc9309-test-vectors.json tests.

    RFC 9309 test vectors by Synapse, https://synapsereality.io/open-source/answer-crawler-check/rfc9309-test-vectors/, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
-   Fixed user-agent to be more restrictive in what it accepts as a name to match RFC 9309.
-   Added parsing limit of 2097152 characters.
-   Changed the matching algorithm to a linear `O(N)` instead of `O(M*N)` worst case.

    The previous matching algorithm was one from google/robotstxt which was used to ensure compatibility with any edge cases. This new algorithm should be fully compatible.

    &ndash; Thanks to @EQSTLab for reporting.

### Version 3.0.1

-   Fixed bug with `https:` URLs defaulting to port `80` instead of `443` if no port is specified.
    Thanks to @dskvr for reporting

    This affects comparing URLs with the default HTTPs port to URLs without it. 
    For example, comparing `https://example.com/` to `https://example.com:443/` or vice versa.

    They should be treated as equivalent but weren't due to the incorrect port
    being used for `https:`.

### Version 3.0.0

-   Changed to using global URL object instead of importing. &ndash; Thanks to @brendankenny

### Version 2.4.0:

-   Added Typescript definitions  
    &ndash; Thanks to @danhab99 for creating
-   Added SECURITY.md policy and CodeQL scanning

### Version 2.3.0:

-   Fixed bug where if the user-agent passed to `isAllowed()` / `isDisallowed()` is called "constructor" it would throw an error.
-   Added support for relative URLs. This does not affect the default behavior so can safely be upgraded.

    Relative matching is only allowed if both the robots.txt URL and the URLs being checked are relative.

    For example:

    ```js
    var robots = robotsParser('/robots.txt', [
        'User-agent: *',
        'Disallow: /dir/',
        'Disallow: /test.html',
        'Allow: /dir/test.html',
        'Allow: /test.html'
    ].join('\n'));

    robots.isAllowed('/test.html', 'Sams-Bot/1.0'); // false
    robots.isAllowed('/dir/test.html', 'Sams-Bot/1.0'); // true
    robots.isDisallowed('/dir/test2.html', 'Sams-Bot/1.0'); // true
    ```

### Version 2.2.0:

-   Fixed bug that with matching wildcard patterns with some URLs
    &ndash; Thanks to @ckylape for reporting and fixing
-   Changed matching algorithm to match Google's implementation in google/robotstxt
-   Changed order of precedence to match current spec

### Version 2.1.1:

-   Fix bug that could be used to causing rule checking to take a long time
    &ndash; Thanks to @andeanfog

### Version 2.1.0:

-   Removed use of punycode module API's as new URL API handles it
-   Improved test coverage
-   Added tests for percent encoded paths and improved support
-   Added `getMatchingLineNumber()` method
-   Fixed bug with comments on same line as directive

### Version 2.0.0:

This release is not 100% backwards compatible as it now uses the new URL APIs which are not supported in Node < 7.

-   Update code to not use deprecated URL module API's.
    &ndash; Thanks to @kdzwinel

### Version 1.0.2:

-   Fixed error caused by invalid URLs missing the protocol.

### Version 1.0.1:

-   Fixed bug with the "user-agent" rule being treated as case sensitive.
    &ndash; Thanks to @brendonboshell
-   Improved test coverage.
    &ndash; Thanks to @schornio

### Version 1.0.0:

-   Initial release.

# License

    The MIT License (MIT)

    Copyright (c) 2014 Sam Clarke

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in
    all copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
    THE SOFTWARE.

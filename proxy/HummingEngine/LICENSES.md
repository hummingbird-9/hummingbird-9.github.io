# HummingEngine licensing and ownership

Original HummingEngine application code and original interface materials created by humming[bird]Tech are covered by the **HummingbirdTech Restricted Use License (HRUL) v1.2** in [LICENSE](LICENSE). This is not an open-source license. Source may be downloaded, forked, edited, improved, and privately tested. Public source-only repositories are allowed with prominent credit. Public deployment and Web-Deployable Artifacts require prior written permission. Qualifying offline/local-use builds, installers, executables, and binaries may be distributed with this license and prominent credit if they cannot be deployed as a website or public service as distributed. Commercial or organizational use still requires prior written permission.

## Covered original HummingEngine work

HRUL applies to the original HummingEngine application shell and implementation authored by humming[bird]Tech, including the original:
- application structure, tab and browser interface, UI behavior and rendering integration;
- `app.js`, `index.html`, `repair.html`, and `style.css`;
- original files in `src/` and `scripts/`;
- service-worker and routing integration code, build/deployment configuration, and original user-interface assets;
- corresponding copies of those original files in `public/`, except for excluded third-party materials below.

The license covers only the original contribution owned by humming[bird]Tech, not upstream components used by the application.

## Excluded third-party material

The following remain under their own licenses and are not relicensed by HRUL:

- `static/` and `public/static/`, including the upstream static bundle and files with their own license or attribution notices;
- Scramjet, Scramjet 2, BareMux, libcurl transport, Epoxy transport, Wisp, and other upstream libraries or engines;
- npm and Python dependencies declared in `package.json` and `v2/package.json`, including Fastify, WebSocket packages, and their transitive dependencies;
- any other file carrying a separate copyright notice, upstream license, or third-party attribution.

In particular, preserve `static/LICENSE` and `static/README.md`. The existence of HummingEngine's original application shell around these dependencies does not transfer ownership of those dependencies to humming[bird]Tech.

## Credit and permission

Any public source-only fork must carry prominent credit near the top of its README. Any permitted offline/local-use build must include the license and third-party notices and show prominent attribution in its About/Credits screen or, if none exists, in first-launch information or documentation supplied with the download. Any public deployment authorized in writing must carry a prominent, readable credit on each user-facing page or screen containing the authorized material:

> Contains material from HummingEngine by humming[bird]Tech, used with written permission.

The credit must link to https://ghp.hummingbird.rf.gd/ and must not be hidden in source comments, collapsed menus, hover states, or an obscure credits page. Credit alone does not grant permission. Read [LICENSE](LICENSE) for the complete terms.

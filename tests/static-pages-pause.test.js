'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('automatic Pages publishing stays paused; manual design publication requires explicit consent',()=>{
 const pages=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');
 const triggers=pages.split(/^permissions:/m)[0];
 assert.doesNotMatch(triggers,/^\s{2}(push|schedule|pull_request):/m);
 assert.match(triggers,/^\s{2}workflow_dispatch:/m);
 assert.match(pages,/github.event_name == 'workflow_dispatch' && inputs.publish_design == true && github.ref == 'refs\/heads\/arena\/a262726e-giochi-playcombo'/);
 assert.match(pages,/default: false/);
 assert.match(pages,/cp docs\/design\/game9k-design-review.html _site\/designconfirm.html/);
 assert.match(pages,/cmp docs\/design\/game9k-design-review.html _site\/designconfirm.html/);
 assert.match(pages,/actions\/deploy-pages@/);
 const catalog=fs.readFileSync(path.join(__dirname,'../.github/workflows/catalog-maintenance.yml'),'utf8');
 assert.match(catalog,/^\s{2}schedule:/m);
});

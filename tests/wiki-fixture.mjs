// Minimal synthetic Vector semantics, not a copy of Wikipedia content.
export const wikiFixture=`<!doctype html><html><head><style>
.vector-dropdown-content { visibility:hidden;position:absolute;background:white;z-index:2 }
.vector-dropdown-checkbox:checked ~ .vector-dropdown-content {visibility:visible}
.vector-dropdown-checkbox {opacity:0;position:absolute;width:30px;height:30px}
.vector-dropdown-label {display:inline-block;padding:8px;border:1px solid}
#vector-main-menu-dropdown,#vector-page-tools-dropdown {display:inline-block;margin:8px}
</style></head><body>
<div id="vector-main-menu-dropdown"><input type="checkbox" role="button" aria-haspopup="true" aria-label="Main menu" class="vector-dropdown-checkbox" id="vector-main-menu-dropdown-checkbox">
<label class="vector-dropdown-label" id="vector-main-menu-dropdown-label" for="vector-main-menu-dropdown-checkbox" aria-hidden="true">Main menu</label>
<div class="vector-dropdown-content"><ul><li><a href="/wiki/Main_Page">Main page</a></li><li><a href="/wiki/Help:Contents">Help</a></li><li><a href="/wiki/Wikipedia:Contents">Contents</a></li><li><a href="/wiki/Wikipedia:About">About Wikipedia</a></li><li><a href="/wiki/Wikipedia:Contact_us">Contact us</a></li><li><a href="/wiki/Portal:Current_events">Current events</a></li><li><a href="/wiki/Special:Random">Random article</a></li><li><a href="/wiki/Wikipedia:File_upload_wizard">Upload file</a></li></ul></div></div>
<div id="vector-page-tools-dropdown"><input type="checkbox" role="button" aria-haspopup="true" aria-label="Tools" class="vector-dropdown-checkbox" id="vector-page-tools-dropdown-checkbox">
<label class="vector-dropdown-label" id="vector-page-tools-dropdown-label" for="vector-page-tools-dropdown-checkbox" aria-hidden="true">Tools</label>
<div class="vector-dropdown-content"><ul><li id="ca-history-more"><a href="/w/index.php?title=PRIVATE_ARTICLE&action=history">View history</a></li><li id="ca-viewsource-more"><a title="This page is protected.&#10;You can view its source [alt-e]" href="/w/index.php?title=PRIVATE_ARTICLE&action=edit">View source</a></li><li id="t-info"><a href="/w/index.php?title=PRIVATE_ARTICLE&action=info">Page information</a></li><li id="t-whatlinkshere"><a href="/wiki/Special:WhatLinksHere/PRIVATE_ARTICLE">What links here</a></li><li id="t-recentchangeslinked"><a href="/wiki/Special:RecentChangesLinked/PRIVATE_ARTICLE">Related changes</a></li><li id="t-permalink"><a href="/w/index.php?title=PRIVATE_ARTICLE&oldid=123456">Permanent link</a></li></ul></div></div>
<div id="p-views"><ul><li id="ca-view"><a href="/wiki/Main_Page">Read</a></li><li id="ca-history"><a href="/w/index.php?title=PRIVATE_ARTICLE&action=history">View history</a></li><li id="ca-viewsource"><a title="This page is protected.&#10;You can view its source [alt-e]" href="/w/index.php?title=PRIVATE_ARTICLE&action=edit">View source</a></li></ul></div>
<div id="p-namespaces"><a href="/wiki/Main_Page">Main Page</a></div>
<form><label><input type="checkbox" name="PRIVATE_CHECKBOX">Private setting</label><a href="/wiki/Help:Contents">Help</a></form>
<script>for(const el of document.querySelectorAll('.vector-dropdown-checkbox')) el.addEventListener('change',()=>el.setAttribute('aria-expanded',String(el.checked)));</script>
</body></html>`;
export const menuId=kind=>`vector-${kind==='main'?'main-menu':'page-tools'}-dropdown-checkbox`;

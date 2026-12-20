
(function(){
 const nav=[['Home','index.html'],['Classic Home','legacy-home.html'],['Templates','templates.html'],['ST AI','ai.html'],['Pricing','pricing.html'],['About','about.html'],['Trust','trust.html'],['Support','contact.html']];
 const path=location.pathname.split('/').pop()||'index.html';
 const header=`<header class="pro-header"><a class="pro-brand" href="index.html"><img src="images/logo-emblem.png" alt="ST logo"><span><strong>ST TEMPLATE WORLD</strong><small>Build something remarkable</small></span></a><nav class="pro-nav" aria-label="Main navigation">${nav.map(([n,u])=>`<a href="${u}" ${path===u?'aria-current="page"':''}>${n}</a>`).join('')}</nav><div class="pro-actions"><a class="pro-btn primary" href="templates.html">Explore <i class="fa-solid fa-arrow-right"></i></a></div></header>`;
 const footer=`<footer class="pro-footer"><div class="pro-shell pro-footer-inner"><div><strong style="color:#f4f7ff">ST TEMPLATE WORLD PRO</strong><div style="margin-top:6px">A creative platform for better digital experiences.</div></div><nav class="pro-footer-links"><a href="about.html">About</a><a href="legacy-home.html">Classic Home</a><a href="trust.html">Trust & Safety</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="contact.html">Support</a></nav><div>© <span id="proYear"></span> ST Template World</div></div></footer>`;
 document.querySelectorAll('[data-pro-header]').forEach(el=>el.innerHTML=header);
 document.querySelectorAll('[data-pro-footer]').forEach(el=>el.innerHTML=footer);
 const y=document.getElementById('proYear');if(y)y.textContent=new Date().getFullYear();
})();

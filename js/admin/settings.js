window.STAdminSettings={init(){const o=document.getElementById('adminSignOutBtn');if(o)o.onclick=()=>window.STCloud.signOut().then(()=>location.href='admin-login.html')}};

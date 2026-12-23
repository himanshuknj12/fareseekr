/* Google tag: loads only when GTAG_ID is set, and honours Global Privacy Control */
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
if(CFG.gtag&&!navigator.globalPrivacyControl){const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(CFG.gtag);document.head.append(s);gtag('js',new Date());gtag('config',CFG.gtag)}
const track=(n,p={},conv)=>{if(!CFG.gtag||navigator.globalPrivacyControl)return;gtag('event',n,p);if(conv)gtag('event','conversion',{send_to:conv})};
document.addEventListener('click',e=>{const c=e.target.closest('[data-call]'),b=e.target.closest('[data-book]');if(c)track('phone_click',{place:c.dataset.call},CFG.callConv);if(b)track('book_click',{type:b.dataset.book},CFG.bookConv)});

/* v123 (Pedro): the tab icon is set again from the script when the page opens, as a PNG.
   Chrome can keep an old globe for a local file; a fresh icon link after load replaces it. */
(function tabIcon(){
  try{
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
    x.fillStyle='#3d6fd6';x.beginPath();
    if(x.roundRect)x.roundRect(4,4,56,56,16);else x.rect(4,4,56,56);
    x.fill();x.strokeStyle='#fff';x.lineWidth=7;x.lineCap='round';x.lineJoin='round';
    x.beginPath();x.moveTo(19,33);x.lineTo(28,42);x.lineTo(46,22);x.stroke();
    const png=c.toDataURL('image/png');
    const head=document.head||document.getElementsByTagName('head')[0];
    document.querySelectorAll('link[rel~="icon"]').forEach(l=>l.remove());
    const l=document.createElement('link');l.rel='icon';l.type='image/png';l.href=png;head.appendChild(l);
  }catch(e){}
})();

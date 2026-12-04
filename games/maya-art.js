const M = {
  drawMaya(ctx, x, y, face, s, ph, air, mv, blink, wag) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * face, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#5b3b20';
    const cream = '#fff3df', gold = '#d49a4f', ear = '#b97d3a';
    const bob = (!air && mv) ? Math.abs(Math.sin(ph)) * 1.8 : 0;
    ctx.translate(0, -bob);
    const lo = air ? 0 : Math.sin(ph) * 4;
    const lift = air ? -2 : 0;

    /* tail plume */
    ctx.save();
    ctx.translate(-14, -19); ctx.rotate(-0.6 + Math.sin(wag) * 0.3);
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(0, -8, 5.5, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.ellipse(0, -13, 4, 5, 0, 0, 7); ctx.fill();
    ctx.restore();

    /* far legs */
    ctx.fillStyle = '#ead8b8';
    ctx.beginPath(); ctx.ellipse(-5 - lo, -4 + lift, 3.6, 5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(12 - lo, -4 + lift, 3.6, 5, 0, 0, 7); ctx.fill(); ctx.stroke();

    /* body */
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(-1, -13, 16, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.ellipse(-5, -17, 11, 4.5, -0.08, 0, 7); ctx.fill();
    ctx.fillStyle = cream;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(-12 + i * 6, -5.5, 3.4, 0, Math.PI); ctx.fill(); ctx.stroke();
    }

    /* near legs */
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(-10 + lo, -4 + lift, 3.8, 5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(7 + lo, -4 + lift, 3.8, 5, 0, 0, 7); ctx.fill(); ctx.stroke();

    /* head */
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.arc(14, -25, 9.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.ellipse(15, -31, 4.5, 2.2, 0.2, 0, 7); ctx.fill();

    /* eye */
    if (blink) {
      ctx.beginPath(); ctx.moveTo(15, -26); ctx.lineTo(19, -26); ctx.stroke();
    } else {
      ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(17, -26, 2.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(17.7, -26.8, 0.8, 0, 7); ctx.fill();
    }

    /* muzzle + nose */
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(21, -22, 5.5, 4, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b1210';
    ctx.beginPath(); ctx.ellipse(25, -23.2, 2.4, 1.9, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(23, -20.3); ctx.quadraticCurveTo(21, -19, 19, -20.2); ctx.stroke();
    if (mv || air) {
      ctx.fillStyle = '#ff8fa3';
      ctx.beginPath(); ctx.ellipse(21.5, -18, 1.9, 2.8, 0, 0, 7); ctx.fill();
    }

    /* beard */
    ctx.fillStyle = cream;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(16.5 + i * 3.2, -17.5, 2.5, 0, Math.PI); ctx.fill(); ctx.stroke();
    }

    /* near ear */
    ctx.save();
    ctx.translate(10, -27); ctx.rotate(0.12 + (air ? -0.35 : 0) + (mv ? Math.sin(ph * 2) * 0.1 : 0));
    ctx.fillStyle = ear;
    ctx.beginPath(); ctx.ellipse(0, 7, 4.6, 9.5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();

    /* topknot with bow */
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(14, -40, 2.8, 4.2, 0.15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8465f';
    ctx.beginPath(); ctx.moveTo(13.5, -35); ctx.lineTo(7, -39); ctx.lineTo(7, -31); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13.5, -35); ctx.lineTo(20, -39); ctx.lineTo(20, -31); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c1273f';
    ctx.beginPath(); ctx.arc(13.5, -35, 2.2, 0, 7); ctx.fill();
    ctx.restore();
  }
};
(function(){
  const cv = document.getElementById('hero'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, GY = 196;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bone(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.fillStyle='#fffdf6';ctx.strokeStyle='#8a6d3b';ctx.lineWidth=1.5;
    [[-8,-3],[-8,3],[8,-3],[8,3]].forEach(q=>{ctx.beginPath();ctx.arc(q[0],q[1],3.3,0,7);ctx.fill();ctx.stroke();});
    ctx.fillRect(-9,-2.5,18,5);ctx.restore();}
  function cloud(x,y,s){ctx.fillStyle='rgba(255,255,255,.94)';ctx.beginPath();ctx.arc(x,y,20*s,0,7);ctx.arc(x+26*s,y-10*s,26*s,0,7);ctx.arc(x+56*s,y,20*s,0,7);ctx.arc(x+28*s,y+6*s,22*s,0,7);ctx.fill();}
  function hill(off,period,col,ry,y0){ctx.fillStyle=col;const o=off%period;for(let i=-1;i<Math.ceil(W/period)+2;i++){ctx.beginPath();ctx.ellipse(i*period-o+period/2,y0,period*.62,ry,0,Math.PI,0);ctx.fill();}}
  function frame(t){
    const d = reduce ? 0 : t*0.12;
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#6fc3ff');g.addColorStop(.75,'#cdeeff');g.addColorStop(1,'#eaf8ff');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,244,176,.35)';ctx.beginPath();ctx.arc(560,52,38,0,7);ctx.fill();
    ctx.fillStyle='#fff3a8';ctx.beginPath();ctx.arc(560,52,22,0,7);ctx.fill();
    for(let i=0;i<3;i++){const cx=((((i*260+40-d*.15)%900)+900)%900)-160;cloud(cx,44+(i%2)*34,.7+(i%3)*.12);}
    hill(d*.25,420,'#a9e29a',84,GY+8);
    hill(d*.5,300,'#86cf74',48,GY+8);
    ctx.fillStyle='#b97a45';ctx.fillRect(0,GY,W,H-GY);
    ctx.fillStyle='#4fb344';ctx.fillRect(0,GY,W,12);ctx.fillStyle='#7be065';ctx.fillRect(0,GY,W,4);
    ctx.fillStyle='#a2653a';for(let i=0;i<14;i++){const x=((((i*90-d*1.4)%1260)+1260)%1260)-60;ctx.fillRect(x,GY+18+(i%2)*14,12,4);}
    for(let i=0;i<5;i++){const x=((((i*190+120-d*1.4)%950)+950)%950)-60;bone(x,GY-92-Math.sin(t*.004+i)*7-(i%2)*22,-.6+Math.sin(t*.003+i)*.25);}
    const ph = reduce ? 0.6 : t*0.016, hop = reduce ? 0 : Math.max(0,Math.sin(t*0.0035))*0;
    M.drawMaya(ctx, 320, GY+2-hop, 1, 2.2, ph, false, !reduce, (t%3000)<140, reduce?0:t*0.012);
    if(!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

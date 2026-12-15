// Hero liquid: a big mercury-like glob rendered with a raymarched metaball shader (raw WebGL2).
// Moving the pointer across it knocks droplets loose; they drift in low gravity, bounce off the hero's edges,
// and are pulled back in and reabsorbed.
(function () {
    var hero = document.querySelector('.hero');
    var canvas = hero && hero.querySelector('.hero-liquid');
    if (!canvas) return;
    var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) { canvas.style.display = 'none'; return; }

    var N = 14;
    var VS = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
    var FS = [
        '#version 300 es',
        'precision highp float;',
        'uniform vec2 uRes; uniform float uTime, uAmp, uAspect;',
        'uniform vec4 uGlob; uniform vec4 uDrops[' + N + ']; uniform vec4 uDropD[' + N + ']; uniform mat3 uRot;',
        'out vec4 outColor;',
        'float smin(float a,float b,float k){float h=max(k-abs(a-b),0.0)/k;return min(a,b)-h*h*k*0.25;}',
        'float wob(vec3 p){float t=uTime;',
        '  return sin(p.x*2.3+t*.55+sin(p.y*1.7+t*.4))*sin(p.y*2.1-t*.5+p.z)*0.6+sin(p.z*2.7+p.x*1.3-t*.7)*0.4;}',
        'float sdEll(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.0)/max(k1,1e-4);}',
        'float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r;}',
        'float smax(float a,float b,float k){return -smin(-a,-b,k);}',
        'float skull(vec3 p){',                                   // unit-size skull, face toward +z, no lower jaw
        '  float d=sdEll(p-vec3(0.0,0.22,-0.05),vec3(0.80,0.84,0.94));',                       // cranium
        '  d=smin(d,sdEll(p-vec3(0.0,-0.46,0.30),vec3(0.42,0.40,0.46)),0.28);',                // upper face, tapering down
        '  vec3 pm=vec3(abs(p.x),p.y,p.z);',
        '  d=smin(d,length(pm-vec3(0.47,-0.20,0.50))-0.17,0.22);',                              // cheekbones
        '  d=smin(d,sdEll(pm-vec3(0.34,0.17,0.66),vec3(0.28,0.08,0.17)),0.14);',                // brow ridge
        '  vec3 e=pm-vec3(0.31,-0.05,0.80); e.xy=mat2(0.98,0.2,-0.2,0.98)*e.xy;',               // eye socket, slanted down toward the outside
        '  d=smax(d,-(sdRBox(e,vec3(0.075,0.085,0.30),0.115)),0.07);',
        '  float nose=smin(sdEll(p-vec3(0.0,-0.13,0.76),vec3(0.05,0.07,0.28)),sdEll(p-vec3(0.0,-0.29,0.74),vec3(0.115,0.10,0.28)),0.12);',
        '  d=smax(d,-nose,0.05);',                                                              // nose: tall inverted heart
        '  return d;}',
        'float dropSd(vec3 p,vec4 s,vec4 dd){vec3 q=p-s.xyz; float al=dot(q,dd.xyz); vec3 pe=q-dd.xyz*al; float S=dd.w;',
        '  vec3 q2=dd.xyz*(al/S)+pe*sqrt(S); return (length(q2)-s.w)/sqrt(max(S,1.0/S));}',
        'float map(vec3 p){',
        '  float s=uGlob.w*1.1;',
        '  vec3 lp=(p-uGlob.xyz)*uRot/s;',                                                      // world -> skull space
        '  float d=skull(lp)*s-uAmp*0.7*wob(p*1.2);',
        '  for(int i=0;i<' + N + ';i++){vec4 s2=uDrops[i]; if(s2.w>0.001) d=smin(d,dropSd(p,s2,uDropD[i]),0.22);}',
        '  return d;}',
        'vec3 nrm(vec3 p){vec2 k=vec2(1.0,-1.0)*0.0015;',
        '  return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}',
        'vec3 env(vec3 r){',
        '  float h=r.y*0.5+0.5;',
        '  vec3 c=mix(vec3(0.005,0.02,0.12),vec3(0.06,0.30,0.80),smoothstep(0.05,0.85,h));',
        '  c+=vec3(0.55,0.80,1.0)*smoothstep(0.10,0.0,abs(r.y-0.28)-0.03)*0.5;',   // horizon softbox
        '  c+=vec3(0.50,0.78,1.0)*smoothstep(0.10,0.0,abs(r.x+0.62)-0.02)*0.45;',     // side strip
        '  c+=vec3(0.45,0.70,1.0)*smoothstep(0.55,1.0,r.y)*0.45;',                   // sky
        '  return c;}',
        'void main(){',
        '  vec2 q=(gl_FragCoord.xy/uRes*2.0-1.0)*vec2(uAspect,1.0);',
        '  float near=length(q-uGlob.xy)-uGlob.w*1.2;',
        '  for(int i=0;i<' + N + ';i++){vec4 s=uDrops[i]; if(s.w>0.001) near=min(near,length(q-s.xy)-s.w*1.7);}',
        '  if(near>0.3){outColor=vec4(0.0);return;}',
        '  vec3 ro=vec3(q,1.6); vec3 rd=vec3(0.0,0.0,-1.0);',
        '  float t=0.0, dmin=1e9; vec3 pmin=ro; bool hit=false;',
        '  for(int i=0;i<40;i++){vec3 p=ro+rd*t; float d=map(p);',
        '    if(d<dmin){dmin=d;pmin=p;}',
        '    if(d<0.002){hit=true;pmin=p;break;}',
        '    t+=d*0.85; if(t>3.2) break;}',
        '  float px=2.0/uRes.y;',
        '  float alpha=hit?1.0:(1.0-smoothstep(0.0,2.0*px,dmin));',
        '  if(alpha<=0.0){outColor=vec4(0.0);return;}',
        '  vec3 n=nrm(pmin); vec3 v=rd; vec3 r=reflect(v,n);',
        '  float fres=pow(1.0-max(dot(n,-v),0.0),3.0);',
        '  float ao=clamp(map(pmin+n*0.3)/0.3,0.0,1.0);',
        '  vec3 col=(env(r)*0.92+fres*vec3(0.35,0.65,1.0)*0.45)*mix(0.08,1.0,ao*ao);',
        '  col+=pow(max(dot(r,normalize(vec3(-0.4,0.7,0.6))),0.0),70.0)*0.9;',
        '  outColor=vec4(col*alpha,alpha);}'
    ].join('\n');

    function compile(type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
        return s;
    }
    var vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { canvas.style.display = 'none'; return; }
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = 'none'; return; }
    gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
    var U = {};
    ['uRes', 'uTime', 'uAmp', 'uAspect', 'uGlob', 'uDrops', 'uDropD', 'uRot'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var small = window.matchMedia('(max-width: 700px)');
    var aspect = 1.7, W = 1, H = 1;
    function resize() {
        var w = hero.clientWidth, h = hero.clientHeight;
        if (!w || !h) return;
        var scale = Math.min(window.devicePixelRatio || 1, 1.5) * (small.matches ? 0.6 : 0.8);
        canvas.width = Math.max(2, Math.round(w * scale)); canvas.height = Math.max(2, Math.round(h * scale));
        gl.viewport(0, 0, canvas.width, canvas.height);
        aspect = w / h; W = w; H = h;
        if (reduce.matches || !running) draw();
    }

    // ---- simulation ----
    var R0 = 0.56, drops = [], i;
    for (i = 0; i < N; i++) drops.push({ wob: 0, ph: 0, S: 1, dx: 1, dy: 0, dz: 0, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, age: 0 });
    var wobble = 0, time = 0, spawnAcc = 0, yaw = 0, pitch = 0;
    var ptr = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, has: false };
    var buf = new Float32Array(N * 4), bufD = new Float32Array(N * 4);
    function rnd(a, b) { return a + Math.random() * (b - a); }

    function globR() {
        var vol = 0; drops.forEach(function (d) { if (d.on) vol += d.r * d.r * d.r; });
        return Math.cbrt(Math.max(R0 * R0 * R0 - 6 * vol, 0.05));
    }
    function spawn(R, dirx, diry, pvx, pvy, speed) {
        var d = null; for (i = 0; i < N; i++) if (!drops[i].on) { d = drops[i]; break; }
        if (!d) return false;
        var m = Math.hypot(dirx, diry) || 1; dirx /= m; diry /= m;
        d.on = true; d.age = 0; d.wob = 0.3; d.ph = rnd(0, 6.28); d.S = 1; d.dx = 1; d.dy = 0; d.dz = 0; d.r = rnd(0.045, 0.075) + Math.min(speed, 4) * 0.012 * Math.random();
        d.x = dirx * R * 0.97 + rnd(-0.03, 0.03); d.y = diry * R * 0.97 + rnd(-0.03, 0.03); d.z = rnd(-0.08, 0.15);
        var out = rnd(0.4, 0.8);
        d.vx = pvx * 0.25 + dirx * out + rnd(-0.1, 0.1); d.vy = pvy * 0.25 + diry * out + rnd(-0.1, 0.1); d.vz = rnd(-0.08, 0.08);
        wobble += 0.012;
        return true;
    }
    function step(dt) {
        time += dt;
        // the skull turns to look at the pointer (a slow idle look-around when there is none)
        var ty, tp;
        if (ptr.has) { ty = Math.max(-1, Math.min(1, ptr.x / 1.1)) * 0.65; tp = -Math.max(-1, Math.min(1, ptr.y / 0.8)) * 0.38; }
        else { ty = 0.35 * Math.sin(time * 0.3); tp = 0.08 * Math.sin(time * 0.23); }
        var f = 1 - Math.exp(-4.5 * dt); yaw += (ty - yaw) * f; pitch += (tp - pitch) * f;
        var R = globR();
        // pointer velocity (world units per second), smoothed
        if (ptr.has) {
            var ivx = (ptr.x - ptr.px) / dt, ivy = (ptr.y - ptr.py) / dt;
            ptr.vx += (ivx - ptr.vx) * 0.35; ptr.vy += (ivy - ptr.vy) * 0.35;
            ptr.px = ptr.x; ptr.py = ptr.y;
            var dist = Math.hypot(ptr.x, ptr.y), speed = Math.hypot(ptr.vx, ptr.vy);
            if (dist < R * 1.02 && speed > 0.5) {
                spawnAcc += Math.min(speed * 3.2, 16) * dt;
                while (spawnAcc >= 1) { spawnAcc -= 1; spawn(R, ptr.x + rnd(-0.1, 0.1), ptr.y + rnd(-0.1, 0.1), ptr.vx, ptr.vy, speed); }
                wobble += Math.min(speed, 4) * 0.0015 * dt * 60;
            }
        }
        var bx = aspect - 0.04, by = 1 - 0.04, bz = 0.38;
        drops.forEach(function (d) {
            if (!d.on) return;
            d.age += dt;
            var dx = -d.x, dy = -d.y, dz = -d.z, dist = Math.hypot(dx, dy, dz) || 1e-3;
            var a = (0.05 + 0.07 * d.age) / (dist * dist + 0.35);      // gentle pull toward the glob, stronger over time
            d.vx += dx / dist * a * dt; d.vy += dy / dist * a * dt; d.vz += dz / dist * a * dt;
            d.vy -= 0.05 * dt;                                         // low gravity
            d.vz += -d.z * 1.2 * dt;                                   // stay in the slab
            var drag = Math.exp(-0.25 * dt); d.vx *= drag; d.vy *= drag; d.vz *= drag;
            d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
            var lx = bx - d.r, ly = by - d.r;
            var hit = 0;
            if (d.x > lx) { d.x = lx; hit = Math.max(hit, Math.abs(d.vx)); d.vx *= -0.88; } else if (d.x < -lx) { d.x = -lx; hit = Math.max(hit, Math.abs(d.vx)); d.vx *= -0.88; }
            if (d.y > ly) { d.y = ly; hit = Math.max(hit, Math.abs(d.vy)); d.vy *= -0.88; } else if (d.y < -ly) { d.y = -ly; hit = Math.max(hit, Math.abs(d.vy)); d.vy *= -0.88; }
            if (d.z > bz) { d.z = bz; d.vz *= -0.7; } else if (d.z < -bz) { d.z = -bz; d.vz *= -0.7; }
            // fluid shape: stretch along the direction of travel, squash and jiggle on impact
            var sp = Math.hypot(d.vx, d.vy, d.vz);
            if (sp > 0.9) { var cl = 0.9 / sp; d.vx *= cl; d.vy *= cl; d.vz *= cl; sp = 0.9; }
            if (hit > 0.03) { d.wob = Math.min(d.wob + hit * 0.9, 0.55); d.ph = 0; }
            if (sp > 0.04) { d.dx += (d.vx / sp - d.dx) * 0.25; d.dy += (d.vy / sp - d.dy) * 0.25; d.dz += (d.vz / sp - d.dz) * 0.25; var dl = Math.hypot(d.dx, d.dy, d.dz) || 1; d.dx /= dl; d.dy /= dl; d.dz /= dl; }
            d.ph += dt * 9; d.wob *= Math.exp(-1.6 * dt);
            var tS = 1 + Math.min(sp * 0.55, 0.55) + d.wob * Math.cos(d.ph);
            d.S += (tS - d.S) * (1 - Math.exp(-14 * dt));
            if (d.age > 1.2 && dist < R + d.r * 0.2) { d.on = false; wobble += 0.04; }   // reabsorbed
        });
        wobble = Math.min(wobble, 0.10) * Math.exp(-2.4 * dt);
    }
    function draw() {
        var R = globR(), k = 0;
        var kd = 0;
        drops.forEach(function (d) {
            buf[k++] = d.x; buf[k++] = d.y; buf[k++] = d.z; buf[k++] = d.on ? d.r : 0;
            bufD[kd++] = d.dx; bufD[kd++] = d.dy; bufD[kd++] = d.dz; bufD[kd++] = Math.max(0.7, Math.min(1.9, d.S));
        });
        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform1f(U.uTime, reduce.matches ? 3.0 : time);
        gl.uniform1f(U.uAmp, 0.05 + wobble);
        gl.uniform1f(U.uAspect, aspect);
        var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        // M = Ry(yaw) * Rx(pitch), column-major (skull space -> world)
        gl.uniformMatrix3fv(U.uRot, false, [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]);
        gl.uniform4f(U.uGlob, 0, 0, 0, R);
        gl.uniform4fv(U.uDrops, buf); gl.uniform4fv(U.uDropD, bufD);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ---- pointer ----
    function toWorld(e) {
        var r = canvas.getBoundingClientRect();
        ptr.x = ((e.clientX - r.left) / r.width * 2 - 1) * aspect;
        ptr.y = -((e.clientY - r.top) / r.height * 2 - 1);
        if (!ptr.has) { ptr.px = ptr.x; ptr.py = ptr.y; ptr.vx = ptr.vy = 0; ptr.has = true; }
    }
    if (!reduce.matches) {
        // listen on the whole page so the skull keeps tracking over the fixed nav (and anywhere else in the window)
        document.addEventListener('pointermove', toWorld, { passive: true });
        document.documentElement.addEventListener('pointerleave', function () { ptr.has = false; ptr.vx = ptr.vy = 0; });
    }

    // ---- loop: runs only while the hero is on screen and the tab is visible ----
    var running = false, visible = true, last = 0;
    function frame(now) {
        if (!running) return;
        var dt = Math.min((now - last) / 1000, 0.05); last = now;
        if (dt > 0) step(dt);
        draw();
        requestAnimationFrame(frame);
    }
    function sync() {
        var want = !reduce.matches && visible && !document.hidden;
        if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
        else if (!want) { running = false; }
    }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }).observe(hero);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);
    canvas._liquid = { drops: drops, ptr: ptr, globR: globR };   // handle for debugging
    resize(); draw(); sync();
})();

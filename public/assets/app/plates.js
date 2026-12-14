// Two schematic views with the same viewport as the electrode targets.
const chest={V1:[145,170],V2:[175,170],V3:[199,186],V4:[223,202],V5:[252,202],V6:[281,202]};
const limbs={RA:[78,194],LA:[242,194],RL:[137,315],LL:[183,315]};
const ink='stroke="#8e6852" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round"';
const ribLines=[[90,58,99],[109,48,124],[132,39,154],[155,34,189],[185,31,222],[210,35,248],[228,42,270]].map(([y,x,z],i)=>{
 const d='M151 '+y+' C'+(125-i*2)+' '+(y-7)+' '+(x+25)+' '+(y-25+i)+' '+x+' '+z;
 return '<path d="'+d+'" stroke="#ac8a70" stroke-width="9"/><path d="'+d+'" stroke="url(#bone)" stroke-width="7.4"/><path d="'+d+'" stroke="#fffbf1" stroke-width="2"/>';
}).join('');
const chestView=`<defs>
<linearGradient id="skin"><stop stop-color="#e4c5ae"/><stop offset=".33" stop-color="#faedda"/><stop offset=".55" stop-color="#f4e4cf"/><stop offset="1" stop-color="#dfbea1"/></linearGradient>
<linearGradient id="bone" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e6d5b5"/><stop offset=".5" stop-color="#fff8e7"/><stop offset="1" stop-color="#f3dfbf"/></linearGradient>
<g id="ribs" fill="none" stroke-linecap="round">${ribLines}
<path d="M151 237 Q118 241 95 268 T52 296 M137 247 Q114 277 77 295" stroke="#bb9472" stroke-width="1.5"/>
<path d="M150 75C125 77 91 45 50 65" stroke="#8f694d" stroke-width="10"/>
<path d="M150 75C125 77 91 45 50 65" stroke="#fff4dc" stroke-width="8"/>
</g></defs>
<path d="M122 27C122 52 84 47 45 54Q15 57 1 83V122L26 119Q24 154 35 202C44 265 60 286 57 343H264C261 285 282 256 282 202Q292 153 296 119L319 122V83Q308 58 276 54C235 47 200 52 198 27" fill="url(#skin)" ${ink}/>
<path d="M122 27Q147 51 150 74 M198 27Q173 51 170 74M9 80Q40 87 27 122M311 80Q281 86 295 122" fill="none" opacity=".6" ${ink}/>
<path d="M159 248Q115 260 60 308M161 248Q205 260 260 308M160 253V341" fill="none" stroke="#ba927b"/>
<use href="#ribs"/><use href="#ribs" transform="translate(320 0) scale(-1 1)"/>
<path d="M145 71L160 76L175 71L172 97L169 114L171 218L160 243L149 218L151 114L148 97Z" fill="url(#bone)" ${ink}/>
<path d="M148 101H172M151 132H169M151 157H169M151 185H169M150 212H170" stroke="#bca283" fill="none"/>
<path d="M223 58V270M252 107V255M281 121V244M122 170H194M205 202H304" fill="none" stroke="#97523c" stroke-dasharray="3 3" stroke-width=".9"/>`;
const limbView=`<defs>
<g id="half-body" fill="#f3dfc7" ${ink}>
<path d="M160 31Q142 31 144 50Q140 47 143 56L148 62L150 72C148 80 124 78 116 87C109 95 110 111 103 129L98 143Q91 149 88 164L77 193L68 202L62 214L66 215L71 209L66 223Q71 233 82 214L86 198Q103 176 107 160L112 148Q122 135 124 119Q128 148 121 170Q114 191 123 223L130 253Q126 271 132 290L135 313Q135 325 123 330Q118 339 133 337L146 331L143 314L147 285L145 258Q147 240 153 226L160 203"/>
<path d="M149 79Q152 89 160 91M121 89Q137 84 157 93M124 118Q136 129 157 120M122 169L157 196M130 252Q138 258 145 251M115 107Q120 114 124 119" fill="none" stroke="#bf9e81" stroke-width=".8"/>
</g></defs>
<use href="#half-body"/><use href="#half-body" transform="translate(320 0) scale(-1 1)"/>
<path d="M150 64Q160 74 170 64 M160 94V142" stroke="#c1a287" fill="none"/>`;
export function plate(isChest,label){
 const positions=isChest?chest:limbs;
 return '<svg viewBox="0 0 320 350" role="img" aria-label="'+label+'">'+(isChest?chestView:limbView)+'</svg>'+
 Object.entries(positions).map(([id,[x,y]])=>'<button class="electrode-dot" type="button" data-electrode="'+id+'" style="--x:'+x/3.2+'%;--y:'+y/3.5+'%" aria-pressed="false">'+id+'</button>').join('');
}

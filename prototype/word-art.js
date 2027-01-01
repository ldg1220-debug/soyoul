// Each illustration has its own coordinates for the moving parts. The word
// sheet, question and writing model all use exactly the same illustration.
let themeDrawing=0;
function themeImage(index) {
  const prefix='word-'+(++themeDrawing)+'-';
  const ink='#553a38',sky='#28527a';
  const gradients=new Map();
  function wash(a,b){
    const id=prefix+a.slice(1)+b.slice(1);
    gradients.set(id,`<linearGradient id="${id}" x2=".34" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
    return `url(#${id})`;
  }
  const shape=(d,fill,stroke=ink,w=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const line=(d,stroke=ink,w=3)=>shape(d,'none',stroke,w);
  const circle=(x,y,r,fill,stroke='none',w=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const group=(transform,body)=>`<g transform="${transform}">${body}</g>`;
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const motion=(kind,body)=>`<g class="word-${kind}">${body}</g>`;
  const star=(x,y,r)=>group(`translate(${x} ${y}) scale(${r})`,shape('M0-1Q.18-.18 1 0Q.18.18 0 1Q-.18.18-1 0Q-.18-.18 0-1','#ffbc32','none'));
  const green=wash('#bde761','#36954f'), orange=wash('#ffcf49','#f78723');
  const red=wash('#ff8475','#e2403e'),blue=wash('#6edcff','#237bbc');
  const glass=wash('#abf9fd','#369bcf'),white=wash('#fffef4','#bddbea');
  const leaf=(tx)=>group(tx,shape('M0 0Q-25-15-6-38Q12-23 0 0Z',green,'#2c713e')+line('M0 0L-5-24','#40874a',2.5));
  const lens=(x,y,r)=>circle(x,y,r,'#256293',sky)+circle(x,y,r*.72,glass,'#fff',2.6)+line(`M${x-r*.42} ${y} q0 ${-r*.35} ${r*.37} ${-r*.43}`,'white',3);
  const food=[
    ()=>group('rotate(-11 80 80)',shape('M9 92L75 25Q80 20 85 25L151 92Q82 185 9 92Z',green,'#286441')+
      shape('M16 85L76 24Q80 21 85 24L144 85Q81 165 16 85Z','#fffac8','#286441',2.6)+
      shape('M22 79L76 24Q80 21 85 24L138 79Q81 148 22 79Z',red,'#9c4833',2.5)+
      [[44,81],[64,65],[65,96],[83,49],[93,77],[114,85],[90,100]].map(([x,y],i)=>
        group(`translate(${x} ${y}) rotate(${i%2?19:-14})`,shape('M0-6C12 10-11 10 0-6',ink,'none'))).join('')+
      line('M47 64L71 39','#ffb7aa',5)),
    ()=>group('rotate(-25 80 80)',leaf('translate(124 74) rotate(-6) scale(1.2)')+
      shape('M25 66C41 28 102 26 127 60C138 55 150 69 136 84C124 123 56 135 26 105C9 111 3 86 22 82Z',wash('#fff990','#ffbc13'),'#a96412')+
      line('M42 65Q58 45 88 46','#fffdd3',9)+[0,1,2,3,4].map(i=>circle(94+i*5,96-i*3+(i%2)*6,2,'#e99612')).join('')),
    ()=>shape('M56 78C63 100 27 136 73 141C125 146 97 109 101 78Z',wash('#fffce5','#efc783'))+
      line('M71 104Q64 116 67 126','#fffbe7',6)+shape('M18 83C5 56 41 17 79 16C117 14 152 56 143 79C133 98 105 87 81 86Q33 98 18 83Z',wash('#f3b672','#a45634'))+
      line('M34 55Q44 38 62 34','#ffe4bb',6)+
      shape('M56 41L79 51L99 34L89 54L114 65L85 61L70 76L76 59L49 62L71 54Z','#ffedc6','none'),
    ()=>group('rotate(35 80 80)',[-48,0,48].map(a=>leaf(`translate(80 49) rotate(${a}) scale(1.13)`)).join('')+
      shape('M47 68C45 37 113 35 113 67C113 92 90 153 80 153Q59 132 47 68Z',wash('#ffb936','#f65a13'),'#ab471c')+
      line('M55 77L74 76M99 100H87M72 120H82','#c7521c',3.5)+line('M60 64Q65 55 85 56','#ffe193',5)),
    ()=>{
      const chestnut=shape('M-38 9Q-45-10-18-30Q-7-38-5-45Q-2-47 2-40C13-28 47-17 37 12C31 36-30 36-38 9Z',wash('#c77e46','#833b28'))+
        shape('M-36 13Q-10 23 36 12C29 36-24 37-36 13Z','#edb876',ink,2.5)+
        shape('M-23-10L-6-17L-2-25L9-13L24-9L14-1L-4-8L-11-2Z','#ffe18b',ink,2)+line('M-29 2L-25-3','#f0a856',4);
      return motion('steam',line('M57 41Q41 30 55 20M111 39Q95 30 107 18','#d99e79',4))+
        group('translate(54 84) rotate(-12)',chestnut)+group('translate(102 108) rotate(19) scale(1.14)',chestnut);
    },
    ()=>shape('M25 69Q-3 32 41 24L98 14Q153 8 145 57L144 108Q145 118 134 122L92 140Z',wash('#fdb650','#ae571d'))+
      line('M80 23Q121 26 114 61V74M104 20Q138 26 133 59V69','#b35b22',4)+
      shape('M20 78C-13 19 123 12 104 79L102 129Q101 141 89 141H30Q19 141 20 126Z',wash('#ffbd57','#d4771e'))+
      shape('M30 75C-1 31 114 23 93 77L92 129H31Z',wash('#fff9ce','#ffdfa2'),'#b96824',2.3)+
      [[40,68],[69,58],[73,90],[46,110],[82,114],[52,83]].map(([x,y])=>circle(x,y,3.5,'#eebf78')).join('')
  ];
  const studio=[
    ()=>[red,orange,green,blue,wash('#d69deb','#8852bd')].map((fill,i)=>group(`rotate(${(i-2)*12} 80 132) translate(${(i-2)*15} ${Math.abs(i-2)*6})`,
      shape('M68 51L80 15L92 51V130Q80 135 68 130Z','#ffe2bd')+
      shape('M68 130V51L75 46L80 51L85 46L92 51V130Q80 136 68 130Z',fill)+
      shape('M75 30L80 15L85 30Z',fill,ink,2)+line('M75 58V121','#fffae7',3))).join(''),
    ()=>[red,blue,orange].map((color,i)=>group(`translate(${37+i*42} ${Math.abs(1-i)*15}) rotate(${(i-1)*12} 0 72)`,
      shape('M-18 21H18L15 107L8 115H-8L-15 107Z',white)+
      shape('M-17 45H17V94H-17Z',color)+
      shape('M-9 115H9V129H-9Z',color)+line('M-17 29H17M-6 116V126',sky,2)+
      shape('M0 57C-2 63-10 70-10 76A10 10 0 1 0 10 76Q10 71 0 57','#fffef1','none'))).join(''),
    ()=>group('rotate(36 80 80)',
      shape('M68 61Q78 4 90 8Q73 19 95 34Q115 53 93 68Z',wash('#683e4a','#322744'))+
      shape('M73 40Q80 6 90 8Q73 19 95 34Q88 29 85 38Q79 44 73 40Z',blue)+
      shape('M71 81H91Q89 157 81 158Q72 158 71 81',wash('#ff784e','#c4323d'))+
      shape('M66 60Q81 66 97 60L92 89H70Z',white)+line('M72 80H89M72 85H89',sky,2)),
    ()=>group('rotate(27 80 80)',
      shape('M22 25H57V86A23 23 0 0 0 103 86V25H138V86A58 58 0 0 1 22 86Z',red)+
      shape('M22 25H57V51H22Z M103 25H138V51H103Z',white)+
      line('M31 61V85Q30 118 68 134','#ffb6ae',5)+motion('spark',line('M71 17L77 30M89 16L84 29M72 48L82 39L91 48','#edab14',4))),
    ()=>shape('M91 92L106 78L148 124Q156 144 134 149L88 102Z',red,sky)+
      circle(63,61,49,'#3e8dc7',sky)+circle(63,61,38,wash('#dbfaff','#8fdced'),sky)+
      motion('spark',line('M36 59A27 27 0 0 1 57 34M74 87L81 82','white',7))+
      line('M112 104L122 95',sky,5)+line('M119 107L141 129','#ffc1ab',4),
    ()=>group('rotate(16 80 80)',circle(80,85,61,'#c1573c',ink)+circle(80,79,61,red,ink)+
      circle(80,79,45,wash('#ff9966','#f46050'),'#b23437')+
      repeat(4,i=>circle(65+(i%2)*30,64+Math.floor(i/2)*30,9,'#763339',ink,2))+
      line('M65 64L95 94M65 94L95 64','#ffe9bd',6)+line('M36 51Q51 28 73 27','#ffccab',5))
  ];
  const gondola=shape('M62 119H98L93 148H67Z',wash('#ffc771','#b56a33'))+line('M63 126H96M68 138H92','#884822',2.6);
  const space=[
    ()=>group('translate(82 77) rotate(39)',
      motion('jet',shape('M-15 40Q-14 65 0 79Q16 67 15 40',orange,'#e26b2a')+shape('M-8 46Q-4 63 0 66Q7 58 8 46','#fff5a7','none'))+
      shape('M-18 8Q-49 18-45 58L-16 38 M18 8Q49 18 45 58L16 38',red,sky)+
      shape('M-22 39Q-38-26 0-76Q38-26 22 39Z',white,sky)+
      shape('M-20-38Q-15-59 0-76Q15-59 20-38Z',red,sky)+
      shape('M-17 39H17V47H-17Z','#5280ab',sky)+lens(0,-5,17)+line('M-17 24H17','#f59335',6)),
    ()=>circle(80,18,12,orange,sky)+circle(80,18,5,'#fff',sky,2)+circle(80,88,62,orange,sky)+
      circle(80,85,60,orange,sky)+circle(80,85,49,'#fff8dc',sky)+
      repeat(16,i=>group(`rotate(${22.5*i} 80 85)`,line(i%4?'M80 39V44':'M80 38V50',sky,i%4?2:4)))+
      motion('needle',group('rotate(33 80 85)',
        shape('M80 43L94 85L80 127L66 85Z',blue,sky)+shape('M80 43L94 85H66Z',red,sky)+circle(80,85,7,orange,sky))),
    ()=>line('M63 52V33H82',sky,14)+line('M63 52V33H82','#bde9ff',8)+
      shape('M44 72V50Q64 42 84 50L88 71Z',orange,sky)+
      shape('M24 84L6 65V112L27 96',red,sky)+
      shape('M20 88C21 46 145 38 149 89C149 139 22 132 20 88Z',orange,sky)+
      [47,83,118].map(x=>lens(x,86,13)).join('')+line('M52 112Q82 122 121 111','#d66525',4)+
      motion('steam',circle(108,43,6,'#c1f6ff','#6fbad2',2)+circle(124,31,4,'#c1f6ff','#6fbad2',2)),
    ()=>motion('float',shape('M33 78Q35 24 80 23Q124 24 127 78Z',glass,sky)+line('M51 50Q60 36 76 35','white',6)+
      shape('M11 86Q12 62 80 61Q147 62 149 86Q137 125 80 125Q23 125 11 86Z',blue,sky)+
      shape('M11 86Q21 68 80 69Q139 68 149 86Q150 101 80 102Q10 101 11 86Z',white,sky)+
      repeat(5,i=>circle(31+i*24,85+Math.sin(i*.8)*5,6,['#ff9a48','#23b891','#fc6952','#23b891','#ff9a48'][i],sky,1.9))+
      line('M65 126L61 137M96 126L100 137',sky,5)),
    ()=>motion('float',line('M58 95L72 126M102 95L88 126',ink)+gondola+
      shape('M62 106C-44-13 205-13 98 106Z',red)+
      shape('M68 106C-5-13 166-13 92 106Z','#fff4c7',ink,2)+
      shape('M76 106C42-13 118-13 84 106Z',orange,ink,2)+
      line('M40 65Q80 78 120 65','#fff3d5',6)+line('M61 105H98',sky,6)),
    ()=>line('M68 111L62 128M110 111L116 128M48 128H126L134 121',sky,6)+
      shape('M75 75L22 68L14 45H5L10 90L78 102Z',red,sky)+
      line('M92 62V33',sky,9)+line('M70 51H113','#f28738',9)+
      shape('M60 86C60 33 144 40 151 95Q150 117 102 116H86Q60 115 60 86Z',orange,sky)+
      shape('M107 55Q135 56 150 89H108Z',glass,sky)+lens(86,78,13)+
      motion('rotor',line('M40 34H145',sky,6))+circle(92,34,6,red,sky)+
      circle(19,70,9,white,sky)+line('M12 83L26 57',sky,4)
  ];
  const word=wordThemes[Math.floor(index/6)][index%6];
  const body=[...food,...studio,...space][index]();
  const glints=motion('spark',star(21,32,.1+7)+star(132,23,6));
  return `<span class="sticker word-picture theme-${index}" role="img" aria-label="${word}">
    <svg viewBox="0 0 160 160" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
      <defs>${[...gradients.values()].join('')}</defs>
      <ellipse cx="80" cy="145" rx="47" ry="5" fill="#664432" opacity=".09"/>
      ${glints}${body}
    </svg></span>`;
}

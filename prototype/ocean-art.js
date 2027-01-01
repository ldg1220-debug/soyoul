// Small vector field-guide drawings. Same view box and features at every scale.
const oceanArt=(()=>{
  const path=(d,fill,stroke='none',size=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${size}"/>`;
  const line=(d,c='#342543',w=2.5)=>path(d,'none',c,w);
  const oval=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
  const spot=(x,y,r,c)=>oval(x,y,r,r,c);
  const eye=(x,y,r=5)=>spot(x,y,r+1.2,'#fff4df')+spot(x,y,r,'#292742')+spot(x-r*.28,y-r*.4,r*.36,'white');
  const cheek=(x,y)=>oval(x,y,6.3,3.9,'#ff9b92');
  const smile=(x,y)=>line(`M${x-5} ${y} q5 6 10 0`);
  const face=(x,y,dx=15)=>eye(x-dx,y)+eye(x+dx,y)+cheek(x-dx-3,y+9)+cheek(x+dx+3,y+9)+smile(x,y+7);
  const both=art=>art+`<g transform="translate(120 0) scale(-1 1)">${art}</g>`;
  const fin=art=>`<g class="sea-fin">${art}</g>`;
  const shine=(x,y)=>line(`M${x} ${y}q5-9 16-11`,'#ffffff8a',4);
  const fur=(y)=>both(line(`M32 ${y}l-14-2m14 9-13 3`,'#513138',2));
  const cream='#fff2cf', sea='#308cbf', light='#a8e2ee', navy='#234674', orange='#ff9236', peach='#ffb789';
  const shapes=[
    // Whale
    fin(path('M91 64Q80 48 89 34Q99 37 100 45Q105 38 117 40Q116 56 100 62L94 70',sea,navy))+
    path('M6 66C6 30 58 23 77 49Q91 65 100 52C99 97 23 108 9 80Z','#4fa6ce',navy,2.6)+
    path('M9 73Q46 102 95 66C79 94 26 106 9 78',light)+
    line('M10 73Q23 81 32 73')+eye(30,61,6)+cheek(42,69)+shine(17,50)+
    fin(path('M54 73Q52 97 74 92L65 74',sea,navy))+
    line('M47 31Q49 13 33 11M50 30Q54 14 67 17','#90edff',5)+spot(27,10,4,'#caf7ff')+spot(73,12,3,'#b9fbff'),
    // Dolphin
    path('M44 41Q69 28 69 13Q83 18 80 40L88 47',sea,navy)+
    path('M5 54L19 47C29 16 89 20 99 73Q108 76 115 88L99 86Q91 99 79 98L91 79Q50 53 22 62Q7 68 5 54Z','#58bbdc',navy)+
    path('M9 58Q29 57 39 49Q75 45 93 78Q52 54 22 61L12 62Z','#ddfbf5')+eye(34,45)+cheek(43,51)+line('M8 56q8 3 13-1')+
    fin(path('M52 56Q53 79 73 80L62 58',sea,navy))+shine(27,39),
    // Anemonefish
    path('M35 37Q54 12 82 36L78 46M40 77Q59 98 80 77L58 67',orange,navy,3)+
    fin(path('M85 54C114 25 121 39 110 57C122 84 103 82 85 64Z',orange,navy,4))+
    path('M8 58C22 14 78 28 96 57C78 90 21 98 8 58Z',orange,'#693939',3)+
    path('M37 33Q46 55 35 81L47 82Q58 55 49 31ZM70 36Q61 58 70 78L78 73Q72 60 79 41Z',cream,'#523447',3)+
    eye(25,53,6)+cheek(30,65)+line('M10 62q5 5 9 0')+fin(path('M54 56q20-4 9 14Q56 68 54 56','#fe6b28','#bd5626')),
    // Puffer
    rangeOf(14).map(i=>`<g transform="rotate(${i*360/14} 54 55)">${path('M48 16L54 4L61 17','#ffe697','#cb8030')}</g>`).join('')+
    fin(path('M89 50Q115 24 111 58Q113 88 90 65',orange,'#be6823'))+
    spot(54,55,43,'#ffce42')+path('M13 66Q48 43 95 71C84 109 25 107 13 66','#fff4cb')+
    spot(52,23,4,'#e49621')+spot(66,33,4,'#e49621')+spot(42,34,3,'#e49621')+
    shine(25,34)+eye(29,54,6)+eye(64,54,6)+cheek(23,65)+cheek(70,65)+oval(45,65,7,5,'#e87448')+oval(45,65,3,2,'#8b4a41'),
    // Turtle
    both(fin(path('M31 37C11 22 2 35 5 52Q17 44 32 58M37 77Q20 100 38 104L52 84','#90ce61','#317055',3)))+
    oval(60,61,35,35,'#246d55')+oval(60,60,30,31,'#529d60')+
    path('M42 53L60 43L78 53L78 73L60 83L42 73Z','#236c50','#a6d66f',3)+both(line('M42 53L32 49M42 73L34 81','#a6d66f',3))+
    oval(60,28,24,21,'#b1de69')+face(60,24,12)+shine(44,18),
    // Ray
    line('M70 66Q75 95 94 104','#51477b',4)+
    path('M3 47C41 44 34 18 60 18S83 44 117 47Q97 72 60 83Q23 72 3 47','#8789d2','#4f5187',3)+
    path('M5 48Q36 62 54 33Q74 62 114 48Q89 73 60 80Q29 71 5 48','#a9d9eb')+face(60,45)+
    both(spot(28,51,3,'#fcf8ce')+spot(37,46,2,'#fcf8ce')),
    // Shark
    fin(path('M90 52L112 23L107 51L115 78L90 64','#71889c',navy))+
    path('M5 56C13 41 27 36 43 35L60 9L71 40L97 50L98 65C74 82 22 89 5 56','#94a7b6',navy,3)+
    path('M9 60Q56 73 92 62Q51 95 9 60','#fdf7eb')+eye(28,50)+cheek(38,59)+line('M13 64q5 5 14-1M46 48l-2 7m7-6-2 7m7-5-2 6')+
    fin(path('M57 63L74 91L77 65','#71889c',navy)),
    // Seahorse
    path('M71 25L84 17L81 33L91 31L84 41L93 59L75 58','#f1a62d','#be612c')+
    fin(path('M81 50Q107 31 96 60L78 68','#f9a341','#be612c'))+
    path('M55 47Q39 43 25 48Q20 43 23 36L41 31C48 1 80 10 80 34L77 57Q57 87 75 92Q89 93 84 83Q76 85 77 79Q92 70 95 87C94 111 56 110 51 87C37 80 36 61 55 47Z','#ffcd49','#af5f35',2.6)+
    path('M55 50Q73 65 57 85Q26 67 55 50',cream)+line('M45 61L59 63M45 70L58 72','#e5a043')+eye(55,29)+cheek(65,37),
    // Seal
    fin(path('M78 81Q99 78 106 53L112 69L116 77Q101 97 79 96','#738eaf',navy))+
    oval(60,75,39,26,'#859eb6')+oval(52,76,27,20,'#e7edf3')+
    fin(oval(30,84,9,18,'#8299ac')+oval(69,84,9,18,'#8299ac'))+
    oval(49,40,37,32,'#afcbdb')+oval(49,52,20,13,'white')+
    eye(32,38)+eye(64,38)+oval(48,48,6,4,navy)+smile(48,53)+line('M20 49l-12-3m14 9-12 3m67-8 13-3m-12 8 13 3',navy,2)+shine(25,28),
    // Penguin
    both(oval(42,95,15,7,orange)+fin(path('M35 45Q9 57 15 82L33 67',navy)))+
    oval(60,55,34,46,navy)+oval(60,69,26,29,'#fffbec')+both(oval(47,44,14,21,'#fffbec')+eye(44,43)+cheek(42,54))+
    path('M48 54L60 47L72 54L60 62Z',orange,'#b85c32'),
    // Octopus
    both(fin(rangeOf(4).map(i=>line(`M${53-8*i} 56 Q${56-11*i} ${92-i*6} ${53-14*i} ${100-i*i*3}`,'#e64b55',10)).join('')))+
    oval(60,42,37,35,'#fa6961')+shine(36,28)+face(60,44)+spot(76,26,5,peach)+spot(84,35,3,peach),
    // Squid: eight short arms and two longer tentacles.
    both(fin(rangeOf(4).map(i=>line(`M${57-5*i} 66q0 14 ${-2-i*3} ${20-i}`,'#ff9bac',5)).join('')+
      line('M36 62Q14 79 23 98','#ed6883',5)+oval(23,97,5,8,'#ed6883')))+
    path('M60 6L20 41L38 55H82L100 41Z','#ec648c','#b83679')+
    path('M60 7Q111 76 60 77Q9 76 60 7','#ffafbf','#c25875')+face(60,54,12)+shine(46,35),
    // Jellyfish
    fin(rangeOf(6).map(i=>line(`M${26+13*i} 54q12 9 2 19t2 ${i%2?26:19}`,i%2?'#dc96fc':'#af7cdd',6)).join(''))+
    path('M16 54C17-6 103-6 104 54Q92 65 82 56Q71 67 60 57Q50 66 38 56Q26 65 16 54','#c18aed','#8b4fb0')+
    oval(60,37,31,20,'#e5b4f9')+face(60,39)+shine(35,26),
    // Sea star
    path('M49 31Q60-10 71 31L78 38Q129 33 86 64L88 78Q100 116 61 85Q21 116 31 76L34 64Q-9 34 42 38Z','#ff864e','#c95638',3)+
    both(spot(40,51,3,cream)+spot(26,46,2.5,cream)+spot(42,74,3,cream)+spot(38,84,2,cream))+
    spot(60,27,3,cream)+spot(60,38,3,cream)+face(60,55,10),
    // Crab
    both(fin(line('M34 52Q22 61 15 37','#bd3d38',8)+path('M5 18L17 32L26 14C50 46-4 60 5 18','#ff5f50','#be3334'))+
      line('M33 62L15 67L9 77M35 69L22 79L17 90M40 76L31 87L28 97M46 77L41 92','#e44f3a',5)+oval(40,94,7,10,'#ff9462'))+
    oval(60,60,35,23,'#f46645')+both(spot(44,41,11,'#ed6449')+eye(44,40,6)+cheek(39,56))+smile(60,60),
    // Hermit crab
    path('M37 72C23 41 52 6 81 14C122 26 101 53 105 71Z','#ffad5b','#b74b3d',3)+
    line('M52 46C62 15 96 25 90 47C85 71 58 51 75 40','#c66c4c',6)+
    line('M72 71L93 87L96 96M60 76L79 89L81 98M39 76L33 95M57 76L55 96','#f46d61',6)+
    oval(47,69,30,18,'#ff9583')+spot(34,53,9,'#f6816b')+spot(58,53,9,'#f6816b')+eye(34,52)+eye(58,52)+smile(45,68)+
    fin(path('M7 55L16 66L24 55C43 83-1 91 7 55','#ec5441','#b54537')),
    // Scallop
    path('M29 80L13 47Q6 30 24 30Q23 16 41 18Q60 1 79 18Q97 16 96 30Q114 30 107 47L91 80L99 92H20Z','#ff91a4','#b94c77')+
    both(line('M49 86L19 35M54 84L39 23M58 79L55 20','#ffccd1',7))+
    oval(60,61,25,21,'#ffe2e2')+face(60,57,12),
    // Sea otter
    both(spot(32,21,12,'#654539')+oval(44,94,12,8,'#543a38'))+oval(60,74,31,27,'#67463b')+
    oval(60,39,38,32,'#996749')+oval(60,42,32,24,'#f6c89a')+
    both(eye(45,36)+cheek(39,45))+oval(60,44,7,4,'#43303d')+smile(60,48)+fur(47)+
    path('M46 84Q21 61 44 64Q50 52 60 62Q70 52 76 64Q99 61 74 84Z','#ecb6e9','#965780')+
    line('M52 78L46 67M60 78V64M68 78L74 67','white',3)+both(oval(32,74,10,14,'#734634')),
    // Butterflyfish
    fin(path('M81 51Q116 22 111 52Q118 80 83 63Z','#ffd729','#e18528'))+
    path('M5 59L20 48Q55 5 83 21L93 53L84 88Q53 105 19 67Z','#ffdf3b','#e18928')+
    path('M42 29L68 19L60 92L38 80Z',cream)+path('M58 22L76 19L61 92L49 87Z',navy)+
    spot(78,65,10,cream)+spot(78,65,7,navy)+eye(29,51,6)+cheek(33,63)+line('M7 58h6'),
    // Walrus
    both(fin(oval(25,83,17,10,'#83433c')))+oval(60,63,42,36,'#925047')+
    oval(60,43,38,34,'#b46b53')+both(eye(45,32)+path('M38 56Q39 87 51 102L54 56Z',cream,'#965f45'))+
    both(oval(44,52,20,14,'#f0bb87')+spot(41,50,1.8,'#996349')+spot(49,56,1.8,'#996349'))+
    oval(60,44,10,6,'#452e32')+fur(50)
  ];
  return i=>`<svg viewBox="0 0 120 112" class="sea-animal" aria-hidden="true"
    stroke-linecap="round" stroke-linejoin="round">${shapes[i]}</svg>`;
})();

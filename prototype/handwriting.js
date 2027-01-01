// Manuscript examples drawn in the same 240-unit square as the Korean guides.
// Lowercase forms use one-storey a and g, and leave space below the baseline.
const romanStrokes={
  A:['M120 43L54 191','M120 43L186 191','M79 133H161'],
  B:['M71 46V190','M71 46H120C183 46 183 114 120 114H71','M71 114H127C195 114 195 190 127 190H71'],
  C:['M177 70C145 19 54 42 54 120S145 218 177 168'],
  D:['M66 46V191','M66 46H98C214 46 214 191 98 191H66'],
  E:['M73 46V190','M73 46H169','M73 115H151','M73 190H169'],
  F:['M76 46V190','M76 46H172','M76 115H153'],
  G:['M176 69C144 18 52 42 52 120S145 216 180 166V126H130'],
  H:['M62 46V190','M178 46V190','M62 117H178'],
  I:['M120 46V190','M81 46H159','M81 190H159'],
  J:['M161 46V145C161 210 74 208 74 154','M88 46H180'],
  K:['M69 46V190','M174 46L69 137','M111 101L179 190'],
  L:['M76 46V190H174'],
  M:['M48 190V46L120 166L192 46V190'],
  N:['M61 190V46L179 190V46'],
  O:['M120 45C35 45 35 193 120 193S205 45 120 45'],
  P:['M75 46V190','M75 46H127C196 46 196 127 127 127H75'],
  Q:['M117 45C32 45 32 190 117 190S202 45 117 45','M137 151L184 199'],
  R:['M74 46V190','M74 46H127C193 46 193 122 127 122H74','M121 122L180 190'],
  S:['M168 67C136 21 44 55 83 102C97 119 169 112 169 153C169 203 90 205 66 169'],
  T:['M53 46H187','M120 46V190'],
  U:['M62 46V136C62 214 178 214 178 136V46'],
  V:['M55 46L120 191L185 46'],
  W:['M39 46L80 190L120 75L160 190L201 46'],
  X:['M62 46L178 190','M178 46L62 190'],
  Y:['M58 46L120 123','M182 46L120 123V190'],
  Z:['M60 46H180L60 190H180'],
  a:['M164 108C136 60 73 82 73 132S136 198 164 151','M164 88V177'],
  b:['M75 40V177','M75 108C100 62 167 79 167 131S100 196 75 151'],
  c:['M164 103C140 66 75 83 75 131S140 195 164 159'],
  d:['M164 108C136 60 73 82 73 132S136 198 164 151','M164 40V177'],
  e:['M72 131H166C166 64 72 68 72 131C72 181 130 193 162 161'],
  f:['M157 51C142 30 108 43 108 71V177','M75 91H150'],
  g:['M164 108C136 60 73 82 73 132S136 198 164 151','M164 88V175Q160 226 88 199'],
  h:['M78 40V177','M78 116C97 76 161 67 161 121V177'],
  i:['M120 89V177','M120 50V53'],
  j:['M132 89V179Q129 223 83 201','M132 50V53'],
  k:['M82 40V177','M162 86L82 148','M118 120L167 177'],
  l:['M120 40V177'],
  m:['M48 88V177','M48 115C63 70 120 76 120 116V177','M120 115C135 70 192 76 192 116V177'],
  n:['M78 88V177','M78 116C97 76 161 67 161 121V177'],
  o:['M120 84C59 84 59 179 120 179S181 84 120 84'],
  p:['M75 88V209','M75 108C100 62 167 79 167 131S100 196 75 151'],
  q:['M164 108C136 60 73 82 73 132S136 198 164 151','M164 88V208'],
  r:['M88 88V177','M88 124Q104 74 155 89'],
  s:['M152 97C128 71 72 89 90 116C99 132 157 124 157 154C157 183 105 188 82 164'],
  t:['M111 49V147Q111 189 153 173','M76 91H152'],
  u:['M78 87V140C78 196 142 189 161 148','M161 87V177'],
  v:['M76 87L120 177L164 87'],
  w:['M46 87L85 177L120 105L155 177L194 87'],
  x:['M81 87L159 177','M159 87L81 177'],
  y:['M76 87L120 170','M164 87L111 188Q99 215 74 205'],
  z:['M80 87H160L80 177H160'],
};
const syllableBases=[...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'];
const practiceSyllables=[...'가나다라마바사아자차카타파하'];
function syllableGuide(i) {
  // These initial consonants contain absolute M,L,H,V,Q and A commands.
  const narrow=d=>d.replace(/[MLQHV][\d ]+|A[\d. ]+/g,part=>{
    const type=part[0], nums=part.slice(1).trim().split(' ').map(Number);
    if(type==='A') nums[0]=Math.round(nums[0]*.67);
    if(type==='H') nums[0]=Math.round(nums[0]*.67+8);
    if('MLQ'.includes(type))for(let n=0;n<nums.length;n+=2)nums[n]=Math.round(nums[n]*.67+8);
    if(type==='A')nums[5]=nums[5]*.67+8;
    return type+nums.join(' ');
  });
  return [...sketchPaths[syllableBases[i]].map(narrow),'M167 35V204','M167 114H206'];
}
Object.assign(sketchPaths,romanStrokes);
practiceSyllables.forEach((letter,i)=>sketchPaths[letter]=syllableGuide(i));
sketchGroups.syllables=['가나다',practiceSyllables];
sketchGroups.roman=['ABC',[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].flatMap(c=>[c,c.toLowerCase()])];

// A writing detour keeps the exact question, hints, answer and board selection.
function practiceWriting(age,id,trigger) {
  const tab=Object.keys(sketchGroups).find(key=>sketchGroups[key][1].includes(id));
  if (!tab) return;
  openSketch(age,tab,writingReturn(trigger),id);
}
function writingReturn(trigger) {
  const saved=[...app.childNodes],top=window.scrollY;
  return ()=>{
    // This return path restores existing nodes without calling render().
    render.session?.abort();
    stopAudio();
    app.replaceChildren(...saved);
    trigger.focus({preventScroll:true});
    window.scrollTo(0,top);
  };
}
const writingLines=Object.fromEntries(practiceSyllables.map((c,i)=>['write-'+i,c+'.']));
writingLines['write-touch']='펜이나 손가락으로 초록 점부터 따라 써요.';
writingLines['write-pen']='펜으로만 쓸 수 있어요. 손가락으로 쓰려면 펜만을 한 번 더 눌러요.';

// The demo opens on a new story in each class. As in the full app, keep
// the next cover in this tab only. Nothing records the child's responses.
function showHome(){
  setScreen(true);
  opened('', '아이가 고른 그림 속 보리가 되어 답해 보세요. 손짓만 하거나 쉬어도 좋아요.');
  render(`<section class="forest-home"><h1 tabindex="-1">숲속 친구 극장</h1>
    <p>토리와 보리의 이야기를 골라요.</p>
    <nav aria-label="반과 장면 고르기">${classrooms.map(({id,fruit,name},i)=>{
      const story=forestStories[id][nextForestScene.get(id)??3];
      return `<button data-friend="${i}">${forestPicture(story,'',true)}
          <span>${fruitIcon(fruit)}${name}</span><b>${story.title}${icon('next')}</b></button>`;
    }).join('')}</nav>
    <p>장면 이름을 누르면 다른 이야기가 보여요. 하트를 누르면 내 마음을 그림으로 보여 줄 수 있어요.</p></section>`);
  app.querySelectorAll('[data-friend]').forEach((b,i)=>b.onclick=()=>{
    filters.age=classrooms[i].id;
    visitForest(filters.age,nextForestScene.get(filters.age)??3);
  });
}

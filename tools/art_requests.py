"""Export the independent art queue. Existing reference images stay unmodified."""
from base64 import b64encode
from html import escape
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json
import mimetypes
import sys

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

root=Path(__file__).resolve().parents[1]
folder=root/'art_requests'
look='소율이랑의 따뜻한 색연필 그림책 스타일. 종이 결은 은은하게, 형태는 선명하게, 채도와 빛 번짐은 낮게. 첨부한 화면에서 지정한 대상만 참고한다. 조작 버튼, 글자, 숫자, 로고, 워터마크, 콜라주를 그리지 않는다. 한 파일에 한 조각과 한 자세만 넣는다.'
motion='승인한 정지 그림을 기준 프레임으로 사용한다. 색, 윤곽, 비율, 소품, 좌우 방향을 유지한다. 고정 카메라 한 컷, 무음. 줌, 화면 흔들림, 자막, 섬광, 임의 전환이나 연속 반복은 없다.'
states=['요청 준비','기준 그림 대기','제작 중','시안 수령','수정 요청','승인','앱 반영','기기 확인','재제작 시 확인']


def workbook(rows,out):
    book=Workbook()
    sheet=book.active
    sheet.title='제작 현황'
    sheet.append(['번호','순서','상태','장면','현재 화면에서 본 점','전달할 파일','검수할 점','시안 경로·버전','제작일·도구·권리 확인','피드백'])
    for row in rows:
        sheet.append([row[k] for k in ('id','priority','status','title','why','delivery','check')]+['','',''])
    validation=DataValidation(type='list',formula1='"'+','.join(states)+'"',allow_blank=False)
    validation.showErrorMessage=True
    sheet.add_data_validation(validation)
    validation.add('C2:C'+str(sheet.max_row))
    widths=[[16,12,19,27,42,38,46,25,27,35]]
    for key,label in [('still','나노바나나'),('flow','Flow')]:
        tab=book.create_sheet(label)
        tab.append(['번호','장면','기준 화면','복사용 요청 문구','권장 전달 규격'])
        for row in rows:
            if row[key]:
                tab.append([row['id'],row['title'],'\n'.join(row['refs']),row[key],row['delivery']])
        widths.append([16,27,23,86,34])
    for s,dims in zip(book,widths):
        s.freeze_panes='D2'
        s.auto_filter.ref=s.dimensions
        s.sheet_view.showGridLines=False
        for i,w in enumerate(dims):
            s.column_dimensions[chr(65+i)].width=w
        for i,line in enumerate(s.rows,1):
            s.row_dimensions[i].height=34 if i==1 else (118 if s==sheet else 186)
            for cell in line:
                cell.alignment=Alignment(wrap_text=True,vertical='center',horizontal='left')
                color='10574F' if i==1 else ('E6F5F1' if i%2==0 else 'F9F7EE')
                cell.fill=PatternFill('solid',fgColor=color)
                cell.font=Font(name='맑은 고딕',size=11,bold=i==1 or cell.column==1,
                               color='FFFFFF' if i==1 else '153E49')
    book.save(out)
    check=load_workbook(out,read_only=True)
    assert check.active.max_row==len(rows)+1
    check.close()


def build(out):
    rows=json.loads((folder/'briefs.json').read_text())
    assert len({r['id'] for r in rows})==len(rows)
    out.mkdir(exist_ok=True,parents=True)
    images={}
    tasks={}
    for row in rows:
        assert row['status'] in states
        for file in row['refs']:
            assert Path(file).name==file
            src=folder/'reference'/file
            if not src.exists():
                src=root/'prototype/assets'/file
            images[file]=src.read_bytes()
        for k,tool,shared in [('still','NanoBanana',look),('flow','Flow',motion)]:
            if row[k]:
                row[k]=shared+'\n\n'+row[k]
                tasks[f"{tool}/{row['id']}.txt"]=row[k]+'\n'
    table=out/'soyoul-art.xlsx'
    workbook(rows,table)
    cards=[]
    for i,row in enumerate(rows):
        h=lambda key:escape(row[key])
        pictures=''.join(f'<a href="#ref" data-img="{escape(name)}" download="{escape(name)}">'
                         f'<img alt="{escape(name)}">{escape(name)} ↓</a>' for name in row['refs'])
        prompts=''
        for k,label in [('still','나노바나나'),('flow','Flow')]:
            if row[k]:
                prompts+=f'<h3>{label} <button type="button">{label} 문구 복사</button></h3><textarea readonly aria-label="{h("id")} {label}">{h(k)}</textarea>'
        cards.append(f"""<article id="{h('id')}"><div class="shots">{pictures}</div>
          <div><small>{h('id')}　·　{h('priority')}　·　{h('status')}</small>
          <h2>{h('title')}</h2><small>{h('at')}</small><p>{h('why')}</p>{prompts}
          <p><b>전달할 파일</b> {h('delivery')}</p><p><b>검수</b> {h('check')}</p></div></article>""")
    links=''.join(f'<a href="#{r["id"]}">{r["id"]}</a>' for r in rows)
    data={name:'data:'+mimetypes.guess_type(name)[0]+';base64,'+b64encode(blob).decode() for name,blob in images.items()}
    page=(folder/'template.html').read_text().replace('@@NAV@@',links).replace('@@CARDS@@',''.join(cards))
    page=page.replace('@@DATA@@',json.dumps(data))
    doc=out/'soyoul-art.html'
    doc.write_text(page)
    with ZipFile(out/'soyoul-art.zip','w',ZIP_DEFLATED) as pack:
        for f in [doc,table,folder/'README.md',folder/'briefs.json']:
            pack.write(f,f.name)
        for name,blob in images.items():
            pack.writestr('reference/'+name,blob)
        for name,text in tasks.items():
            pack.writestr(name,text)
    with ZipFile(out/'soyoul-art.zip') as pack:
        assert pack.testzip() is None
        assert all(pack.read('reference/'+name)==blob for name,blob in images.items())
    print(len(rows),'briefs,',len(images),'images,',len(tasks),'prompts')


if __name__=='__main__':
    build(Path(sys.argv[1]))

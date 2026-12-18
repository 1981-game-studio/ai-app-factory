import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const documentTypes = ['README','GDD','UI-UX','ART-DESIGN','LEVEL-DESIGN','ARCHITECTURE','QUALITY-STANDARD','WORK-ORDER','WORK-STATUS','WORK-HISTORY','QA','RELEASE'];
const sections = {
  GDD: ['목표 및 핵심 기능','사용자 경험','요구사항 및 수용 기준'],
  'UI-UX': ['화면 구성','사용자 흐름','접근성'],
  'ART-DESIGN': ['시각 방향','리소스 기준'],
  'LEVEL-DESIGN': ['콘텐츠 구성','난이도 및 진행'],
  ARCHITECTURE: ['구조 및 의존성','데이터 및 보안'],
  'QUALITY-STANDARD': ['공통 품질 기준','앱별 수용 기준'],
  'WORK-ORDER': ['작업 범위','구현 조건','완료 기준'],
  'WORK-STATUS': ['현재 상태','다음 작업','차단 사항'],
  'WORK-HISTORY': ['변경 이력'],
  QA: ['검증 계획','실제 검증 결과'],
  RELEASE: ['출시 조건','승인 및 검증 결과']
};
export function createAppDocs(directory, appId, date = new Date().toISOString().slice(0,10)) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(appId)) throw Error('Invalid app ID');
  const dir = join(directory,'docs');
  mkdirSync(dir,{recursive:true});
  for (const type of documentTypes) {
    const meta = ['---','document_id: '+appId.toUpperCase()+'-'+type,'app_id: '+appId,'document_type: '+type,'version: 1.0.0','status: DRAFT','owner: ChatGPT','reviewer: Codex','updated_at: '+date,'---'].join('\n');
    const body = type === 'README' ? ['공통 [문서 표준](../../../docs/DOCUMENT-STANDARD.md) 및 [품질 기준](../../../docs/QUALITY-STANDARD.md)을 따른다.','',...documentTypes.filter(x=>x!=='README').map(x=>'- ['+x+']('+x+'.md)'),'','상세 문서는 해당 소문자 하위 폴더에 작성한다.'] : sections[type].flatMap(x=>['## '+x,'','미정 — 검토 및 승인 필요.','']);
    writeFileSync(join(dir,type+'.md'),meta+'\n# '+appId+' '+type+'\n\n'+body.join('\n')+'\n',{flag:'wx'});
  }
}

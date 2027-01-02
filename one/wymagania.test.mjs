import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('identyfikatory i pola wymagań pozostają trwałe',()=>{
  const tekst=readFileSync(new URL('./BIEGAMY_MASTER_REQUIREMENTS.md',import.meta.url),'utf8')
  const ids=new Set()
  for(const w of tekst.split(/\r?\n/).filter(w=>/^[A-Z]+-\d/.test(w))){
    const pola=w.split(' | ')
    assert.equal(pola.length,9)
    assert.ok(['Nie rozpoczęto','W trakcie','Demonstrator','Zaimplementowano','Przetestowano integracyjnie','Wymaga sprzętu','Wymaga zgody','Gotowe do niezależnego audytu'].includes(pola[5].split(' • ')[0]),pola[0])
    assert.ok(pola.every(x=>x.trim()))
    assert.ok(!ids.has(pola[0]))
    ids.add(pola[0])
  }
  for(const id of ["ONE-001","ONE-002","ONE-003","ONE-004","ONE-005","ONE-006","ONE-007","ONE-008","ONE-009","ONE-010","APP-001","APP-002","APP-003","APP-004","APP-005","APP-006","APP-007","APP-008","APP-009","APP-010","APP-011","APP-012","APP-013","APP-014","APP-015","APP-016","APP-017","APP-018","HER-001","HER-002","HER-003","HER-004","HER-005","HER-006","HER-007","HER-008","HER-009","HER-010","HER-011","HER-012","ORG-001","ORG-002","ORG-003","ORG-004","ORG-005","ORG-006","ORG-007","ORG-008","ORG-009","ORG-010","ORG-011","ORG-012","ORG-013","ORG-014","ORG-015","ORG-016","BIZ-001","BIZ-002","BIZ-003","BIZ-004","BIZ-005","BIZ-006","BIZ-007","BIZ-008","BIZ-009","BIZ-010","BIZ-011","BIZ-012","BIZ-013","BIZ-014","BIZ-015","BIZ-016","BIZ-017","BIZ-018","NEXT-001","NEXT-002","NEXT-003","NEXT-004","NEXT-005","NEXT-006","NEXT-007","NEXT-008","NEXT-009","NEXT-010","NEXT-011","NEXT-012","NEXT-013","NEXT-014","NEXT-015","NEXT-016","NEXT-017","NEXT-018","NEXT-019","NEXT-020","NEXT-021","NEXT-022","NEXT-023","NEXT-024","NEXT-025","NEXT-026","WORLD-001","WORLD-002","WORLD-003","WORLD-004","WORLD-005","WORLD-006","WORLD-007","WORLD-008","WORLD-009","WORLD-010","WORLD-011","WORLD-012","WORLD-013","WORLD-014","WORLD-015","WORLD-016","WORLD-017","WORLD-018","DATA-001","DATA-002","DATA-003","DATA-004","DATA-005","DATA-006","DATA-007","DATA-008","DATA-009","DATA-010","DATA-011","DATA-012","DATA-013","DATA-014","DEV-001","DEV-002","DEV-003","DEV-004","DEV-005","DEV-006","DEV-007","DEV-008","DEV-009","DEV-010","DEV-011","QA-001","QA-002","QA-003","QA-004","QA-005","QA-006","QA-007","QA-008","QA-009","QA-010","QA-011","QA-012","QA-013","QA-014","QA-015","QA-016","QA-017","QA-018","QA-019","QA-020","FLOW-001","FLOW-002","FLOW-003","FLOW-004","FLOW-005","FLOW-006","FLOW-007","FLOW-008","FLOW-009","FLOW-010","JOIN-001","JOIN-002","JOIN-003","JOIN-004","JOIN-005","JOIN-006"]) assert.ok(ids.has(id),id)
})
